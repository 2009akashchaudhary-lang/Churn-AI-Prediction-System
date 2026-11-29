import io
import json
from pathlib import Path
from typing import Optional

import pandas as pd
from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from fastapi.responses import Response


router = APIRouter(prefix="/cleaning", tags=["Data Cleaning"])

PROJECT_ROOT = Path(__file__).resolve().parent
ORIGINAL_DATA_PATH = (
    PROJECT_ROOT / "data" / "WA_Fn-UseC_-Telco-Customer-Churn.csv"
)

MAX_UPLOAD_BYTES = 15 * 1024 * 1024
MAX_ROWS = 100_000


def load_dataframe(source: str, file: Optional[UploadFile], content: Optional[bytes] = None):
    if source == "original":
        if not ORIGINAL_DATA_PATH.exists():
            raise HTTPException(status_code=404, detail="Original dataset was not found.")

        try:
            df = pd.read_csv(ORIGINAL_DATA_PATH)
        except Exception:
            raise HTTPException(status_code=400, detail="Unable to read the original dataset.")

    elif source == "upload":
        if content is None:
            raise HTTPException(status_code=400, detail="Please upload a CSV file.")

        if len(content) > MAX_UPLOAD_BYTES:
            raise HTTPException(status_code=413, detail="CSV file exceeds the 15 MB upload limit.")

        if file and file.filename and not file.filename.lower().endswith(".csv"):
            raise HTTPException(status_code=415, detail="Only CSV files are supported.")

        try:
            try:
                df = pd.read_csv(io.BytesIO(content), encoding="utf-8-sig")
            except UnicodeDecodeError:
                df = pd.read_csv(io.BytesIO(content), encoding="latin-1")
        except Exception:
            raise HTTPException(status_code=400, detail="Unable to parse this CSV file.")

    else:
        raise HTTPException(status_code=400, detail="Invalid dataset source.")

    if df.empty:
        raise HTTPException(status_code=400, detail="The selected dataset has no rows.")

    if len(df) > MAX_ROWS:
        raise HTTPException(status_code=413, detail=f"Maximum supported rows: {MAX_ROWS:,}.")

    if len(df.columns) == 0:
        raise HTTPException(status_code=400, detail="The CSV has no columns.")

    return df


def get_quality_report(df: pd.DataFrame):
    rows, columns = df.shape
    total_cells = rows * columns

    # Use a temporary copy for accurate quality profiling.
    # Blank and whitespace-only strings count as missing values.
    report_df = df.copy()

    for column_name in report_df.columns:
        column_series = report_df[column_name]

        if (
            pd.api.types.is_object_dtype(column_series.dtype)
            or pd.api.types.is_string_dtype(column_series.dtype)
        ):
            report_df[column_name] = column_series.replace(
                r"^\s*$", pd.NA, regex=True
            )

    missing_total = int(report_df.isna().sum().sum())
    duplicate_rows = int(df.duplicated().sum())

    completeness = (
        100 * (1 - missing_total / total_cells)
        if total_cells else 100
    )
    uniqueness = (
        100 * (1 - duplicate_rows / rows)
        if rows else 100
    )

    # Transparent score: 80% completeness + 20% row uniqueness.
    quality_score = round(0.8 * completeness + 0.2 * uniqueness, 2)

    profiles = []
    outliers = []

    for column in report_df.columns:
        series = report_df[column]
        missing = int(series.isna().sum())
        unique = int(series.nunique(dropna=True))

        item = {
            "column": str(column),
            "dtype": str(series.dtype),
            "missing": missing,
            "missing_percent": round(missing / rows * 100, 2) if rows else 0,
            "unique": unique,
            "unique_percent": round(unique / rows * 100, 2) if rows else 0,
        }

        if pd.api.types.is_numeric_dtype(series) and not pd.api.types.is_bool_dtype(series):
            numeric = series.dropna()
            if not numeric.empty:
                q1 = float(numeric.quantile(0.25))
                q3 = float(numeric.quantile(0.75))
                iqr = q3 - q1
                lower = q1 - 1.5 * iqr
                upper = q3 + 1.5 * iqr

                outlier_count = int(((numeric < lower) | (numeric > upper)).sum())

                item["statistics"] = {
                    "mean": round(float(numeric.mean()), 3),
                    "median": round(float(numeric.median()), 3),
                    "min": round(float(numeric.min()), 3),
                    "max": round(float(numeric.max()), 3),
                    "std": round(float(numeric.std()), 3) if len(numeric) > 1 else 0,
                }
                item["outliers"] = outlier_count

                outliers.append({
                    "column": str(column),
                    "count": outlier_count,
                    "lower_bound": round(lower, 3),
                    "upper_bound": round(upper, 3),
                })

        profiles.append(item)

    duplicate_customer_ids = 0
    if "customerID" in df.columns:
        duplicate_customer_ids = int(
            df["customerID"].duplicated(keep=False).sum()
        )

    diagnostics = []

    if missing_total:
        diagnostics.append({
            "severity": "warning",
            "title": "Missing values detected",
            "detail": f"{missing_total:,} empty cells need review."
        })

    if duplicate_rows:
        diagnostics.append({
            "severity": "warning",
            "title": "Duplicate records detected",
            "detail": f"{duplicate_rows:,} duplicate rows found."
        })

    if duplicate_customer_ids:
        diagnostics.append({
            "severity": "warning",
            "title": "Repeated customer IDs",
            "detail": f"{duplicate_customer_ids:,} rows contain a repeated customer ID."
        })

    if outliers and sum(item["count"] for item in outliers):
        diagnostics.append({
            "severity": "info",
            "title": "Potential numeric outliers",
            "detail": "IQR analysis found unusual numeric values. Review before removing them."
        })

    if not diagnostics:
        diagnostics.append({
            "severity": "success",
            "title": "No basic quality issues detected",
            "detail": "No missing cells or duplicate rows were found."
        })

    return {
        "summary": {
            "rows": rows,
            "columns": columns,
            "missing_values": missing_total,
            "duplicate_rows": duplicate_rows,
            "duplicate_customer_ids": duplicate_customer_ids,
            "memory_bytes": int(df.memory_usage(index=True, deep=True).sum()),
            "quality_score": round(quality_score, 2),
            "completeness_score": round(completeness, 2),
            "uniqueness_score": round(uniqueness, 1),
        },
        "columns": profiles,
        "outliers": outliers,
        "diagnostics": diagnostics,
        "score_method": "80% completeness + 20% row uniqueness. This is a transparent heuristic, not an industry certification."
    }


def clean_dataframe(
    original: pd.DataFrame,
    trim_spaces: bool,
    remove_duplicates: bool,
    convert_columns: list,
    missing_handling: str,
):
    result = original.copy(deep=True)

    rows_before = len(result)
    duplicates_removed = 0
    rows_removed_missing = 0
    converted_columns = []

    if trim_spaces:
        text_columns = result.select_dtypes(
            include=["object", "string"]
        ).columns

        for column in text_columns:
            result[column] = result[column].astype("string").str.strip()
            result[column] = result[column].replace("", pd.NA)

    missing_before = int(result.isna().sum().sum())

    for column in convert_columns:
        if column not in result.columns:
            raise HTTPException(
                status_code=400,
                detail=f"Unknown conversion column: {column}"
            )

        result[column] = pd.to_numeric(result[column], errors="coerce")
        converted_columns.append(column)

    if remove_duplicates:
        before = len(result)
        result = result.drop_duplicates()
        duplicates_removed = before - len(result)

    if missing_handling == "drop":
        before = len(result)
        result = result.dropna()
        rows_removed_missing = before - len(result)

    elif missing_handling == "median_mode":
        for column in result.columns:
            if not result[column].isna().any():
                continue

            if pd.api.types.is_numeric_dtype(result[column]):
                fill_value = result[column].median()
            else:
                modes = result[column].mode(dropna=True)
                fill_value = modes.iloc[0] if not modes.empty else None

            if fill_value is not None and pd.notna(fill_value):
                result[column] = result[column].fillna(fill_value)

    elif missing_handling != "keep":
        raise HTTPException(status_code=400, detail="Invalid missing-value strategy.")

    result = result.reset_index(drop=True)

    stats = {
        "rows_before": rows_before,
        "rows_after": len(result),
        "rows_removed": rows_before - len(result),
        "missing_before": missing_before,
        "missing_after": int(result.isna().sum().sum()),
        "duplicates_removed": duplicates_removed,
        "rows_removed_missing": rows_removed_missing,
        "converted_columns": converted_columns,
        "trim_spaces": trim_spaces,
        "remove_duplicates": remove_duplicates,
        "missing_handling": missing_handling,
    }

    return result, stats


async def read_request_dataset(source: str, file: Optional[UploadFile]):
    content = None

    if source == "upload":
        if file is None:
            raise HTTPException(status_code=400, detail="Please select a CSV file.")
        content = await file.read()

    return load_dataframe(source, file, content)


@router.post("/inspect")
async def inspect_dataset(
    source: str = Form("original"),
    file: Optional[UploadFile] = File(None),
):
    df = await read_request_dataset(source, file)
    report = get_quality_report(df)

    return {
        "success": True,
        "source": source,
        "filename": file.filename if file else "Original Telco Dataset",
        "summary": report["summary"],
        "columns": report["columns"],
        "outliers": report["outliers"],
        "diagnostics": report["diagnostics"],
        "score_method": report["score_method"],
        "preview": json.loads(df.head(20).to_json(orient="records")),
    }


@router.post("/preview")
async def preview_cleaning(
    source: str = Form("original"),
    file: Optional[UploadFile] = File(None),
    trim_spaces: bool = Form(True),
    remove_duplicates: bool = Form(True),
    convert_columns: str = Form("[]"),
    missing_handling: str = Form("keep"),
):
    df = await read_request_dataset(source, file)

    try:
        selected_columns = json.loads(convert_columns)
        if not isinstance(selected_columns, list) or not all(
            isinstance(column, str) for column in selected_columns
        ):
            raise ValueError()
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid conversion column selection.")

    cleaned, stats = clean_dataframe(
        df,
        trim_spaces,
        remove_duplicates,
        selected_columns,
        missing_handling,
    )

    return {
        "success": True,
        "stats": stats,
        "before_quality": get_quality_report(df)["summary"],
        "after_quality": get_quality_report(cleaned)["summary"],
        "cleaned_columns": [
            {
                "column": str(column),
                "dtype": str(cleaned[column].dtype),
                "missing": int(cleaned[column].isna().sum()),
                "missing_percent": round(float(cleaned[column].isna().mean() * 100), 2),
            }
            for column in cleaned.columns
        ],
        "preview": json.loads(cleaned.head(50).to_json(orient="records")),
    }


@router.post("/export")
async def export_cleaned_csv(
    source: str = Form("original"),
    file: Optional[UploadFile] = File(None),
    trim_spaces: bool = Form(True),
    remove_duplicates: bool = Form(True),
    convert_columns: str = Form("[]"),
    missing_handling: str = Form("keep"),
):
    df = await read_request_dataset(source, file)

    try:
        selected_columns = json.loads(convert_columns)
        if not isinstance(selected_columns, list) or not all(
            isinstance(column, str) for column in selected_columns
        ):
            raise ValueError()
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid conversion column selection.")

    cleaned, _ = clean_dataframe(
        df,
        trim_spaces,
        remove_duplicates,
        selected_columns,
        missing_handling,
    )

    csv_content = cleaned.to_csv(index=False).encode("utf-8-sig")

    return Response(
        content=csv_content,
        media_type="text/csv; charset=utf-8",
        headers={
            "Content-Disposition": 'attachment; filename="churnai_cleaned_dataset.csv"'
        },
    )





