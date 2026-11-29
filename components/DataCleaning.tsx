
"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://churn-ai-prediction-system-76l3.vercel.app";

type QualitySummary = {
  rows: number;
  columns: number;
  missing_values: number;
  duplicate_rows: number;
  duplicate_customer_ids: number;
  memory_bytes: number;
  quality_score: number;
  completeness_score: number;
  uniqueness_score: number;
};

type ColumnProfile = {
  column: string;
  dtype: string;
  missing: number;
  missing_percent: number;
  unique: number;
  unique_percent: number;
  mean?: number | null;
  median?: number | null;
  min?: number | null;
  max?: number | null;
  std?: number | null;
  outliers?: number;
};

type Diagnostic = {
  severity: string;
  title: string;
  detail: string;
};

type Inspection = {
  summary: QualitySummary;
  columns: ColumnProfile[];
  outliers: {
    column: string;
    count: number;
    lower_bound: number;
    upper_bound: number;
  }[];
  diagnostics: Diagnostic[];
  preview: Record<string, unknown>[];
  score_method?: string;
};

type CleaningStats = {
  rows_before: number;
  rows_after: number;
  rows_removed: number;
  missing_before: number;
  missing_after: number;
  duplicates_removed: number;
  rows_removed_missing: number;
  converted_columns: string[];
  trim_spaces: boolean;
  remove_duplicates: boolean;
  missing_handling: string;
};

type CleaningPreview = {
  stats: CleaningStats;
  before_quality: QualitySummary;
  after_quality: QualitySummary;
  cleaned_columns: string[];
  preview: Record<string, unknown>[];
};

const panel =
  "rounded-2xl border border-white/10 bg-[#111827]/80 shadow-lg shadow-black/20";

const buttonPrimary =
  "rounded-xl bg-orange-500 px-5 py-3 text-sm font-semibold text-black transition hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-50";

const buttonSecondary =
  "rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-medium text-gray-200 transition hover:bg-white/10 disabled:opacity-50";

function formatNumber(value?: number | null) {
  if (value === undefined || value === null || Number.isNaN(value)) return "—";
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
  }).format(value);
}

function formatBytes(bytes?: number) {
  if (!bytes) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getSeverityClass(severity: string) {
  const value = severity.toLowerCase();

  if (value.includes("high") || value.includes("error") || value.includes("critical")) {
    return "border-red-500/20 bg-red-500/10 text-red-300";
  }

  if (value.includes("medium") || value.includes("warning")) {
    return "border-yellow-500/20 bg-yellow-500/10 text-yellow-300";
  }

  return "border-blue-500/20 bg-blue-500/10 text-blue-300";
}

function MetricCard({
  label,
  value,
  description,
  accent = "orange",
}: {
  label: string;
  value: string | number;
  description?: string;
  accent?: string;
}) {
  const accentClass =
    accent === "green"
      ? "text-emerald-400"
      : accent === "blue"
        ? "text-blue-400"
        : accent === "red"
          ? "text-red-400"
          : "text-orange-400";

  return (
    <div className={`${panel} p-5`}>
      <p className="text-sm text-gray-400">{label}</p>
      <p className={`mt-3 text-3xl font-bold ${accentClass}`}>{value}</p>
      {description && (
        <p className="mt-2 text-xs text-gray-500">{description}</p>
      )}
    </div>
  );
}

function QualityBar({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  const safeValue = Math.max(0, Math.min(100, Number(value) || 0));

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="text-gray-300">{label}</span>
        <span className="font-semibold text-orange-400">
          {formatNumber(safeValue)}%
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-gradient-to-r from-orange-600 to-orange-400 transition-all duration-500"
          style={{ width: `${safeValue}%` }}
        />
      </div>
    </div>
  );
}

export default function DataCleaning() {
  const [source, setSource] = useState<"original" | "upload">("original");
  const [file, setFile] = useState<File | null>(null);

  const [inspection, setInspection] = useState<Inspection | null>(null);
  const [cleaningPreview, setCleaningPreview] =
    useState<CleaningPreview | null>(null);

  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [trimSpaces, setTrimSpaces] = useState(true);
  const [removeDuplicates, setRemoveDuplicates] = useState(true);
  const [missingHandling, setMissingHandling] = useState<
    "keep" | "drop" | "median_mode"
  >("median_mode");
  const [convertColumns, setConvertColumns] = useState<string[]>([]);

  const selectedColumns = useMemo(
    () => inspection?.columns || [],
    [inspection]
  );

  const selectedFileName = file?.name || "No CSV file selected";

  const createFormData = useCallback(
    (includeOptions = false) => {
      const formData = new FormData();

      formData.append("source", source);

      if (source === "upload" && file) {
        formData.append("file", file);
      }

      if (includeOptions) {
        formData.append("trim_spaces", String(trimSpaces));
        formData.append("remove_duplicates", String(removeDuplicates));
        formData.append("missing_handling", missingHandling);
        formData.append("convert_columns", JSON.stringify(convertColumns));
      }

      return formData;
    },
    [
      source,
      file,
      trimSpaces,
      removeDuplicates,
      missingHandling,
      convertColumns,
    ]
  );

  const inspectDataset = useCallback(async () => {
    if (source === "upload" && !file) {
      setError("Please select a CSV file before inspecting the dataset.");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");
    setCleaningPreview(null);

    try {
      const formData = new FormData();
      formData.append("source", source);

      if (source === "upload" && file) {
        formData.append("file", file);
      }

      const response = await fetch(`${API_BASE_URL}/cleaning/inspect`, {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to inspect the dataset.");
      }

      setInspection(data);
      setConvertColumns([]);
      setSuccess("Dataset inspected successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not connect to the cleaning API."
      );
    } finally {
      setLoading(false);
    }
  }, [source, file]);

  const generateCleaningPreview = async () => {
    if (source === "upload" && !file) {
      setError("Please select a CSV file first.");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(`${API_BASE_URL}/cleaning/preview`, {
        method: "POST",
        body: createFormData(true),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to generate cleaning preview.");
      }

      setCleaningPreview(data);
      setSuccess("Cleaning preview generated successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to generate cleaning preview."
      );
    } finally {
      setLoading(false);
    }
  };

  const exportCleanedDataset = async () => {
    if (source === "upload" && !file) {
      setError("Please select a CSV file first.");
      return;
    }

    setExporting(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(`${API_BASE_URL}/cleaning/export`, {
        method: "POST",
        body: createFormData(true),
      });

      if (!response.ok) {
        let message = "Unable to export cleaned dataset.";

        try {
          const data = await response.json();
          message = data.detail || message;
        } catch {
          // Keep the default message if the response is not JSON.
        }

        throw new Error(message);
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = "churnai_cleaned_dataset.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);
      setSuccess("Cleaned CSV downloaded successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "CSV export failed."
      );
    } finally {
      setExporting(false);
    }
  };

  useEffect(() => {
    if (source === "original") {
      inspectDataset();
    }
  }, [source, inspectDataset]);

  const toggleColumn = (columnName: string) => {
    setConvertColumns((current) =>
      current.includes(columnName)
        ? current.filter((item) => item !== columnName)
        : [...current, columnName]
    );
  };

  const activeSummary = inspection?.summary;

  return (
    <div className="min-h-screen space-y-7 bg-[#080d18] p-4 text-white sm:p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-orange-500/20 bg-orange-500/10 px-3 py-1 text-xs font-semibold text-orange-400">
            <span className="h-2 w-2 rounded-full bg-orange-400" />
            CHURNAI DATA INTELLIGENCE
          </div>

          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Data <span className="text-orange-400">Cleaning Studio</span>
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-400">
            Inspect dataset quality, identify data issues, configure cleaning
            operations and export your cleaned customer churn dataset.
          </p>
        </div>

        <button
          onClick={inspectDataset}
          disabled={loading || (source === "upload" && !file)}
          className={buttonPrimary}
        >
          {loading ? "Processing..." : "↻ Refresh Inspection"}
        </button>
      </div>

      {/* Alerts */}
      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
          <strong className="mr-2">Error:</strong>
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300">
          <strong className="mr-2">Success:</strong>
          {success}
        </div>
      )}

      {/* Dataset Source */}
      <section className={`${panel} p-5 sm:p-6`}>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Dataset Source</h2>
            <p className="mt-1 text-sm text-gray-400">
              Choose the original churn dataset or upload your own CSV.
            </p>
          </div>
          <span className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs text-gray-400">
            Maximum upload size: 15 MB
          </span>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <button
            onClick={() => {
              setSource("original");
              setFile(null);
              setInspection(null);
              setCleaningPreview(null);
              setError("");
              setSuccess("");
            }}
            className={`rounded-xl border p-4 text-left transition ${
              source === "original"
                ? "border-orange-500/60 bg-orange-500/10"
                : "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]"
            }`}
          >
            <div className="text-2xl">▤</div>
            <p className="mt-3 font-semibold">Original Dataset</p>
            <p className="mt-1 text-xs text-gray-400">
              Inspect the dataset already configured in the backend.
            </p>
            {source === "original" && (
              <p className="mt-3 text-xs font-semibold text-orange-400">
                ✓ Selected
              </p>
            )}
          </button>

          <button
            onClick={() => {
              setSource("upload");
              setInspection(null);
              setCleaningPreview(null);
              setError("");
              setSuccess("");
            }}
            className={`rounded-xl border p-4 text-left transition ${
              source === "upload"
                ? "border-orange-500/60 bg-orange-500/10"
                : "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]"
            }`}
          >
            <div className="text-2xl">⇧</div>
            <p className="mt-3 font-semibold">Upload Your CSV</p>
            <p className="mt-1 text-xs text-gray-400">
              Analyze another customer dataset from your computer.
            </p>
            {source === "upload" && (
              <p className="mt-3 text-xs font-semibold text-orange-400">
                ✓ Selected
              </p>
            )}
          </button>
        </div>

        {source === "upload" && (
          <div className="mt-5 rounded-xl border border-dashed border-orange-500/30 bg-orange-500/[0.04] p-5">
            <label className="mb-2 block text-sm font-medium text-gray-200">
              Select CSV file
            </label>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={(event) => {
                const selected = event.target.files?.[0] || null;
                setFile(selected);
                setInspection(null);
                setCleaningPreview(null);
                setError("");
                setSuccess("");
              }}
              className="block w-full cursor-pointer text-sm text-gray-400 file:mr-4 file:rounded-lg file:border-0 file:bg-orange-500 file:px-4 file:py-2 file:font-semibold file:text-black hover:file:bg-orange-400"
            />

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <p className="break-all text-xs text-gray-400">
                {selectedFileName}
              </p>
              <button
                onClick={inspectDataset}
                disabled={!file || loading}
                className={buttonPrimary}
              >
                {loading ? "Inspecting..." : "Inspect Uploaded CSV"}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Quality Overview */}
      {activeSummary && (
        <>
          <section>
            <div className="mb-4">
              <h2 className="text-xl font-bold">Dataset Quality Overview</h2>
              <p className="mt-1 text-sm text-gray-400">
                Live quality statistics returned by your backend API.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <MetricCard
                label="Total Records"
                value={formatNumber(activeSummary.rows)}
                description="Customer records in dataset"
                accent="blue"
              />
              <MetricCard
                label="Total Columns"
                value={formatNumber(activeSummary.columns)}
                description="Available dataset features"
              />
              <MetricCard
                label="Missing Values"
                value={formatNumber(activeSummary.missing_values)}
                description="Cells requiring attention"
                accent={activeSummary.missing_values > 0 ? "red" : "green"}
              />
              <MetricCard
                label="Duplicate Rows"
                value={formatNumber(activeSummary.duplicate_rows)}
                description="Repeated records detected"
                accent={activeSummary.duplicate_rows > 0 ? "red" : "green"}
              />
            </div>
          </section>

          <section className="grid gap-5 lg:grid-cols-2">
            <div className={`${panel} p-5 sm:p-6`}>
              <h2 className="text-lg font-semibold">Data Quality Score</h2>
              <p className="mt-1 text-sm text-gray-400">
                Backend-calculated quality indicators.
              </p>

              <div className="my-7 flex items-center justify-center">
                <div
                  className="flex h-40 w-40 items-center justify-center rounded-full"
                  style={{
                    background: `conic-gradient(#f97316 ${
                      Math.max(
                        0,
                        Math.min(100, activeSummary.quality_score || 0)
                      ) * 3.6
                    }deg, #263244 0deg)`,
                  }}
                >
                  <div className="flex h-32 w-32 flex-col items-center justify-center rounded-full bg-[#111827]">
                    <span className="text-4xl font-bold text-orange-400">
                      {formatNumber(activeSummary.quality_score)}
                    </span>
                    <span className="text-xs text-gray-400">out of 100</span>
                  </div>
                </div>
              </div>

              <div className="space-y-5">
                <QualityBar
                  label="Completeness"
                  value={activeSummary.completeness_score}
                />
                <QualityBar
                  label="Uniqueness"
                  value={activeSummary.uniqueness_score}
                />
              </div>

              <p className="mt-5 text-xs leading-5 text-gray-500">
                {inspection?.score_method ||
                  "Quality score is a backend heuristic based on completeness and row uniqueness. It is not an industry certification."}
              </p>
            </div>

            <div className={`${panel} p-5 sm:p-6`}>
              <h2 className="text-lg font-semibold">Dataset Information</h2>
              <p className="mt-1 text-sm text-gray-400">
                Additional dataset-level statistics.
              </p>

              <div className="mt-5 space-y-4">
                {[
                  ["Duplicate Customer IDs", activeSummary.duplicate_customer_ids],
                  ["Memory Usage", formatBytes(activeSummary.memory_bytes)],
                  ["Total Missing Cells", activeSummary.missing_values],
                  ["Total Duplicate Rows", activeSummary.duplicate_rows],
                ].map(([label, value]) => (
                  <div
                    key={String(label)}
                    className="flex items-center justify-between gap-3 border-b border-white/5 pb-3"
                  >
                    <span className="text-sm text-gray-400">{label}</span>
                    <span className="font-semibold text-gray-100">
                      {typeof value === "number" ? formatNumber(value) : value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Diagnostics */}
          <section className={`${panel} p-5 sm:p-6`}>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">Data Quality Diagnostics</h2>
                <p className="mt-1 text-sm text-gray-400">
                  Issues detected by the backend inspection process.
                </p>
              </div>
              <span className="rounded-lg bg-white/5 px-3 py-2 text-xs text-gray-400">
                {inspection?.diagnostics?.length || 0} findings
              </span>
            </div>

            {inspection?.diagnostics?.length ? (
              <div className="space-y-3">
                {inspection.diagnostics.map((item, index) => (
                  <div
                    key={`${item.title}-${index}`}
                    className={`rounded-xl border p-4 ${getSeverityClass(
                      item.severity
                    )}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold">{item.title}</p>
                      <span className="rounded-md bg-black/20 px-2 py-1 text-xs uppercase">
                        {item.severity}
                      </span>
                    </div>
                    <p className="mt-2 text-sm opacity-80">{item.detail}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-5 text-sm text-emerald-300">
                No diagnostic issues were returned by the backend.
              </div>
            )}
          </section>

          {/* Cleaning Controls */}
          <section className={`${panel} p-5 sm:p-6`}>
            <div className="mb-6">
              <h2 className="text-xl font-bold">Cleaning Configuration</h2>
              <p className="mt-1 text-sm text-gray-400">
                Select the cleaning operations you want to apply.
              </p>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <input
                  type="checkbox"
                  checked={trimSpaces}
                  onChange={(event) => setTrimSpaces(event.target.checked)}
                  className="mt-1 h-4 w-4 accent-orange-500"
                />
                <span>
                  <span className="block font-semibold">Trim Text Spaces</span>
                  <span className="mt-1 block text-xs leading-5 text-gray-400">
                    Remove unnecessary leading and trailing spaces from text
                    values.
                  </span>
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <input
                  type="checkbox"
                  checked={removeDuplicates}
                  onChange={(event) =>
                    setRemoveDuplicates(event.target.checked)
                  }
                  className="mt-1 h-4 w-4 accent-orange-500"
                />
                <span>
                  <span className="block font-semibold">Remove Duplicates</span>
                  <span className="mt-1 block text-xs leading-5 text-gray-400">
                    Remove repeated rows from the dataset.
                  </span>
                </span>
              </label>
            </div>

            <div className="mt-5">
              <label className="mb-2 block text-sm font-semibold text-gray-200">
                Missing Value Strategy
              </label>
              <select
                value={missingHandling}
                onChange={(event) =>
                  setMissingHandling(
                    event.target.value as "keep" | "drop" | "median_mode"
                  )
                }
                className="w-full rounded-xl border border-white/10 bg-[#0b1220] px-4 py-3 text-sm text-white outline-none focus:border-orange-500"
              >
                <option value="keep">Keep missing values unchanged</option>
                <option value="drop">Drop rows containing missing values</option>
                <option value="median_mode">
                  Fill numeric with median and categorical with mode
                </option>
              </select>
              <p className="mt-2 text-xs text-gray-500">
                Choose a strategy based on your dataset and analysis
                requirements.
              </p>
            </div>

            <div className="mt-6">
              <div className="mb-3">
                <h3 className="font-semibold">Column Conversion</h3>
                <p className="mt-1 text-xs text-gray-400">
                  Select columns that you want the backend to convert to
                  numeric format.
                </p>
              </div>

              {selectedColumns.length ? (
                <div className="grid max-h-64 gap-2 overflow-y-auto rounded-xl border border-white/10 bg-black/10 p-3 sm:grid-cols-2 lg:grid-cols-3">
                  {selectedColumns.map((column) => (
                    <label
                      key={column.column}
                      className="flex cursor-pointer items-center gap-2 rounded-lg p-2 text-sm text-gray-300 hover:bg-white/5"
                    >
                      <input
                        type="checkbox"
                        checked={convertColumns.includes(column.column)}
                        onChange={() => toggleColumn(column.column)}
                        className="h-4 w-4 accent-orange-500"
                      />
                      <span className="truncate">{column.column}</span>
                    </label>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-500">
                  Inspect a dataset to view available columns.
                </p>
              )}

              <p className="mt-2 text-xs text-gray-500">
                {convertColumns.length} column(s) selected
              </p>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                onClick={generateCleaningPreview}
                disabled={loading || !inspection}
                className={buttonPrimary}
              >
                {loading ? "Generating..." : "Generate Cleaning Preview →"}
              </button>

              <button
                onClick={() => {
                  setTrimSpaces(true);
                  setRemoveDuplicates(true);
                  setMissingHandling("median_mode");
                  setConvertColumns([]);
                  setCleaningPreview(null);
                  setSuccess("Cleaning settings reset.");
                  setError("");
                }}
                className={buttonSecondary}
              >
                Reset Settings
              </button>
            </div>
          </section>

          {/* Cleaning Results */}
          {cleaningPreview && (
            <>
              <section>
                <div className="mb-4">
                  <h2 className="text-xl font-bold">
                    Cleaning Results & Comparison
                  </h2>
                  <p className="mt-1 text-sm text-gray-400">
                    Before-and-after results from the backend cleaning preview.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <MetricCard
                    label="Rows Before"
                    value={formatNumber(cleaningPreview.stats.rows_before)}
                    accent="blue"
                  />
                  <MetricCard
                    label="Rows After"
                    value={formatNumber(cleaningPreview.stats.rows_after)}
                    accent="green"
                  />
                  <MetricCard
                    label="Rows Removed"
                    value={formatNumber(cleaningPreview.stats.rows_removed)}
                    accent="red"
                  />
                  <MetricCard
                    label="Duplicates Removed"
                    value={formatNumber(
                      cleaningPreview.stats.duplicates_removed
                    )}
                  />
                </div>
              </section>

              <section className={`${panel} p-5 sm:p-6`}>
                <h2 className="text-lg font-semibold">Before vs After Quality</h2>

                <div className="mt-5 grid gap-6 md:grid-cols-2">
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                    <p className="mb-4 font-semibold text-gray-300">
                      Before Cleaning
                    </p>
                    <p className="mb-4 text-3xl font-bold text-gray-100">
                      {formatNumber(
                        cleaningPreview.before_quality.quality_score
                      )}
                      <span className="ml-1 text-sm text-gray-500">/ 100</span>
                    </p>
                    <QualityBar
                      label="Completeness"
                      value={cleaningPreview.before_quality.completeness_score}
                    />
                    <div className="mt-4">
                      <QualityBar
                        label="Uniqueness"
                        value={cleaningPreview.before_quality.uniqueness_score}
                      />
                    </div>
                    <p className="mt-4 text-xs text-gray-500">
                      Missing values:{" "}
                      {formatNumber(
                        cleaningPreview.before_quality.missing_values
                      )}
                    </p>
                  </div>

                  <div className="rounded-xl border border-orange-500/20 bg-orange-500/[0.04] p-4">
                    <p className="mb-4 font-semibold text-orange-300">
                      After Cleaning
                    </p>
                    <p className="mb-4 text-3xl font-bold text-orange-400">
                      {formatNumber(
                        cleaningPreview.after_quality.quality_score
                      )}
                      <span className="ml-1 text-sm text-gray-500">/ 100</span>
                    </p>
                    <QualityBar
                      label="Completeness"
                      value={cleaningPreview.after_quality.completeness_score}
                    />
                    <div className="mt-4">
                      <QualityBar
                        label="Uniqueness"
                        value={cleaningPreview.after_quality.uniqueness_score}
                      />
                    </div>
                    <p className="mt-4 text-xs text-gray-500">
                      Missing values:{" "}
                      {formatNumber(
                        cleaningPreview.after_quality.missing_values
                      )}
                    </p>
                  </div>
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <div className="rounded-xl bg-white/5 p-4">
                    <p className="text-xs text-gray-400">Missing Before</p>
                    <p className="mt-2 text-xl font-bold">
                      {formatNumber(cleaningPreview.stats.missing_before)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/5 p-4">
                    <p className="text-xs text-gray-400">Missing After</p>
                    <p className="mt-2 text-xl font-bold text-emerald-400">
                      {formatNumber(cleaningPreview.stats.missing_after)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/5 p-4">
                    <p className="text-xs text-gray-400">Rows Removed for Missing Data</p>
                    <p className="mt-2 text-xl font-bold">
                      {formatNumber(cleaningPreview.stats.rows_removed_missing)}
                    </p>
                  </div>
                </div>

                <div className="mt-5 rounded-xl border border-white/10 bg-black/10 p-4">
                  <p className="text-sm font-semibold">Operations Applied</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {cleaningPreview.stats.trim_spaces && (
                      <span className="rounded-lg bg-blue-500/10 px-3 py-2 text-xs text-blue-300">
                        Text spaces trimmed
                      </span>
                    )}
                    {cleaningPreview.stats.remove_duplicates && (
                      <span className="rounded-lg bg-blue-500/10 px-3 py-2 text-xs text-blue-300">
                        Duplicate removal enabled
                      </span>
                    )}
                    <span className="rounded-lg bg-orange-500/10 px-3 py-2 text-xs text-orange-300">
                      Missing strategy: {cleaningPreview.stats.missing_handling}
                    </span>
                    {cleaningPreview.stats.converted_columns?.map((column) => (
                      <span
                        key={column}
                        className="rounded-lg bg-purple-500/10 px-3 py-2 text-xs text-purple-300"
                      >
                        Converted: {column}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold">Export Cleaned Dataset</p>
                    <p className="mt-1 text-xs text-gray-400">
                      Download the cleaned dataset as a CSV file.
                    </p>
                  </div>
                  <button
                    onClick={exportCleanedDataset}
                    disabled={exporting}
                    className={buttonPrimary}
                  >
                    {exporting ? "Exporting..." : "↓ Download Cleaned CSV"}
                  </button>
                </div>
              </section>

              {/* Cleaned Preview Table */}
              <section className={`${panel} p-5 sm:p-6`}>
                <div className="mb-4">
                  <h2 className="text-lg font-semibold">
                    Cleaned Dataset Preview
                  </h2>
                  <p className="mt-1 text-sm text-gray-400">
                    Preview of the cleaned records returned by the backend.
                  </p>
                </div>

                <div className="overflow-x-auto rounded-xl border border-white/10">
                  {cleaningPreview.preview?.length ? (
                    <table className="w-full min-w-max text-left text-xs">
                      <thead className="bg-white/5 text-gray-300">
                        <tr>
                          {Object.keys(cleaningPreview.preview[0]).map(
                            (column) => (
                              <th
                                key={column}
                                className="whitespace-nowrap px-4 py-3 font-semibold"
                              >
                                {column}
                              </th>
                            )
                          )}
                        </tr>
                      </thead>
                      <tbody>
                        {cleaningPreview.preview.slice(0, 20).map((row, index) => (
                          <tr
                            key={index}
                            className="border-t border-white/5 text-gray-400 hover:bg-white/[0.03]"
                          >
                            {Object.keys(cleaningPreview.preview[0]).map(
                              (column) => (
                                <td
                                  key={column}
                                  className="whitespace-nowrap px-4 py-3"
                                >
                                  {row[column] === null ||
                                  row[column] === undefined
                                    ? "—"
                                    : String(row[column])}
                                </td>
                              )
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <p className="p-5 text-sm text-gray-500">
                      No preview records returned.
                    </p>
                  )}
                </div>

                <p className="mt-3 text-xs text-gray-500">
                  Showing up to 20 records from the backend preview.
                </p>
              </section>
            </>
          )}

          {/* Column Profiling */}
          <section className={`${panel} p-5 sm:p-6`}>
            <div className="mb-5">
              <h2 className="text-lg font-semibold">Column-Level Data Profiling</h2>
              <p className="mt-1 text-sm text-gray-400">
                Missing values, unique values, data types and numerical
                statistics for each column.
              </p>
            </div>

            <div className="overflow-x-auto rounded-xl border border-white/10">
              <table className="w-full min-w-[850px] text-left text-xs">
                <thead className="bg-white/5 text-gray-300">
                  <tr>
                    {[
                      "Column",
                      "Data Type",
                      "Missing",
                      "Missing %",
                      "Unique",
                      "Unique %",
                      "Mean",
                      "Median",
                      "Outliers",
                    ].map((heading) => (
                      <th key={heading} className="px-4 py-3 font-semibold">
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {inspection.columns.map((column) => (
                    <tr
                      key={column.column}
                      className="border-t border-white/5 text-gray-400 hover:bg-white/[0.03]"
                    >
                      <td className="px-4 py-3 font-semibold text-gray-200">
                        {column.column}
                      </td>
                      <td className="px-4 py-3">{column.dtype}</td>
                      <td className="px-4 py-3">
                        {formatNumber(column.missing)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={
                            column.missing_percent > 0
                              ? "text-yellow-400"
                              : "text-emerald-400"
                          }
                        >
                          {formatNumber(column.missing_percent)}%
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {formatNumber(column.unique)}
                      </td>
                      <td className="px-4 py-3">
                        {formatNumber(column.unique_percent)}%
                      </td>
                      <td className="px-4 py-3">{formatNumber(column.mean)}</td>
                      <td className="px-4 py-3">
                        {formatNumber(column.median)}
                      </td>
                      <td className="px-4 py-3">
                        {formatNumber(column.outliers)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Outlier Analysis */}
          <section className={`${panel} p-5 sm:p-6`}>
            <div className="mb-5">
              <h2 className="text-lg font-semibold">Outlier Analysis</h2>
              <p className="mt-1 text-sm text-gray-400">
                Numerical column outlier information calculated by the backend.
              </p>
            </div>

            {inspection.outliers?.length ? (
              <div className="overflow-x-auto rounded-xl border border-white/10">
                <table className="w-full min-w-[550px] text-left text-sm">
                  <thead className="bg-white/5 text-gray-300">
                    <tr>
                      <th className="px-4 py-3">Column</th>
                      <th className="px-4 py-3">Outlier Count</th>
                      <th className="px-4 py-3">Lower Bound</th>
                      <th className="px-4 py-3">Upper Bound</th>
                    </tr>
                  </thead>
                  <tbody>
                    {inspection.outliers.map((item) => (
                      <tr
                        key={item.column}
                        className="border-t border-white/5 text-gray-400"
                      >
                        <td className="px-4 py-3 font-medium text-gray-200">
                          {item.column}
                        </td>
                        <td className="px-4 py-3 text-orange-400">
                          {formatNumber(item.count)}
                        </td>
                        <td className="px-4 py-3">
                          {formatNumber(item.lower_bound)}
                        </td>
                        <td className="px-4 py-3">
                          {formatNumber(item.upper_bound)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="rounded-xl bg-white/[0.03] p-4 text-sm text-gray-400">
                No outlier information was returned for this dataset.
              </p>
            )}
          </section>

          {/* Raw Dataset Preview */}
          <section className={`${panel} p-5 sm:p-6`}>
            <div className="mb-5">
              <h2 className="text-lg font-semibold">Original Dataset Preview</h2>
              <p className="mt-1 text-sm text-gray-400">
                First records from the selected dataset before cleaning.
              </p>
            </div>

            <div className="overflow-x-auto rounded-xl border border-white/10">
              {inspection.preview?.length ? (
                <table className="w-full min-w-max text-left text-xs">
                  <thead className="bg-white/5 text-gray-300">
                    <tr>
                      {Object.keys(inspection.preview[0]).map((column) => (
                        <th
                          key={column}
                          className="whitespace-nowrap px-4 py-3 font-semibold"
                        >
                          {column}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {inspection.preview.slice(0, 10).map((row, index) => (
                      <tr
                        key={index}
                        className="border-t border-white/5 text-gray-400 hover:bg-white/[0.03]"
                      >
                        {Object.keys(inspection.preview[0]).map((column) => (
                          <td
                            key={column}
                            className="whitespace-nowrap px-4 py-3"
                          >
                            {row[column] === null || row[column] === undefined
                              ? "—"
                              : String(row[column])}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="p-5 text-sm text-gray-500">
                  No dataset preview available.
                </p>
              )}
            </div>

            <p className="mt-3 text-xs text-gray-500">
              Showing up to 10 records from the inspection response.
            </p>
          </section>
        </>
      )}

      {/* Empty / Loading State */}
      {!inspection && (
        <section className={`${panel} flex min-h-64 flex-col items-center justify-center p-8 text-center`}>
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-orange-500/20 bg-orange-500/10 text-3xl text-orange-400">
            ▤
          </div>

          <h2 className="text-xl font-bold">
            {loading ? "Inspecting Your Dataset..." : "Ready to Analyze Data"}
          </h2>

          <p className="mt-2 max-w-md text-sm leading-6 text-gray-400">
            {loading
              ? "The cleaning engine is communicating with your backend and calculating dataset quality."
              : "Select the original dataset or upload a CSV file to begin your data quality inspection."}
          </p>

          {source === "original" && !loading && (
            <button onClick={inspectDataset} className={`mt-5 ${buttonPrimary}`}>
              Start Dataset Inspection
            </button>
          )}
        </section>
      )}

      {/* Footer */}
      <div className="border-t border-white/10 pt-5 text-center">
        <p className="text-xs text-gray-500">
          ChurnAI Data Cleaning Studio · Powered by your FastAPI cleaning
          engine
        </p>
        <p className="mt-1 text-xs text-gray-600">
          Quality scores are heuristic indicators. Review cleaning results
          before using the exported dataset for model training.
        </p>
      </div>
    </div>
  );
}
