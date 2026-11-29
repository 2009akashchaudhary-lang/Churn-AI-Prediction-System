
import json
import os
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Literal

import joblib
import pandas as pd

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel


# ==========================================
# 1. FASTAPI APPLICATION
# ==========================================

app = FastAPI(
    title="ChurnAI Prediction API",
    description="Customer Churn Prediction and Customer Intelligence API",
    version="2.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "https://churn-ai-prediction-system.vercel.app"
],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==========================================
# 2. LOAD TRAINED MACHINE LEARNING MODEL
# ==========================================

MODEL_DIR = Path(__file__).resolve().parent / "models"

model = None
scaler = None
feature_names = None
model_load_error = None

try:
    model = joblib.load(MODEL_DIR / "best_churn_model.pkl")
    scaler = joblib.load(MODEL_DIR / "best_scaler.pkl")
    feature_names = joblib.load(MODEL_DIR / "best_feature_names.pkl")

    feature_names = list(feature_names)

except Exception as error:
    model_load_error = str(error)
    print(f"MODEL LOADING ERROR: {model_load_error}")


# ==========================================
# 3. SQLITE PREDICTION HISTORY DATABASE
# ==========================================

if os.environ.get("VERCEL"):
    DATABASE_DIR = Path("/tmp/churnai")
else:
    DATABASE_DIR = Path(__file__).resolve().parent / "data"

DATABASE_DIR.mkdir(parents=True, exist_ok=True)
DATABASE_PATH = DATABASE_DIR / "prediction_history.db"


def get_db_connection():
    connection = sqlite3.connect(
        DATABASE_PATH,
        timeout=10
    )
    connection.row_factory = sqlite3.Row
    return connection


def initialize_database():

    with get_db_connection() as connection:

        connection.execute("""
            CREATE TABLE IF NOT EXISTS prediction_history (

                id INTEGER PRIMARY KEY AUTOINCREMENT,

                created_at TEXT NOT NULL,

                prediction TEXT NOT NULL,

                churn_probability REAL NOT NULL,

                risk_level TEXT NOT NULL,

                customer_data TEXT NOT NULL

            )
        """)

        connection.commit()


initialize_database()


# ==========================================
# 4. CUSTOMER INPUT STRUCTURE
# ==========================================

class CustomerData(BaseModel):

    gender: Literal["Female", "Male"]
    SeniorCitizen: Literal[0, 1]
    Partner: Literal["Yes", "No"]
    Dependents: Literal["Yes", "No"]

    tenure: int

    PhoneService: Literal["Yes", "No"]
    MultipleLines: Literal["Yes", "No", "No phone service"]

    InternetService: Literal["DSL", "Fiber optic", "No"]

    OnlineSecurity: Literal["Yes", "No", "No internet service"]
    OnlineBackup: Literal["Yes", "No", "No internet service"]
    DeviceProtection: Literal["Yes", "No", "No internet service"]
    TechSupport: Literal["Yes", "No", "No internet service"]
    StreamingTV: Literal["Yes", "No", "No internet service"]
    StreamingMovies: Literal["Yes", "No", "No internet service"]

    Contract: Literal["Month-to-month", "One year", "Two year"]

    PaperlessBilling: Literal["Yes", "No"]

    PaymentMethod: Literal[
        "Electronic check",
        "Mailed check",
        "Bank transfer (automatic)",
        "Credit card (automatic)"
    ]

    MonthlyCharges: float
    TotalCharges: float


# ==========================================
# 5. HEALTH CHECK
# ==========================================

@app.get("/")
def home():

    return {
        "success": True,
        "message": "Welcome to ChurnAI Prediction API",
        "version": "2.0.0"
    }


@app.get("/health")
def health_check():

    if model_load_error or model is None:

        raise HTTPException(
            status_code=503,
            detail="Prediction model is not available. Check model files."
        )

    return {
        "success": True,
        "status": "healthy",
        "model_loaded": True,
        "database_connected": True,
        "message": "ChurnAI API is ready"
    }


# ==========================================
# 6. PREDICTION ENDPOINT
# ==========================================

@app.post("/predict")
def predict_churn(customer: CustomerData):

    if model_load_error or model is None or scaler is None:

        raise HTTPException(
            status_code=503,
            detail="Prediction model is not available."
        )

    data = customer.model_dump()

    # Validate phone service combinations

    if data["PhoneService"] == "No":

        if data["MultipleLines"] != "No phone service":

            raise HTTPException(
                status_code=400,
                detail="When PhoneService is No, MultipleLines must be No phone service."
            )

    elif data["MultipleLines"] == "No phone service":

        raise HTTPException(
            status_code=400,
            detail="No phone service is only valid when PhoneService is No."
        )

    # Validate internet service combinations

    internet_fields = [
        "OnlineSecurity",
        "OnlineBackup",
        "DeviceProtection",
        "TechSupport",
        "StreamingTV",
        "StreamingMovies"
    ]

    if data["InternetService"] == "No":

        for field in internet_fields:

            if data[field] != "No internet service":

                raise HTTPException(
                    status_code=400,
                    detail=f"{field} must be No internet service when InternetService is No."
                )

    else:

        for field in internet_fields:

            if data[field] == "No internet service":

                raise HTTPException(
                    status_code=400,
                    detail=f"{field} cannot be No internet service when InternetService is enabled."
                )

    # Validate numeric values

    if data["tenure"] < 0 or data["tenure"] > 100:

        raise HTTPException(
            status_code=400,
            detail="Tenure must be between 0 and 100."
        )

    if data["MonthlyCharges"] < 0 or data["TotalCharges"] < 0:

        raise HTTPException(
            status_code=400,
            detail="Charges cannot be negative."
        )

    if data["tenure"] == 0 and data["TotalCharges"] > 0:

        raise HTTPException(
            status_code=400,
            detail="TotalCharges should be 0 when tenure is 0."
        )

    try:

        # Convert input into DataFrame

        input_df = pd.DataFrame([data])

        # Apply training-time encoding

        input_df = pd.get_dummies(
            input_df,
            drop_first=True,
            dtype=int
        )

        # Match trained model feature columns

        input_df = input_df.reindex(
            columns=feature_names,
            fill_value=0
        )

        # Apply scaler

        scaled_data = scaler.transform(input_df)

        # Generate prediction

        prediction = int(
            model.predict(scaled_data)[0]
        )

        # Calculate churn probability

        churn_class_index = list(model.classes_).index(1)

        churn_probability = float(
            model.predict_proba(scaled_data)[0][churn_class_index]
        )

        probability_percent = round(
            churn_probability * 100,
            2
        )

        # Classify customer risk

        if probability_percent < 30:

            risk_level = "Low"

        elif probability_percent < 70:

            risk_level = "Medium"

        else:

            risk_level = "High"

        prediction_label = (
            "Churn" if prediction == 1 else "No Churn"
        )

        # Save prediction in SQLite database

        created_at = datetime.now(
            timezone.utc
        ).isoformat()

        with get_db_connection() as connection:

            cursor = connection.execute(
                """
                INSERT INTO prediction_history
                (
                    created_at,
                    prediction,
                    churn_probability,
                    risk_level,
                    customer_data
                )
                VALUES (?, ?, ?, ?, ?)
                """,
                (
                    created_at,
                    prediction_label,
                    probability_percent,
                    risk_level,
                    json.dumps(data)
                )
            )

            prediction_id = cursor.lastrowid

            connection.commit()

        # Return prediction result

        return {
            "success": True,
            "prediction_id": prediction_id,
            "prediction": prediction_label,
            "churn_probability": probability_percent,
            "risk_level": risk_level,
            "history_saved": True,
            "created_at": created_at
        }

    except HTTPException:
        raise

    except Exception as error:

        print(f"PREDICTION ERROR: {error}")

        raise HTTPException(
            status_code=500,
            detail="Prediction failed. Check the model, scaler and input configuration."
        )


# ==========================================
# 7. PREDICTION HISTORY ENDPOINT
# ==========================================

@app.get("/prediction-history")
def get_prediction_history(

    page: int = Query(default=1, ge=1),

    page_size: int = Query(default=10, ge=1, le=100)

):

    try:

        with get_db_connection() as connection:

            total = connection.execute(
                "SELECT COUNT(*) FROM prediction_history"
            ).fetchone()[0]

            offset = (page - 1) * page_size

            rows = connection.execute(
                """
                SELECT
                    id,
                    created_at,
                    prediction,
                    churn_probability,
                    risk_level,
                    customer_data

                FROM prediction_history

                ORDER BY id DESC

                LIMIT ? OFFSET ?
                """,
                (page_size, offset)
            ).fetchall()

        records = []

        for row in rows:

            records.append({

                "id": row["id"],

                "created_at": row["created_at"],

                "prediction": row["prediction"],

                "churn_probability": row["churn_probability"],

                "risk_level": row["risk_level"],

                "customer_data": json.loads(
                    row["customer_data"]
                )

            })

        return {

            "success": True,

            "records": records,

            "pagination": {

                "page": page,

                "page_size": page_size,

                "total": total,

                "total_pages": (
                    total + page_size - 1
                ) // page_size

            }

        }

    except Exception as error:

        print(f"HISTORY ERROR: {error}")

        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve prediction history."
        )


# ==========================================
# 8. PREDICTION RISK SUMMARY ENDPOINT
# ==========================================

@app.get("/prediction-summary")
def get_prediction_summary():

    try:

        with get_db_connection() as connection:

            total = connection.execute(
                "SELECT COUNT(*) FROM prediction_history"
            ).fetchone()[0]

            risk_rows = connection.execute(
                """
                SELECT
                    risk_level,
                    COUNT(*) AS total

                FROM prediction_history

                GROUP BY risk_level
                """
            ).fetchall()

            churned = connection.execute(
                """
                SELECT COUNT(*)

                FROM prediction_history

                WHERE prediction = 'Churn'
                """
            ).fetchone()[0]

        risk_counts = {
            "High": 0,
            "Medium": 0,
            "Low": 0
        }

        for row in risk_rows:

            risk_counts[row["risk_level"]] = row["total"]

        return {

            "success": True,

            "total_predictions": total,

            "predicted_churn": churned,

            "predicted_no_churn": total - churned,

            "high_risk": risk_counts["High"],

            "medium_risk": risk_counts["Medium"],

            "low_risk": risk_counts["Low"]

        }

    except Exception as error:

        print(f"SUMMARY ERROR: {error}")

        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve prediction summary."
        )


# ==========================================
# 9. CUSTOMER ANALYTICS
# ==========================================

DATASET_PATH = (
    Path(__file__).resolve().parent
    / "data"
    / "cleaned_customer_churn.csv"
)


def get_analytics_dataset():

    if not DATASET_PATH.exists():

        raise HTTPException(
            status_code=503,
            detail="Cleaned customer dataset was not found."
        )

    try:

        df = pd.read_csv(DATASET_PATH)

        required_columns = [
            "customerID",
            "tenure",
            "Contract",
            "InternetService",
            "PaymentMethod",
            "MonthlyCharges",
            "TotalCharges",
            "Churn"
        ]

        missing_columns = [
            col for col in required_columns
            if col not in df.columns
        ]

        if missing_columns:

            raise HTTPException(
                status_code=500,
                detail="Dataset is missing required analytics columns."
            )

        return df

    except HTTPException:
        raise

    except Exception as error:

        print(f"DATASET ERROR: {error}")

        raise HTTPException(
            status_code=500,
            detail="Unable to read the customer analytics dataset."
        )


def grouped_churn_data(df, column):

    result = (

        df.groupby(column)["Churn"]

        .agg(

            total="count",

            churned=lambda values: (
                values == "Yes"
            ).sum()

        )

        .reset_index()

    )

    result["retained"] = (
        result["total"] - result["churned"]
    )

    result["churn_rate"] = (

        result["churned"] / result["total"] * 100

    ).round(2)

    return json.loads(
        result.to_json(orient="records")
    )


@app.get("/analytics")
def customer_analytics(

    search: str = "",

    churn: str = "All",

    contract: str = "All",

    internet_service: str = "All",

    payment_method: str = "All",

    page: int = 1,

    page_size: int = 10

):

    df = get_analytics_dataset()

    # Validate pagination

    if page < 1 or page_size < 1 or page_size > 100:

        raise HTTPException(
            status_code=400,
            detail="Invalid pagination values."
        )

    # Overall dataset metrics

    total_customers = len(df)

    churned_customers = int(
        (df["Churn"] == "Yes").sum()
    )

    retained_customers = int(
        (df["Churn"] == "No").sum()
    )

    churn_rate = round(

        churned_customers / total_customers * 100,

        2

    ) if total_customers else 0

    summary = {

        "total_customers": total_customers,

        "churned_customers": churned_customers,

        "retained_customers": retained_customers,

        "churn_rate": churn_rate,

        "average_tenure": round(
            float(df["tenure"].mean()), 2
        ),

        "average_monthly_charges": round(
            float(df["MonthlyCharges"].mean()), 2
        )

    }

    # Apply customer filters

    filtered = df.copy()

    if churn != "All":

        filtered = filtered[
            filtered["Churn"] == churn
        ]

    if contract != "All":

        filtered = filtered[
            filtered["Contract"] == contract
        ]

    if internet_service != "All":

        filtered = filtered[
            filtered["InternetService"] == internet_service
        ]

    if payment_method != "All":

        filtered = filtered[
            filtered["PaymentMethod"] == payment_method
        ]

    if search.strip():

        term = search.strip().lower()

        filtered = filtered[

            filtered["customerID"]
            .astype(str)
            .str.lower()
            .str.contains(term, na=False)

        ]

    # Pagination

    filtered_total = len(filtered)

    start = (page - 1) * page_size

    end = start + page_size

    customer_records = json.loads(

        filtered.iloc[start:end].to_json(
            orient="records"
        )

    )

    return {

        "success": True,

        "summary": summary,

        "churn_distribution": [

            {
                "name": "Retained",
                "value": retained_customers
            },

            {
                "name": "Churned",
                "value": churned_customers
            }

        ],

        "by_contract": grouped_churn_data(
            df, "Contract"
        ),

        "by_internet_service": grouped_churn_data(
            df, "InternetService"
        ),

        "by_payment_method": grouped_churn_data(
            df, "PaymentMethod"
        ),

        "by_tenure": grouped_churn_data(
            df, "tenure"
        ),

        "customers": customer_records,

        "pagination": {

            "page": page,

            "page_size": page_size,

            "total": filtered_total,

            "total_pages": (
                filtered_total + page_size - 1
            ) // page_size

        }

    }

# ==========================================
# 10. RETENTION STRATEGY - BULK ML SCORING
# ==========================================

def get_customer_retention_segment(row, median_monthly):
    risk = row["Predicted Risk"]
    tenure = row["tenure"]
    monthly = row["MonthlyCharges"]

    if risk == "High":
        return "High Risk - Immediate Attention"
    if risk == "Medium":
        return "Medium Risk - Engagement"
    if tenure <= 12:
        return "New Customer - Onboarding"
    if tenure >= 48:
        return "Loyal Customer"
    if monthly >= median_monthly:
        return "High Value - Stable"
    return "Stable Customer"


def get_customer_retention_action(segment):
    recommendations = {
        "High Risk - Immediate Attention":
            "Prioritize customer outreach. Understand service concerns, review billing issues and offer a suitable retention solution.",
        "Medium Risk - Engagement":
            "Schedule a proactive check-in. Explain available plans and review whether the current service meets customer needs.",
        "New Customer - Onboarding":
            "Provide onboarding guidance. Explain services, billing and support channels.",
        "Loyal Customer":
            "Recognize customer loyalty. Offer relevant loyalty benefits and maintain service quality.",
        "High Value - Stable":
            "Maintain service quality and monitor satisfaction. Offer relevant upgrades only when useful.",
        "Stable Customer":
            "Continue regular engagement and monitor changes in customer behaviour."
    }
    return recommendations.get(segment, "Review customer needs and provide appropriate support.")


@app.get("/retention")
def retention_strategy(
    risk: str = Query(default="All", pattern="^(All|Low|Medium|High)$"),
    contract: str = "All",
    search: str = "",
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100)
):
    if model_load_error or model is None or scaler is None or feature_names is None:
        raise HTTPException(status_code=503, detail="Trained prediction model is not available.")

    try:
        data = get_analytics_dataset()

        # Match the original Streamlit model preprocessing exactly.
        model_input = data.drop(
            columns=["customerID", "Churn"],
            errors="ignore"
        )

        encoded = pd.get_dummies(
            model_input,
            drop_first=True,
            dtype=int
        )

        encoded = encoded.reindex(
            columns=feature_names,
            fill_value=0
        )

        scaled_data = scaler.transform(encoded)

        classes = list(model.classes_)
        if 1 not in classes:
            raise ValueError("Churn class 1 is not available in the model.")

        churn_index = classes.index(1)
        probabilities = model.predict_proba(scaled_data)

        result = data.copy()
        result["Predicted Churn Probability (%)"] = probabilities[:, churn_index] * 100

        # Original risk limits: Low < 30, Medium < 70, High >= 70.
        result["Predicted Risk"] = result["Predicted Churn Probability (%)"].apply(
            lambda probability: (
                "Low" if probability < 30
                else "Medium" if probability < 70
                else "High"
            )
        )

        median_monthly = float(data["MonthlyCharges"].median())

        result["Customer Segment"] = result.apply(
            lambda row: get_customer_retention_segment(row, median_monthly),
            axis=1
        )

        result["Recommended Action"] = result["Customer Segment"].apply(
            get_customer_retention_action
        )

        # Overall metrics are calculated before filters.
        risk_counts = result["Predicted Risk"].value_counts()

        high_count = int(risk_counts.get("High", 0))
        medium_count = int(risk_counts.get("Medium", 0))
        low_count = int(risk_counts.get("Low", 0))

        summary = {
            "total_customers": len(result),
            "high_priority": high_count,
            "medium_priority": medium_count,
            "low_risk": low_count,
            "total_at_risk": high_count + medium_count
        }

        segment_distribution = (
            result["Customer Segment"]
            .value_counts()
            .rename_axis("segment")
            .reset_index(name="customers")
        )

        # Calculate business insights from ALL model-scored customers.
        high_risk_customers = result[result["Predicted Risk"] == "High"]
        medium_risk_customers = result[result["Predicted Risk"] == "Medium"]

        def build_risk_insights(group):
            if len(group) == 0:
                return {
                    "customers": 0,
                    "average_tenure": 0,
                    "average_monthly_charges": 0,
                    "top_contract": "N/A",
                    "top_contract_share": 0,
                    "top_internet_service": "N/A"
                }

            contract_counts = group["Contract"].value_counts()
            internet_counts = group["InternetService"].value_counts()

            return {
                "customers": int(len(group)),
                "average_tenure": round(float(group["tenure"].mean()), 1),
                "average_monthly_charges": round(float(group["MonthlyCharges"].mean()), 2),
                "top_contract": str(contract_counts.index[0]),
                "top_contract_share": round(
                    float(contract_counts.iloc[0] / len(group) * 100), 1
                ),
                "top_internet_service": str(internet_counts.index[0])
            }

        insights = {
            "high_risk": build_risk_insights(high_risk_customers),
            "medium_risk": build_risk_insights(medium_risk_customers)
        }
        # Apply requested filters.
        filtered = result.copy()

        if risk != "All":
            filtered = filtered[filtered["Predicted Risk"] == risk]

        if contract != "All":
            filtered = filtered[filtered["Contract"] == contract]

        if search.strip():
            term = search.strip().lower()
            filtered = filtered[
                filtered["customerID"].astype(str).str.lower().str.contains(
                    term, na=False
                )
            ]

        filtered = filtered.sort_values(
            "Predicted Churn Probability (%)",
            ascending=False
        )

        filtered_total = len(filtered)
        start = (page - 1) * page_size
        end = start + page_size

        display_columns = [
            "customerID",
            "tenure",
            "Contract",
            "InternetService",
            "MonthlyCharges",
            "Predicted Churn Probability (%)",
            "Predicted Risk",
            "Customer Segment",
            "Recommended Action"
        ]

        customers = json.loads(
            filtered.iloc[start:end][display_columns].round(2).to_json(
                orient="records"
            )
        )

        return {
            "success": True,
            "summary": summary,
            "risk_distribution": {
                "High": high_count,
                "Medium": medium_count,
                "Low": low_count
            },
            "segment_distribution": json.loads(
                segment_distribution.to_json(orient="records")
            ),
            "insights": insights,
            "customers": customers,
            "pagination": {
                "page": page,
                "page_size": page_size,
                "total": filtered_total,
                "total_pages": (
                    filtered_total + page_size - 1
                ) // page_size
            },
            "risk_thresholds": {
                "low_below": 30,
                "medium_below": 70,
                "high_from": 70
            },
            "message": "Customer risk scores are generated using the saved trained model."
        }

    except HTTPException:
        raise

    except Exception as error:
        print(f"RETENTION STRATEGY ERROR: {error}")
        raise HTTPException(
            status_code=500,
            detail="Unable to generate customer retention intelligence."
        )



# DATA CLEANING API ROUTER
from cleaning_router import router as cleaning_router
app.include_router(cleaning_router)



