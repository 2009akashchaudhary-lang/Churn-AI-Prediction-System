"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import ModelPerformance from "../components/ModelPerformance";
import CustomerAnalytics from "../components/CustomerAnalytics";
import RetentionStrategy from "../components/RetentionStrategy";
import ReportsCenter from "../components/ReportsCenter";
import DataCleaning from "../components/DataCleaning";
import AboutTeam from "../components/AboutTeam";
import { LayoutDashboard, BrainCircuit, Activity, BarChart3, ShieldCheck, FileText, Database, Users, UserMinus, TrendingUp, UserCheck, Server, RefreshCw, History } from "lucide-react";

// Local development URL. For deployment, configure NEXT_PUBLIC_API_URL.
const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://churn-ai-prediction-system-76l3.vercel.app";

const menu = [
  { name: "Overview", icon: <LayoutDashboard size={18} strokeWidth={1.8} /> },
  { name: "AI Prediction", icon: <BrainCircuit size={18} strokeWidth={1.8} /> },
  { name: "Model Performance", icon: <Activity size={18} strokeWidth={1.8} /> },
  { name: "Customer Analytics", icon: <BarChart3 size={18} strokeWidth={1.8} /> },
  { name: "Retention Strategy", icon: <ShieldCheck size={18} strokeWidth={1.8} /> },
  { name: "Reports Center", icon: <FileText size={18} strokeWidth={1.8} /> },
  { name: "Data Cleaning", icon: <Database size={18} strokeWidth={1.8} /> },
  { name: "About & Team", icon: <Users size={18} strokeWidth={1.8} /> },
];

const predictionFields = [
  { key: "gender", label: "Gender", options: ["Male", "Female"] },
  { key: "seniorCitizen", label: "Senior Citizen", options: ["0", "1"] },
  { key: "partner", label: "Partner", options: ["Yes", "No"] },
  { key: "dependents", label: "Dependents", options: ["Yes", "No"] },
  { key: "phoneService", label: "Phone Service", options: ["Yes", "No"] },
  {
    key: "multipleLines",
    label: "Multiple Lines",
    options: ["Yes", "No", "No phone service"],
  },
  {
    key: "internetService",
    label: "Internet Service",
    options: ["DSL", "Fiber optic", "No"],
  },
  {
    key: "onlineSecurity",
    label: "Online Security",
    options: ["Yes", "No", "No internet service"],
  },
  {
    key: "onlineBackup",
    label: "Online Backup",
    options: ["Yes", "No", "No internet service"],
  },
  {
    key: "deviceProtection",
    label: "Device Protection",
    options: ["Yes", "No", "No internet service"],
  },
  {
    key: "techSupport",
    label: "Tech Support",
    options: ["Yes", "No", "No internet service"],
  },
  {
    key: "streamingTV",
    label: "Streaming TV",
    options: ["Yes", "No", "No internet service"],
  },
  {
    key: "streamingMovies",
    label: "Streaming Movies",
    options: ["Yes", "No", "No internet service"],
  },
  {
    key: "contract",
    label: "Contract",
    options: ["Month-to-month", "One year", "Two year"],
  },
  {
    key: "paperlessBilling",
    label: "Paperless Billing",
    options: ["Yes", "No"],
  },
  {
    key: "paymentMethod",
    label: "Payment Method",
    options: [
      "Electronic check",
      "Mailed check",
      "Bank transfer (automatic)",
      "Credit card (automatic)",
    ],
  },
];

const numberFields = [
  { key: "tenure", label: "Tenure (Months)", placeholder: "Example: 12" },
  {
    key: "monthlyCharges",
    label: "Monthly Charges ($)",
    placeholder: "Example: 70",
  },
  {
    key: "totalCharges",
    label: "Total Charges ($)",
    placeholder: "Example: 840",
  },
];

type AnalyticsResponse = {
  summary: {
    total_customers: number;
    churned_customers: number;
    retained_customers: number;
    churn_rate: number;
    average_tenure: number;
    average_monthly_charges: number;
  };
  by_contract: {
    Contract: string;
    total: number;
    churned: number;
    retained: number;
    churn_rate: number;
  }[];
};

type PredictionResult = {
  prediction: string;
  churn_probability: number;
  risk_level: string;
  prediction_id?: number;
  history_saved?: boolean;
};

type PredictionSummary = {
  success: boolean;
  total_predictions: number;
  predicted_churn: number;
  predicted_no_churn: number;
  high_risk: number;
  medium_risk: number;
  low_risk: number;
};

type PredictionHistoryItem = {
  id: number;
  created_at: string;
  prediction: string;
  churn_probability: number;
  risk_level: string;
  customer_data: Record<string, string | number>;
};

type PredictionHistoryResponse = {
  success: boolean;
  records: PredictionHistoryItem[];
  pagination: {
    page: number;
    page_size: number;
    total: number;
    total_pages: number;
  };
};

export default function Home() {
  const [active, setActive] = useState("Overview");
  const [mobileMenu, setMobileMenu] = useState(false);

  // Live analytics state
  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [analyticsError, setAnalyticsError] = useState("");

  // Live prediction summary and history state
  const [predictionSummary, setPredictionSummary] =
    useState<PredictionSummary | null>(null);
  const [predictionHistory, setPredictionHistory] = useState<
    PredictionHistoryItem[]
  >([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState("");
  const predictionRequestRef = useRef(0);

  const loadAnalytics = useCallback(async (signal?: AbortSignal) => {
    try {
      setAnalyticsLoading(true);
      setAnalyticsError("");

      const response = await fetch(`${API_BASE_URL}/analytics`, {
        signal,
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error(`Analytics API error (${response.status})`);
      }

      const data: AnalyticsResponse = await response.json();

      if (
        !data.summary ||
        !Array.isArray(data.by_contract) ||
        typeof data.summary.total_customers !== "number"
      ) {
        throw new Error("Unexpected analytics response from backend.");
      }

      setAnalytics(data);
    } catch (error) {
      if (signal?.aborted) return;

      setAnalyticsError(
        error instanceof Error
          ? error.message
          : "Unable to load dashboard analytics."
      );
    } finally {
      if (!signal?.aborted) {
        setAnalyticsLoading(false);
      }
    }
  }, []);

  const loadPredictionData = useCallback(async () => {
    const requestId = ++predictionRequestRef.current;

    try {
      setHistoryLoading(true);
      setHistoryError("");

      const [summaryResponse, historyResponse] = await Promise.all([
        fetch(`${API_BASE_URL}/prediction-summary`, {
          cache: "no-store",
        }),
        fetch(`${API_BASE_URL}/prediction-history?page=1&page_size=10`, {
          cache: "no-store",
        }),
      ]);

      if (!summaryResponse.ok) {
        throw new Error(
          `Prediction summary API error (${summaryResponse.status})`
        );
      }

      if (!historyResponse.ok) {
        throw new Error(
          `Prediction history API error (${historyResponse.status})`
        );
      }

      const summaryData: PredictionSummary = await summaryResponse.json();
      const historyData: PredictionHistoryResponse =
        await historyResponse.json();

      if (
        summaryData.success !== true ||
        typeof summaryData.total_predictions !== "number" ||
        historyData.success !== true ||
        !Array.isArray(historyData.records)
      ) {
        throw new Error("Unexpected prediction data received from backend.");
      }

      // Ignore older requests if a newer refresh has started.
      if (requestId !== predictionRequestRef.current) return;

      setPredictionSummary(summaryData);
      setPredictionHistory(historyData.records);
    } catch (error) {
      if (requestId !== predictionRequestRef.current) return;

      setHistoryError(
        error instanceof Error
          ? error.message
          : "Unable to load prediction information."
      );
    } finally {
      if (requestId === predictionRequestRef.current) {
        setHistoryLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    void loadAnalytics(controller.signal);
    void loadPredictionData();

    return () => controller.abort();
  }, [loadAnalytics, loadPredictionData]);

  const summary = analytics?.summary;

  // Dynamic dashboard cards
  const stats = [
    {
      label: "TOTAL CUSTOMERS",
      value: summary
        ? summary.total_customers.toLocaleString("en-US")
        : "-",
      change: "Live dataset records",
      icon: <Users size={22} strokeWidth={1.8} />,
    },
    {
      label: "CHURNED CUSTOMERS",
      value: summary
        ? summary.churned_customers.toLocaleString("en-US")
        : "-",
      change: "Historical churn records",
      icon: <UserMinus size={22} strokeWidth={1.8} />,
    },
    {
      label: "CHURN RATE",
      value: summary ? `${summary.churn_rate.toFixed(2)}%` : "-",
      change: "Historical churn percentage",
      icon: <TrendingUp size={22} strokeWidth={1.8} />,
    },
    {
      label: "RETAINED CUSTOMERS",
      value: summary
        ? summary.retained_customers.toLocaleString("en-US")
        : "-",
      change: "Historical retained records",
      icon: <UserCheck size={22} strokeWidth={1.8} />,
    },
  ];

  const contracts =
    analytics?.by_contract.map((item) => ({
      name: item.Contract,
      count: item.total.toLocaleString("en-US"),
      value: summary
        ? (item.total / summary.total_customers) * 100
        : 0,
    })) ?? [];

  const retentionRate =
    summary && summary.total_customers > 0
      ? (summary.retained_customers / summary.total_customers) * 100
      : 0;

  // Prediction form state
  const [predictionForm, setPredictionForm] = useState<
    Record<string, string>
  >({
    gender: "Male",
    seniorCitizen: "0",
    partner: "Yes",
    dependents: "No",
    tenure: "12",
    phoneService: "Yes",
    multipleLines: "No",
    internetService: "Fiber optic",
    onlineSecurity: "No",
    onlineBackup: "No",
    deviceProtection: "No",
    techSupport: "No",
    streamingTV: "No",
    streamingMovies: "No",
    contract: "Month-to-month",
    paperlessBilling: "Yes",
    paymentMethod: "Electronic check",
    monthlyCharges: "70",
    totalCharges: "840",
  });

  const [predictionMessage, setPredictionMessage] = useState("");
  const [isPredicting, setIsPredicting] = useState(false);
  const [predictionResult, setPredictionResult] =
    useState<PredictionResult | null>(null);

  const updatePredictionField = (key: string, value: string) => {
    setPredictionForm((previous) => ({
      ...previous,
      [key]: value,
    }));

    setPredictionMessage("");
    setPredictionResult(null);
  };

  const handlePreparePrediction = async () => {
    const requiredValues = Object.values(predictionForm);

    if (requiredValues.some((value) => value.trim() === "")) {
      setPredictionMessage(
        "Please fill in all customer details before continuing."
      );
      setPredictionResult(null);
      return;
    }

    const tenure = Number(predictionForm.tenure);
    const monthlyCharges = Number(predictionForm.monthlyCharges);
    const totalCharges = Number(predictionForm.totalCharges);

    if (
      !Number.isFinite(tenure) ||
      !Number.isFinite(monthlyCharges) ||
      !Number.isFinite(totalCharges) ||
      tenure < 0 ||
      tenure > 100 ||
      monthlyCharges < 0 ||
      totalCharges < 0
    ) {
      setPredictionMessage(
        "Please enter valid numeric values. Tenure must be between 0 and 100 months."
      );
      setPredictionResult(null);
      return;
    }

    if (tenure === 0 && totalCharges > 0) {
      setPredictionMessage(
        "Total Charges must be 0 when Tenure is 0 months."
      );
      setPredictionResult(null);
      return;
    }

    setIsPredicting(true);
    setPredictionResult(null);
    setPredictionMessage("");

    const payload = {
      gender: predictionForm.gender,
      SeniorCitizen: Number(predictionForm.seniorCitizen),
      Partner: predictionForm.partner,
      Dependents: predictionForm.dependents,
      tenure,
      PhoneService: predictionForm.phoneService,
      MultipleLines: predictionForm.multipleLines,
      InternetService: predictionForm.internetService,
      OnlineSecurity: predictionForm.onlineSecurity,
      OnlineBackup: predictionForm.onlineBackup,
      DeviceProtection: predictionForm.deviceProtection,
      TechSupport: predictionForm.techSupport,
      StreamingTV: predictionForm.streamingTV,
      StreamingMovies: predictionForm.streamingMovies,
      Contract: predictionForm.contract,
      PaperlessBilling: predictionForm.paperlessBilling,
      PaymentMethod: predictionForm.paymentMethod,
      MonthlyCharges: monthlyCharges,
      TotalCharges: totalCharges,
    };

    try {
      const response = await fetch(`${API_BASE_URL}/predict`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        const errorMessage =
          typeof data.detail === "string"
            ? data.detail
            : "The prediction request failed. Please check the customer details.";

        throw new Error(errorMessage);
      }

      if (
        data.success !== true ||
        typeof data.prediction !== "string" ||
        typeof data.churn_probability !== "number" ||
        typeof data.risk_level !== "string"
      ) {
        throw new Error(
          "The backend returned an unexpected prediction response."
        );
      }

      setPredictionResult({
        prediction: data.prediction,
        churn_probability: data.churn_probability,
        risk_level: data.risk_level,
        prediction_id:
          typeof data.prediction_id === "number"
            ? data.prediction_id
            : undefined,
        history_saved: data.history_saved === true,
      });

      setPredictionMessage("AI prediction completed successfully!");

      // Refresh dashboard summary and history after saving a prediction.
      void loadPredictionData();
    } catch (error) {
      setPredictionResult(null);

      setPredictionMessage(
        error instanceof Error
          ? `Prediction failed: ${error.message}`
          : "Unable to connect to the prediction server."
      );
    } finally {
      setIsPredicting(false);
    }
  };

  const riskColor =
    predictionResult?.risk_level.toLowerCase() === "high"
      ? "text-red-400 border-red-500/30 bg-red-500/10"
      : predictionResult?.risk_level.toLowerCase() === "medium"
        ? "text-yellow-400 border-yellow-500/30 bg-yellow-500/10"
        : "text-green-400 border-green-500/30 bg-green-500/10";

  return (
    <main className="min-h-screen bg-[#090b0f] text-white">
      <div className="flex min-h-screen">
        {/* SIDEBAR */}
        <aside
          className={`${
            mobileMenu ? "flex" : "hidden"
          } fixed inset-y-0 left-0 z-30 w-64 flex-col border-r border-white/10 bg-[#101318] p-5 md:flex md:static`}
        >
          <div className="mb-10 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#ff762e] text-xl font-black text-white">
              C
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-wide">
                Churn<span className="text-[#ff762e]">AI</span>
              </h1>
              <p className="text-xs text-gray-500">Customer Intelligence</p>
            </div>
          </div>

          <p className="mb-3 text-[10px] font-bold tracking-[2px] text-gray-500">
            MAIN MENU
          </p>

          <nav className="flex flex-col gap-2">
            {menu.map((item) => (
              <button
                key={item.name}
                onClick={() => {
                  setActive(item.name);
                  setMobileMenu(false);
                }}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-left text-sm transition ${
                  active === item.name
                    ? "bg-[#ff762e] font-semibold text-white shadow-lg shadow-orange-950/30"
                    : "text-gray-400 hover:bg-white/5 hover:text-white"
                }`}
              >
                <span className="text-lg">{item.icon}</span>
                {item.name}
              </button>
            ))}
          </nav>

          <div className="mt-auto rounded-xl border border-white/10 bg-[#171b22] p-4">
            <p className="text-sm font-semibold">ChurnAI Platform</p>
            <p className="mt-1 text-xs text-gray-500">
              Customer Intelligence Suite
            </p>

            <p className="mt-2 text-[10px] text-gray-500">
              AI-powered customer insights
            </p>
          </div>
        </aside>

        {/* MAIN CONTENT */}
        <section className="min-w-0 flex-1">
          {/* HEADER */}
          <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-white/10 bg-[#090b0f]/95 px-5 backdrop-blur-xl md:px-8">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileMenu(!mobileMenu)}
                className="rounded-lg border border-white/10 px-3 py-2 text-gray-300 md:hidden"
                aria-label="Toggle navigation menu"
              >
                -
              </button>

              <div>
                <h2 className="text-lg font-bold md:text-xl">{active}</h2>
                <p className="hidden text-xs text-gray-500 sm:block">
                  Customer Churn Prediction & Intelligence
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="hidden rounded-full border border-[#ff762e]/20 bg-[#ff762e]/10 px-3 py-1.5 text-xs text-[#ff9a63] sm:block">
                <Server size={14} strokeWidth={1.8} className="mr-1 inline" /> AI Insights
              </span>
              <div className="flex h-9 w-9 items-center justify-center rounded-full border border-[#ff762e]/40 bg-[#ff762e]/10 font-bold text-[#ff762e]">AI</div>
            </div>
          </header>

          <div className="p-5 md:p-8">
            {/* OVERVIEW PAGE */}
            {active === "Overview" ? (
              <>
                <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-center">
                  <div>
                    <p className="mb-2 text-xs font-semibold tracking-[2px] text-[#ff762e]">
                      BUSINESS INTELLIGENCE
                    </p>
                    <h3 className="text-2xl font-bold md:text-3xl">
                      Customer Overview
                    </h3>
                    <p className="mt-2 text-sm text-gray-500">
                      Monitor customer retention, churn behaviour and business
                      performance.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <span className="w-fit rounded-lg border border-white/10 bg-[#151920] px-4 py-2 text-xs text-gray-400">
                      Live Dataset
                    </span>

                    <button
                      type="button"
                      onClick={() => {
                        void loadAnalytics();
                        void loadPredictionData();
                      }}
                      disabled={analyticsLoading || historyLoading}
                      className="rounded-lg border border-[#ff762e]/30 bg-[#ff762e]/10 px-4 py-2 text-xs font-semibold text-[#ff762e] transition hover:bg-[#ff762e]/20 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {analyticsLoading || historyLoading
                        ? "Refreshing..."
                        : <><RefreshCw size={14} strokeWidth={1.8} className="inline" /> Refresh Data</>}
                    </button>
                  </div>
                </div>

                {analyticsLoading && !analytics && (
                  <div className="mb-6 rounded-xl border border-white/10 bg-[#12161c] p-5 text-sm text-gray-400">
                    Loading live analytics from your backend...
                  </div>
                )}

                {analyticsError && (
                  <div
                    role="alert"
                    className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 p-5"
                  >
                    <p className="font-semibold text-red-400">
                      Analytics connection failed
                    </p>
                    <p className="mt-2 text-sm text-gray-300">
                      {analyticsError}
                    </p>
                    <p className="mt-2 text-xs text-gray-400">
                      Check that your FastAPI backend is running on port 8000.
                    </p>
                    <button
                      type="button"
                      onClick={() => void loadAnalytics()}
                      className="mt-4 rounded-lg bg-red-500/20 px-4 py-2 text-xs font-semibold text-red-300 hover:bg-red-500/30"
                    >
                      Try Again
                    </button>
                  </div>
                )}

                <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {stats.map((stat) => (
                    <div
                      key={stat.label}
                      className="rounded-2xl border border-white/10 bg-[#12161c] p-5 transition hover:border-[#ff762e]/40"
                    >
                      <div className="flex items-center justify-between">
                        <p className="text-[10px] font-bold tracking-wider text-gray-500">
                          {stat.label}
                        </p>
                        <span className="text-xl text-[#ff762e]">
                          {stat.icon}
                        </span>
                      </div>
                      <p className="mt-4 text-3xl font-bold tracking-tight">
                        {stat.value}
                      </p>
                      <p className="mt-2 text-xs text-gray-500">
                        {stat.change}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mb-5 grid grid-cols-1 gap-5 xl:grid-cols-2">
                  {/* CUSTOMER RETENTION */}
                  <div className="rounded-2xl border border-white/10 bg-[#12161c] p-6">
                    <h4 className="font-semibold">Customer Retention</h4>
                    <p className="mt-1 text-xs text-gray-500">
                      Historical customer distribution
                    </p>

                    <div className="flex flex-col items-center justify-center gap-7 py-8 sm:flex-row">
                      <div
                        className="relative h-44 w-44 shrink-0 rounded-full"
                        style={{
                          background: `conic-gradient(#ff762e 0% ${retentionRate}%, #444b56 ${retentionRate}% 100%)`,
                        }}
                      >
                        <div className="absolute inset-5 flex flex-col items-center justify-center rounded-full bg-[#12161c]">
                          <span className="text-3xl font-bold">
                            {summary ? `${retentionRate.toFixed(2)}%` : "-"}
                          </span>
                          <span className="text-xs text-gray-500">
                            Retained
                          </span>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <div>
                          <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-[#ff762e]" />
                          <span className="text-sm text-gray-300">
                            Retained
                          </span>
                          <p className="ml-5 text-lg font-bold">
                            {summary
                              ? summary.retained_customers.toLocaleString(
                                  "en-US"
                                )
                              : "-"}
                          </p>
                        </div>
                        <div>
                          <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-[#444b56]" />
                          <span className="text-sm text-gray-300">
                            Churned
                          </span>
                          <p className="ml-5 text-lg font-bold">
                            {summary
                              ? summary.churned_customers.toLocaleString(
                                  "en-US"
                                )
                              : "-"}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* CONTRACTS */}
                  <div className="rounded-2xl border border-white/10 bg-[#12161c] p-6">
                    <h4 className="font-semibold">Customers by Contract</h4>
                    <p className="mt-1 text-xs text-gray-500">
                      Customer distribution by contract type
                    </p>

                    <div className="mt-8 space-y-7">
                      {contracts.map((contract) => (
                        <div key={contract.name}>
                          <div className="mb-2 flex justify-between gap-3 text-sm">
                            <span className="text-gray-300">
                              {contract.name}
                            </span>
                            <span className="text-gray-400">
                              {contract.count}
                            </span>
                          </div>
                          <div className="h-2.5 overflow-hidden rounded-full bg-white/5">
                            <div
                              className="h-full rounded-full bg-[#ff762e] transition-all duration-700"
                              style={{
                                width: `${Math.min(100, contract.value)}%`,
                              }}
                            />
                          </div>
                          <p className="mt-1 text-right text-[10px] text-gray-500">
                            {contract.value.toFixed(2)}% of customers
                          </p>
                        </div>
                      ))}

                      {!analyticsLoading &&
                        analytics &&
                        contracts.length === 0 && (
                          <p className="text-sm text-gray-500">
                            No contract data available.
                          </p>
                        )}
                    </div>
                  </div>
                </div>

                <div className="mb-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
                  {/* VERIFIED BUSINESS METRICS */}
                  <div className="rounded-2xl border border-white/10 bg-[#12161c] p-6">
                    <h4 className="font-semibold">Customer Insights</h4>
                    <p className="mt-1 text-xs text-gray-500">
                      Average values from the historical dataset
                    </p>

                    <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="rounded-xl bg-[#1b2028] p-5">
                        <p className="text-xs text-gray-500">
                          Average Monthly Charges
                        </p>
                        <p className="mt-3 text-2xl font-bold">
                          {summary
                            ? `$${summary.average_monthly_charges.toFixed(2)}`
                            : "-"}
                        </p>
                      </div>

                      <div className="rounded-xl bg-[#1b2028] p-5">
                        <p className="text-xs text-gray-500">
                          Average Customer Tenure
                        </p>
                        <p className="mt-3 text-2xl font-bold text-[#ff762e]">
                          {summary
                            ? `${summary.average_tenure.toFixed(2)} months`
                            : "-"}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* LIVE RISK SNAPSHOT */}
                  <div className="rounded-2xl border border-white/10 bg-[#12161c] p-6">
                    <h4 className="font-semibold">
                      AI Customer Risk Snapshot
                    </h4>
                    <p className="mt-1 text-xs text-gray-500">
                      Live risk distribution from saved ML predictions
                    </p>

                    <div className="mt-7 grid grid-cols-3 gap-3">
                      {[
                        {
                          label: "HIGH",
                          value: predictionSummary?.high_risk,
                          color: "text-red-400",
                        },
                        {
                          label: "MEDIUM",
                          value: predictionSummary?.medium_risk,
                          color: "text-yellow-400",
                        },
                        {
                          label: "LOW",
                          value: predictionSummary?.low_risk,
                          color: "text-green-400",
                        },
                      ].map((risk) => (
                        <div
                          key={risk.label}
                          className="rounded-xl bg-[#1b2028] p-4 text-center"
                        >
                          <p className="text-[10px] text-gray-500">
                            {risk.label} RISK
                          </p>
                          <p className={`mt-3 text-xl font-bold ${risk.color}`}>
                            {historyLoading ? "..." : risk.value ?? "-"}
                          </p>
                          <p className="mt-1 text-[10px] text-gray-600">
                            Saved predictions
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="mt-4 rounded-xl bg-[#1b2028] p-4">
                      <p className="text-xs text-gray-500">
                        Total AI Predictions
                      </p>
                      <p className="mt-2 text-2xl font-bold text-[#ff762e]">
                        {historyLoading
                          ? "..."
                          : predictionSummary?.total_predictions ?? "-"}
                      </p>
                    </div>

                    {historyError && (
                      <p className="mt-3 text-xs text-red-400">
                        {historyError}
                      </p>
                    )}
                  </div>
                </div>

                {/* RECENT PREDICTION HISTORY */}
                <div className="mb-5 rounded-2xl border border-white/10 bg-[#12161c] p-6">
                  <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                      <h4 className="font-semibold">
                        Recent Prediction History
                      </h4>
                      <p className="mt-1 text-xs text-gray-500">
                        Latest customer predictions saved in your database
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => void loadPredictionData()}
                      disabled={historyLoading}
                      className="rounded-lg border border-[#ff762e]/30 bg-[#ff762e]/10 px-4 py-2 text-xs font-semibold text-[#ff762e] hover:bg-[#ff762e]/20 disabled:opacity-50"
                    >
                      {historyLoading ? "Refreshing..." : <><History size={14} strokeWidth={1.8} className="inline" /> Refresh History</>}
                    </button>
                  </div>

                  {historyError && (
                    <p className="mb-4 text-sm text-red-400">{historyError}</p>
                  )}

                  {historyLoading ? (
                    <p className="py-8 text-center text-sm text-gray-500">
                      Loading prediction history...
                    </p>
                  ) : predictionHistory.length === 0 ? (
                    <p className="py-8 text-center text-sm text-gray-500">
                      No predictions yet. Generate your first AI prediction.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[650px] text-left text-sm">
                        <thead>
                          <tr className="border-b border-white/10 text-xs text-gray-500">
                            <th className="px-4 py-3">ID</th>
                            <th className="px-4 py-3">Date & Time</th>
                            <th className="px-4 py-3">Prediction</th>
                            <th className="px-4 py-3">Probability</th>
                            <th className="px-4 py-3">Risk Level</th>
                          </tr>
                        </thead>

                        <tbody>
                          {predictionHistory.map((item) => (
                            <tr
                              key={item.id}
                              className="border-b border-white/5 transition hover:bg-white/[0.03]"
                            >
                              <td className="px-4 py-4 font-semibold text-[#ff762e]">
                                #{item.id}
                              </td>
                              <td className="px-4 py-4 text-gray-400">
                                {new Date(item.created_at).toLocaleString()}
                              </td>
                              <td className="px-4 py-4 text-gray-200">
                                {item.prediction}
                              </td>
                              <td className="px-4 py-4 font-semibold">
                                {item.churn_probability.toFixed(2)}%
                              </td>
                              <td className="px-4 py-4">
                                <span
                                  className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                                    item.risk_level.toLowerCase() === "high"
                                      ? "border-red-500/30 bg-red-500/10 text-red-400"
                                      : item.risk_level.toLowerCase() ===
                                          "medium"
                                        ? "border-yellow-500/30 bg-yellow-500/10 text-yellow-400"
                                        : "border-green-500/30 bg-green-500/10 text-green-400"
                                  }`}
                                >
                                  {item.risk_level}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <p className="rounded-xl border border-[#ff762e]/20 bg-[#ff762e]/5 p-4 text-xs leading-6 text-gray-400">
                  Data note: Dashboard statistics are fetched from the
                  connected FastAPI analytics endpoint. Individual customer
                  predictions are generated by the machine learning backend.
                  Saved prediction history and risk counts are fetched from
                  the SQLite-backed prediction endpoints.
                </p>
              </>
            ) : active === "AI Prediction" ? (
              /* AI PREDICTION PAGE */
              <div>
                <div className="mb-8">
                  <p className="mb-2 text-xs font-semibold tracking-[2px] text-[#ff762e]">
                    MACHINE LEARNING
                  </p>
                  <h3 className="text-2xl font-bold md:text-3xl">
                    AI Churn Prediction
                  </h3>
                  <p className="mt-2 text-sm text-gray-500">
                    Enter customer details to generate a prediction using your
                    trained machine learning model.
                  </p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-[#12161c] p-5 md:p-7">
                  <h4 className="mb-2 text-lg font-semibold">
                    Customer Information
                  </h4>
                  <p className="mb-6 text-xs text-gray-500">
                    Fill in all 19 customer details.
                  </p>

                  <div className="grid grid-cols-1 gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
                    {predictionFields.map((field) => (
                      <div key={field.key} className="mb-5">
                        <label
                          htmlFor={field.key}
                          className="mb-2 block text-sm text-gray-300"
                        >
                          {field.label}
                        </label>
                        <select
                          id={field.key}
                          value={predictionForm[field.key]}
                          onChange={(e) =>
                            updatePredictionField(field.key, e.target.value)
                          }
                          className="w-full rounded-xl border border-white/10 bg-[#1b2028] px-4 py-3 text-sm text-white outline-none focus:border-[#ff762e]"
                        >
                          {field.options.map((option) => (
                            <option key={option} value={option}>
                              {option}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}

                    {numberFields.map((field) => (
                      <div key={field.key} className="mb-5">
                        <label
                          htmlFor={field.key}
                          className="mb-2 block text-sm text-gray-300"
                        >
                          {field.label}
                        </label>
                        <input
                          id={field.key}
                          type="number"
                          min="0"
                          step="any"
                          value={predictionForm[field.key]}
                          placeholder={field.placeholder}
                          onChange={(e) =>
                            updatePredictionField(field.key, e.target.value)
                          }
                          className="w-full rounded-xl border border-white/10 bg-[#1b2028] px-4 py-3 text-sm text-white outline-none focus:border-[#ff762e]"
                        />
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={handlePreparePrediction}
                    disabled={isPredicting}
                    className="mt-3 w-full rounded-xl bg-[#ff762e] px-5 py-4 font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isPredicting
                      ? "Generating Prediction..."
                      : "Generate AI Prediction"}
                  </button>

                  {predictionMessage && (
                    <div
                      role="status"
                      className="mt-5 rounded-xl border border-[#ff762e]/30 bg-[#ff762e]/10 p-4 text-sm leading-6 text-orange-200"
                    >
                      {predictionMessage}
                    </div>
                  )}

                  {predictionResult && (
                    <div className="mt-6 rounded-2xl border border-white/10 bg-[#171b22] p-5 md:p-6">
                      <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                        <div>
                          <p className="text-xs font-semibold tracking-[2px] text-[#ff762e]">
                            MODEL PREDICTION RESULT
                          </p>
                          <h4 className="mt-2 text-xl font-bold">
                            {predictionResult.prediction}
                          </h4>
                        </div>

                        <span
                          className={`w-fit rounded-full border px-4 py-2 text-sm font-semibold ${riskColor}`}
                        >
                          {predictionResult.risk_level} Risk
                        </span>
                      </div>

                      <div className="rounded-xl bg-[#1b2028] p-5">
                        <div className="mb-3 flex items-center justify-between gap-3">
                          <span className="text-sm text-gray-400">
                            Churn Probability
                          </span>
                          <span className="text-2xl font-bold text-[#ff762e]">
                            {predictionResult.churn_probability.toFixed(2)}%
                          </span>
                        </div>

                        <div className="h-3 overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full bg-[#ff762e] transition-all duration-500"
                            style={{
                              width: `${Math.min(
                                100,
                                Math.max(
                                  0,
                                  predictionResult.churn_probability
                                )
                              )}%`,
                            }}
                          />
                        </div>
                      </div>

                      {predictionResult.history_saved && (
                        <p className="mt-4 text-xs font-medium text-green-400">
                          - Prediction #{predictionResult.prediction_id} saved
                          successfully to history.
                        </p>
                      )}

                      <p className="mt-4 text-xs leading-6 text-gray-400">
                        This result is generated by the trained machine
                        learning model using the customer information entered
                        above.
                      </p>
                    </div>
                  )}
                </div>

                <p className="mt-5 rounded-xl border border-white/10 bg-[#12161c] p-4 text-xs leading-6 text-gray-500">
                  Backend connection: The prediction form sends customer
                  details to your FastAPI server, which uses the saved machine
                  learning model to calculate the result. The local API must
                  be running for predictions to work.
                </p>
              </div>
            ) : active === "Customer Analytics" ? (
              <CustomerAnalytics />
            ) : active === "Model Performance" ? (
              <ModelPerformance />
            ) : active === "Retention Strategy" ? (
              <RetentionStrategy />
            ) : active === "Reports Center" ? (
              <ReportsCenter />
            ) : active === "Data Cleaning" ? (
              <DataCleaning />
            ) : active === "About & Team" ? (
              <AboutTeam />
            ) : (
              /* OTHER MODULES */
              <div className="flex min-h-[65vh] flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#12161c] p-8 text-center">
                <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#ff762e]/10 text-3xl text-[#ff762e]">
                  {menu.find((item) => item.name === active)?.icon}
                </div>

                <p className="text-xs font-bold tracking-[2px] text-[#ff762e]">
                  CHURN AI MODULE
                </p>

                <h3 className="mt-3 text-2xl font-bold">{active}</h3>

                <p className="mt-3 max-w-md text-sm leading-6 text-gray-500">
                  This module is planned for the next development phase. Your
                  existing Streamlit features will be progressively integrated
                  into this new platform.
                </p>

                <span className="mt-6 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs text-gray-400">
                  Under Development
                </span>
              </div>
            )}

            <footer className="mt-10 border-t border-white/10 py-6 text-center text-xs text-gray-600">
              (c) 2026 ChurnAI - Customer Intelligence Platform - Development
              Version
            </footer>
          </div>
        </section>
      </div>
    </main>
  );
}





