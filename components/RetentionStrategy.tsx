"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Users,
  Download,
  Eye,
  X,
  ChevronLeft,
  ChevronRight,
  Target,
  UserCheck,
} from "lucide-react";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://churn-ai-prediction-system-76l3.vercel.app";

type Customer = {
  customerID: string;
  tenure: number;
  Contract: string;
  InternetService: string;
  MonthlyCharges: number;
  "Predicted Churn Probability (%)": number;
  "Predicted Risk": "High" | "Medium" | "Low";
  "Customer Segment": string;
  "Recommended Action": string;
};

type RetentionData = {
  success: boolean;
  summary: {
    total_customers: number;
    high_priority: number;
    medium_priority: number;
    low_risk: number;
    total_at_risk: number;
  };
  risk_distribution: {
    High: number;
    Medium: number;
    Low: number;
  };
  insights: {
    high_risk: {
      customers: number;
      average_tenure: number;
      average_monthly_charges: number;
      top_contract: string;
      top_contract_share: number;
      top_internet_service: string;
    };
    medium_risk: {
      customers: number;
      average_tenure: number;
      average_monthly_charges: number;
      top_contract: string;
      top_contract_share: number;
      top_internet_service: string;
    };
  };
  segment_distribution: {
    segment: string;
    customers: number;
  }[];
  customers: Customer[];
  pagination: {
    page: number;
    page_size: number;
    total: number;
    total_pages: number;
  };
  message: string;
};

const panel =
  "rounded-2xl border border-white/[0.08] bg-[#12161c] p-5 shadow-[0_12px_35px_rgba(0,0,0,0.12)]";

const ORANGE = "#ff762e";

const formatNumber = (value: number) =>
  new Intl.NumberFormat("en-IN").format(value || 0);

export default function RetentionStrategy() {
  const [data, setData] = useState<RetentionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");
  const [risk, setRisk] = useState("All");
  const [contract, setContract] = useState("All");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);

  const fetchRetentionData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        risk,
        contract,
        search,
        page: String(page),
        page_size: "10",
      });

      const response = await fetch(
        API_BASE_URL + "/retention?" + params.toString()
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.detail || "Unable to load retention intelligence."
        );
      }

      setData(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not connect to the backend server."
      );
    } finally {
      setLoading(false);
    }
  }, [risk, contract, search, page]);

  useEffect(() => {
    fetchRetentionData();
  }, [fetchRetentionData]);

  const downloadCSV = async () => {
    if (!data || data.pagination.total === 0 || exporting) return;

    setExporting(true);

    try {
      const fetchExportPage = async (pageNumber: number) => {
        const params = new URLSearchParams({
          risk,
          contract,
          search,
          page: String(pageNumber),
          page_size: "100",
        });

        const response = await fetch(
          API_BASE_URL + "/retention?" + params.toString()
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.detail || "Unable to fetch customers for export."
          );
        }

        return result as RetentionData;
      };

      const firstPage = await fetchExportPage(1);
      const allCustomers = [...firstPage.customers];

      for (
        let pageNumber = 2;
        pageNumber <= firstPage.pagination.total_pages;
        pageNumber++
      ) {
        const nextPage = await fetchExportPage(pageNumber);
        allCustomers.push(...nextPage.customers);
      }

      if (allCustomers.length === 0) {
        alert("No customers found for the selected filters.");
        return;
      }

      const columns = [
        "customerID",
        "tenure",
        "Contract",
        "InternetService",
        "MonthlyCharges",
        "Predicted Churn Probability (%)",
        "Predicted Risk",
        "Customer Segment",
        "Recommended Action",
      ];

      const escapeCSV = (value: unknown) =>
        '"' + String(value ?? "").replace(/"/g, '""') + '"';

      const rows = [
        columns.map(escapeCSV).join(","),
        ...allCustomers.map((customer) =>
          columns
            .map((column) =>
              escapeCSV(customer[column as keyof Customer])
            )
            .join(",")
        ),
      ];

      const csvContent = "\uFEFF" + rows.join("\n");

      const blob = new Blob([csvContent], {
        type: "text/csv;charset=utf-8;",
      });

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `churnai-retention-customers-${new Date()
        .toISOString()
        .slice(0, 10)}.csv`;

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setTimeout(() => URL.revokeObjectURL(url), 1000);

      alert(
        `Successfully exported ${allCustomers.length.toLocaleString("en-IN")} customers!`
      );
    } catch (err) {
      alert(
        err instanceof Error
          ? err.message
          : "Something went wrong while exporting customers."
      );
    } finally {
      setExporting(false);
    }
  };

  const riskBadge = (value: string) => {
    const styles: Record<string, string> = {
      High: "border-red-500/20 bg-red-500/10 text-red-400",
      Medium: "border-amber-500/20 bg-amber-500/10 text-amber-400",
      Low: "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
    };

    return (
      <span
        className={
          "inline-flex rounded-full border px-3 py-1 text-[11px] font-bold " +
          (styles[value] || "border-white/10 bg-white/5 text-gray-400")
        }
      >
        {value}
      </span>
    );
  };

  return (
    <div className="space-y-6 text-white">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-bold tracking-[2px] text-[#ff762e]">
            <ShieldCheck size={15} />
            CUSTOMER INTELLIGENCE
          </div>
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Retention Strategy
          </h2>
          <p className="mt-2 text-sm text-gray-400">
            Identify at-risk customers and prioritize retention actions
            using your trained machine learning model.
          </p>
        </div>

        <button
          onClick={fetchRetentionData}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-[#171d25] px-4 py-3 text-sm font-semibold text-gray-200 transition hover:border-[#ff762e]/40 hover:text-[#ff762e] disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh Data
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold">Unable to load retention data</p>
            <p className="mt-1 text-red-300/80">{error}</p>
            <button
              onClick={fetchRetentionData}
              className="mt-3 font-semibold underline"
            >
              Try again
            </button>
          </div>
        </div>
      )}

      {loading && !data ? (
        <div className={panel + " flex min-h-64 items-center justify-center"}>
          <div className="text-center">
            <RefreshCw className="mx-auto animate-spin text-[#ff762e]" size={28} />
            <p className="mt-4 text-sm text-gray-400">
              Analyzing customers with the trained ML model...
            </p>
          </div>
        </div>
      ) : data ? (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className={panel}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold tracking-wide text-gray-400">
                  TOTAL CUSTOMERS
                </span>
                <Users className="text-[#ff762e]" size={20} />
              </div>
              <p className="mt-4 text-3xl font-bold">
                {formatNumber(data.summary.total_customers)}
              </p>
              <p className="mt-2 text-xs text-gray-500">
                Scored by trained ML model
              </p>
            </div>

            <div className={panel}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold tracking-wide text-gray-400">
                  HIGH PRIORITY
                </span>
                <ShieldAlert className="text-red-400" size={20} />
              </div>
              <p className="mt-4 text-3xl font-bold text-red-400">
                {formatNumber(data.summary.high_priority)}
              </p>
              <p className="mt-2 text-xs text-gray-500">
                Immediate attention required
              </p>
            </div>

            <div className={panel}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold tracking-wide text-gray-400">
                  MEDIUM PRIORITY
                </span>
                <Target className="text-amber-400" size={20} />
              </div>
              <p className="mt-4 text-3xl font-bold text-amber-400">
                {formatNumber(data.summary.medium_priority)}
              </p>
              <p className="mt-2 text-xs text-gray-500">
                Proactive engagement recommended
              </p>
            </div>

            <div className={panel}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold tracking-wide text-gray-400">
                  TOTAL AT-RISK
                </span>
                <UserCheck className="text-[#ff762e]" size={20} />
              </div>
              <p className="mt-4 text-3xl font-bold text-[#ff762e]">
                {formatNumber(data.summary.total_at_risk)}
              </p>
              <p className="mt-2 text-xs text-gray-500">
                High + medium risk customers
              </p>
            </div>
          </div>

          <div className={panel}>
            <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <div>
                <h3 className="font-bold">Customer Risk Distribution</h3>
                <p className="mt-1 text-xs text-gray-500">
                  Model-generated risk classification across all customers
                </p>
              </div>
              <span className="text-xs text-gray-500">
                {formatNumber(data.summary.total_customers)} records
              </span>
            </div>

            <div className="space-y-5">
              {[
                {
                  name: "High Risk",
                  count: data.risk_distribution.High,
                  color: "#ed665d",
                },
                {
                  name: "Medium Risk",
                  count: data.risk_distribution.Medium,
                  color: "#e8ad4c",
                },
                {
                  name: "Low Risk",
                  count: data.risk_distribution.Low,
                  color: "#36b889",
                },
              ].map((item) => {
                const percent =
                  data.summary.total_customers > 0
                    ? (item.count / data.summary.total_customers) * 100
                    : 0;

                return (
                  <div key={item.name}>
                    <div className="mb-2 flex items-center justify-between text-sm">
                      <span className="text-gray-300">{item.name}</span>
                      <span className="font-semibold tabular-nums">
                        {formatNumber(item.count)}{" "}
                        <span className="text-xs text-gray-500">
                          ({percent.toFixed(1)}%)
                        </span>
                      </span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-white/[0.06]">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: percent + "%",
                          backgroundColor: item.color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {data?.insights && (
            <div className="mb-6">
              <div className="mb-4">
                <h3 className="text-lg font-bold">Smart Retention Insights</h3>
                <p className="mt-1 text-sm text-gray-400">
                  Patterns identified from actual model-scored customer data
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {([
                  { title: "High Risk Customers", info: data.insights.high_risk, color: "text-orange-400" },
                  { title: "Medium Risk Customers", info: data.insights.medium_risk, color: "text-yellow-400" }
                ]).map((item) => (
                  <div key={item.title} className="rounded-2xl border border-white/[0.08] bg-[#12161c] p-5">
                    <h4 className={`mb-4 font-bold ${item.color}`}>{item.title}</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs text-gray-400">Customers</p>
                        <p className="mt-1 text-xl font-bold">{formatNumber(item.info.customers)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-400">Average Tenure</p>
                        <p className="mt-1 text-xl font-bold">{item.info.average_tenure} months</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-400">Average Monthly Charges</p>
                        <p className="mt-1 text-xl font-bold">${item.info.average_monthly_charges.toFixed(2)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-400">Top Contract</p>
                        <p className="mt-1 text-sm font-semibold">{item.info.top_contract}</p>
                        <p className="text-xs text-gray-400">{item.info.top_contract_share}% of group</p>
                      </div>
                    </div>
                    <div className="mt-4 border-t border-white/[0.08] pt-3">
                      <p className="text-xs text-gray-400">Top Internet Service</p>
                      <p className="mt-1 text-sm font-semibold">{item.info.top_internet_service}</p>
                    </div>
                  </div>
                ))}
              </div>

              <p className="mt-3 text-xs text-gray-500">
                Note: These are observed customer patterns, not proof that a contract or service causes churn.
              </p>
            </div>
          )}
          <div className={panel}>
            <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h3 className="font-bold">Retention Action Plan</h3>
                <p className="mt-1 text-xs text-gray-500">
                  Recommended actions based on customer segments
                </p>
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {data.segment_distribution.map((item) => (
                <div
                  key={item.segment}
                  className="rounded-xl border border-white/[0.07] bg-[#171d25] p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-semibold leading-5 text-gray-200">
                      {item.segment}
                    </p>
                    <span className="shrink-0 rounded-lg bg-[#ff762e]/10 px-2.5 py-1 text-xs font-bold text-[#ff762e]">
                      {formatNumber(item.customers)}
                    </span>
                  </div>
                  <p className="mt-2 text-[11px] text-gray-500">
                    Customers in this segment
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className={panel}>
            <div className="mb-5 flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
              <div>
                <h3 className="font-bold">At-Risk Customer Explorer</h3>
                <p className="mt-1 text-xs text-gray-500">
                  Search, filter and review individual customer recommendations
                </p>
              </div>

              <button
                onClick={downloadCSV}
                disabled={data.customers.length === 0 || exporting}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#ff762e]/30 bg-[#ff762e]/10 px-4 py-2.5 text-xs font-bold text-[#ff762e] transition hover:bg-[#ff762e]/20 disabled:opacity-40"
              >
                <Download size={15} />
                {exporting ? "Exporting All..." : "Export All Filtered"}
              </button>
            </div>

            <div className="mb-5 grid gap-3 md:grid-cols-3">
              <div className="relative">
                <Search
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
                />
                <input
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Search customer ID..."
                  className="w-full rounded-xl border border-white/10 bg-[#0d1117] py-3 pl-10 pr-3 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-[#ff762e]/50"
                />
              </div>

              <select
                value={risk}
                onChange={(event) => {
                  setRisk(event.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-white/10 bg-[#0d1117] px-3 py-3 text-sm text-gray-200 outline-none focus:border-[#ff762e]/50"
              >
                <option value="All">All Risk Levels</option>
                <option value="High">High Risk</option>
                <option value="Medium">Medium Risk</option>
                <option value="Low">Low Risk</option>
              </select>

              <select
                value={contract}
                onChange={(event) => {
                  setContract(event.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-white/10 bg-[#0d1117] px-3 py-3 text-sm text-gray-200 outline-none focus:border-[#ff762e]/50"
              >
                <option value="All">All Contract Types</option>
                <option value="Month-to-month">Month-to-month</option>
                <option value="One year">One year</option>
                <option value="Two year">Two year</option>
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-gray-500">
                    <th className="px-3 py-3 font-semibold">Customer</th>
                    <th className="px-3 py-3 font-semibold">Tenure</th>
                    <th className="px-3 py-3 font-semibold">Contract</th>
                    <th className="px-3 py-3 font-semibold">Monthly</th>
                    <th className="px-3 py-3 font-semibold">Churn Probability</th>
                    <th className="px-3 py-3 font-semibold">Risk</th>
                    <th className="px-3 py-3 font-semibold">Recommended Action</th>
                  </tr>
                </thead>
                <tbody>
                  {data.customers.map((customer) => (
                    <tr
                      key={customer.customerID}
                      className="border-b border-white/[0.05] transition hover:bg-white/[0.025]"
                    >
                      <td className="px-3 py-4">
                        <button
                          onClick={() => setSelectedCustomer(customer)}
                          className="inline-flex items-center gap-2 font-semibold text-[#ff762e] transition hover:text-orange-300"
                        >
                          {customer.customerID}
                          <Eye size={14} />
                        </button>
                      </td>
                      <td className="px-3 py-4 text-gray-400">
                        {customer.tenure} months
                      </td>
                      <td className="px-3 py-4 text-gray-400">
                        {customer.Contract}
                      </td>
                      <td className="px-3 py-4 text-gray-300">
                        ${Number(customer.MonthlyCharges).toFixed(2)}
                      </td>
                      <td className="px-3 py-4">
                        <div className="min-w-28">
                          <div className="mb-1 font-semibold tabular-nums text-gray-200">
                            {Number(
                              customer["Predicted Churn Probability (%)"]
                            ).toFixed(2)}
                            %
                          </div>
                          <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width:
                                  Math.min(
                                    100,
                                    Number(
                                      customer[
                                        "Predicted Churn Probability (%)"
                                      ]
                                    )
                                  ) + "%",
                                backgroundColor:
                                  customer["Predicted Risk"] === "High"
                                    ? "#ed665d"
                                    : customer["Predicted Risk"] === "Medium"
                                      ? "#e8ad4c"
                                      : "#36b889",
                              }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-4">
                        {riskBadge(customer["Predicted Risk"])}
                      </td>
                      <td className="max-w-xs px-3 py-4 text-xs leading-5 text-gray-400">
                        {customer["Recommended Action"]}
                      </td>
                    </tr>
                  ))}

                  {data.customers.length === 0 && (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-3 py-12 text-center text-sm text-gray-500"
                      >
                        No customers match the selected filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="mt-5 flex flex-col justify-between gap-3 border-t border-white/[0.07] pt-4 sm:flex-row sm:items-center">
              <p className="text-xs text-gray-500">
                Showing {data.customers.length} of{" "}
                {formatNumber(data.pagination.total)} matching customers
              </p>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  disabled={page <= 1 || loading}
                  className="rounded-lg border border-white/10 p-2 text-gray-300 transition hover:border-[#ff762e]/40 disabled:opacity-30"
                  aria-label="Previous page"
                >
                  <ChevronLeft size={17} />
                </button>

                <span className="min-w-24 text-center text-xs text-gray-400">
                  Page {data.pagination.page} of{" "}
                  {Math.max(1, data.pagination.total_pages)}
                </span>

                <button
                  onClick={() =>
                    setPage((current) =>
                      Math.min(data.pagination.total_pages, current + 1)
                    )
                  }
                  disabled={
                    page >= data.pagination.total_pages || loading
                  }
                  className="rounded-lg border border-white/10 p-2 text-gray-300 transition hover:border-[#ff762e]/40 disabled:opacity-30"
                  aria-label="Next page"
                >
                  <ChevronRight size={17} />
                </button>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[#ff762e]/15 bg-[#ff762e]/[0.05] p-4">
            <p className="text-xs leading-6 text-gray-400">
              <span className="font-bold text-[#ff762e]">
                Model interpretation:
              </span>{" "}
              Risk scores are generated by the saved trained model using the
              existing customer dataset. They represent model-generated
              probabilities on these records, not an independently validated
              forecast of future customer behaviour. Low risk is below 30%,
              medium risk is 30% to below 70%, and high risk is 70% or above.
            </p>
          </div>
        </>
      ) : null}
      {selectedCustomer && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-white/10 bg-[#12161c] p-6 shadow-2xl">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold tracking-[2px] text-[#ff762e]">CUSTOMER PROFILE</p>
                <h3 className="mt-2 text-xl font-bold text-white">{selectedCustomer.customerID}</h3>
              </div>
              <button onClick={() => setSelectedCustomer(null)} className="rounded-lg border border-white/10 p-2 text-gray-400 hover:text-white" aria-label="Close customer details">
                <X size={19} />
              </button>
            </div>

            <div className="mb-5 rounded-xl border border-white/[0.08] bg-[#171d25] p-4">
              <p className="text-xs text-gray-500">PREDICTED CHURN PROBABILITY</p>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-3xl font-bold text-[#ff762e]">
                  {Number(selectedCustomer["Predicted Churn Probability (%)"]).toFixed(2)}%
                </span>
                {riskBadge(selectedCustomer["Predicted Risk"])}
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-[#ff762e]" style={{ width: Math.min(100, Number(selectedCustomer["Predicted Churn Probability (%)"])) + "%" }} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {[
                ["Tenure", `${selectedCustomer.tenure} months`],
                ["Contract", selectedCustomer.Contract],
                ["Monthly Charges", `$${Number(selectedCustomer.MonthlyCharges).toFixed(2)}`],
                ["Internet Service", selectedCustomer.InternetService],
                ["Customer Segment", selectedCustomer["Customer Segment"]],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl border border-white/[0.07] bg-[#171d25] p-3">
                  <p className="text-[11px] text-gray-500">{label}</p>
                  <p className="mt-2 text-sm font-semibold text-gray-200">{value}</p>
                </div>
              ))}
            </div>

            <div className="mt-5 rounded-xl border border-[#ff762e]/20 bg-[#ff762e]/[0.06] p-4">
              <p className="text-xs font-bold tracking-wide text-[#ff762e]">RECOMMENDED RETENTION ACTION</p>
              <p className="mt-2 text-sm leading-6 text-gray-300">{selectedCustomer["Recommended Action"]}</p>
            </div>

            <button onClick={() => setSelectedCustomer(null)} className="mt-6 w-full rounded-xl bg-[#ff762e] px-4 py-3 text-sm font-bold text-white transition hover:bg-orange-500">
              Close Customer Profile
            </button>
          </div>
        </div>
      )}
    </div>
  );
}


