
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Download,
  Filter,
  RefreshCw,
  Search,
  Users,
  UserMinus,
  UserCheck,
  TrendingUp,
  X,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://churn-ai-prediction-system-76l3.vercel.app";

const ORANGE = "#ff762e";
const GREEN = "#36b889";
const RED = "#ed665d";
const MUTED = "#87909d";

type GroupRow = {
  total: number;
  churned: number;
  retained: number;
  churn_rate: number;
  [key: string]: string | number;
};

type Customer = {
  customerID?: string;
  gender?: string;
  SeniorCitizen?: number;
  Partner?: string;
  Dependents?: string;
  tenure?: number;
  Contract?: string;
  InternetService?: string;
  PaymentMethod?: string;
  MonthlyCharges?: number;
  TotalCharges?: number | string;
  Churn?: string;
  [key: string]: string | number | boolean | null | undefined;
};

type AnalyticsData = {
  success: boolean;
  summary: {
    total_customers: number;
    churned_customers: number;
    retained_customers: number;
    churn_rate: number;
    average_tenure: number;
    average_monthly_charges: number;
  };
  churn_distribution: { name: string; value: number }[];
  by_contract: GroupRow[];
  by_internet_service: GroupRow[];
  by_payment_method: GroupRow[];
  by_tenure: GroupRow[];
  customers: Customer[];
  pagination: {
    page: number;
    page_size: number;
    total: number;
    total_pages: number;
  };
};

const panel =
  "rounded-2xl border border-white/[0.08] bg-[#12161c] p-5 shadow-[0_12px_35px_rgba(0,0,0,0.12)]";

const tooltipStyle = {
  backgroundColor: "#171d25",
  border: "1px solid rgba(255,255,255,0.12)",
  borderRadius: 12,
  color: "#fff",
};

function formatNumber(value: number) {
  return value.toLocaleString("en-US");
}

function formatCurrency(value: number) {
  return `$${value.toFixed(2)}`;
}

function MetricCard({
  label,
  value,
  description,
  icon,
  accent,
}: {
  label: string;
  value: string;
  description: string;
  icon: React.ReactNode;
  accent: string;
}) {
  return (
    <div className={`${panel} group transition-all duration-300 hover:-translate-y-1 hover:border-white/15`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold tracking-[1.5px] text-gray-500">
            {label}
          </p>
          <p className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            {value}
          </p>
          <p className="mt-2 text-xs text-gray-500">{description}</p>
        </div>
        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
          style={{ backgroundColor: `${accent}18`, color: accent }}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}

function ChartPanel({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <section className={panel}>
      <div className="mb-5">
        <h3 className="text-sm font-bold text-white">{title}</h3>
        <p className="mt-1 text-xs text-gray-500">{subtitle}</p>
      </div>
      {children}
    </section>
  );
}

export default function CustomerAnalytics() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [churn, setChurn] = useState("All");
  const [contract, setContract] = useState("All");
  const [internetService, setInternetService] = useState("All");
  const [paymentMethod, setPaymentMethod] = useState("All");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const loadAnalytics = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        search,
        churn,
        contract,
        internet_service: internetService,
        payment_method: paymentMethod,
        page: String(page),
        page_size: String(pageSize),
      });

      const response = await fetch(
        `${API_BASE_URL}/analytics?${params.toString()}`,
        { cache: "no-store", signal }
      );

      if (!response.ok) {
        throw new Error(`Analytics API returned error ${response.status}`);
      }

      const result: AnalyticsData = await response.json();

      if (
        result.success !== true ||
        !result.summary ||
        !Array.isArray(result.customers) ||
        !result.pagination
      ) {
        throw new Error("The analytics API returned an unexpected response.");
      }

      setData(result);
    } catch (err) {
      if (signal?.aborted) return;

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load customer analytics."
      );
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [search, churn, contract, internetService, paymentMethod, page, pageSize]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void loadAnalytics(controller.signal);
    }, 250);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [loadAnalytics]);

  const resetFilters = () => {
    setSearch("");
    setChurn("All");
    setContract("All");
    setInternetService("All");
    setPaymentMethod("All");
    setPage(1);
  };

  const hasFilters =
    search !== "" ||
    churn !== "All" ||
    contract !== "All" ||
    internetService !== "All" ||
    paymentMethod !== "All";

  const tenureData = useMemo(() => {
    if (!data) return [];

    return [...data.by_tenure].sort(
      (a, b) => Number(a.tenure) - Number(b.tenure)
    );
  }, [data]);

  const exportCurrentPage = () => {
    if (!data?.customers.length) return;

    const columns = [
      "customerID",
      "tenure",
      "Contract",
      "InternetService",
      "PaymentMethod",
      "MonthlyCharges",
      "TotalCharges",
      "Churn",
    ];

    const escapeCSV = (value: unknown) =>
      `"${String(value ?? "").replace(/"/g, '""')}"`;

    const rows = [
      columns.map(escapeCSV).join(","),
      ...data.customers.map((customer) =>
        columns.map((column) => escapeCSV(customer[column])).join(",")
      ),
    ];

    const blob = new Blob([rows.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `churnai-customers-page-${page}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const summary = data?.summary;
  const pagination = data?.pagination;

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="mb-2 flex items-center gap-2 text-[10px] font-bold tracking-[2px] text-[#ff762e]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#ff762e]" />
            CUSTOMER INTELLIGENCE
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Customer Analytics
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500">
            Explore customer behaviour, historical churn patterns and
            subscription insights using your actual dataset.
          </p>
        </div>

        <button
          onClick={() => void loadAnalytics()}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-gray-300 transition hover:border-[#ff762e]/40 hover:text-white disabled:opacity-50"
        >
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
          Refresh Data
        </button>
      </div>

      {/* Error state */}
      {error && (
        <div className="flex flex-col gap-3 rounded-2xl border border-red-500/20 bg-red-500/[0.06] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 shrink-0 text-red-400" size={20} />
            <div>
              <p className="text-sm font-semibold text-red-300">
                Analytics connection failed
              </p>
              <p className="mt-1 text-xs leading-5 text-gray-400">{error}</p>
              <p className="mt-2 text-xs text-gray-500">
                Check that your FastAPI backend is running on port 8000.
              </p>
            </div>
          </div>
          <button
            onClick={() => void loadAnalytics()}
            className="rounded-lg bg-red-500/10 px-4 py-2 text-xs font-semibold text-red-300 hover:bg-red-500/20"
          >
            Try again
          </button>
        </div>
      )}

      {/* Loading state */}
      {loading && !data && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="h-32 animate-pulse rounded-2xl border border-white/[0.06] bg-[#12161c]"
            />
          ))}
        </div>
      )}

      {summary && (
        <>
          {/* KPI cards */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              label="TOTAL CUSTOMERS"
              value={formatNumber(summary.total_customers)}
              description="Records in the customer dataset"
              icon={<Users size={21} />}
              accent={ORANGE}
            />
            <MetricCard
              label="CHURNED CUSTOMERS"
              value={formatNumber(summary.churned_customers)}
              description="Customers who historically left"
              icon={<UserMinus size={21} />}
              accent={RED}
            />
            <MetricCard
              label="RETAINED CUSTOMERS"
              value={formatNumber(summary.retained_customers)}
              description="Customers who stayed"
              icon={<UserCheck size={21} />}
              accent={GREEN}
            />
            <MetricCard
              label="HISTORICAL CHURN RATE"
              value={`${summary.churn_rate.toFixed(2)}%`}
              description="Share of customers who churned"
              icon={<TrendingUp size={21} />}
              accent={ORANGE}
            />
          </div>

          {/* Additional dataset metrics */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex items-center justify-between rounded-2xl border border-white/[0.07] bg-[#12161c] p-4">
              <div>
                <p className="text-[10px] font-bold tracking-[1.3px] text-gray-500">
                  AVERAGE CUSTOMER TENURE
                </p>
                <p className="mt-2 text-xl font-bold text-white">
                  {summary.average_tenure.toFixed(1)}{" "}
                  <span className="text-xs font-medium text-gray-500">months</span>
                </p>
              </div>
              <div className="rounded-xl bg-orange-500/10 p-3 text-[#ff762e]">
                <TrendingUp size={20} />
              </div>
            </div>
            <div className="flex items-center justify-between rounded-2xl border border-white/[0.07] bg-[#12161c] p-4">
              <div>
                <p className="text-[10px] font-bold tracking-[1.3px] text-gray-500">
                  AVERAGE MONTHLY CHARGES
                </p>
                <p className="mt-2 text-xl font-bold text-white">
                  {formatCurrency(summary.average_monthly_charges)}
                </p>
              </div>
              <div className="rounded-xl bg-orange-500/10 p-3 text-[#ff762e]">
                <TrendingUp size={20} />
              </div>
            </div>
          </div>

          {/* Charts */}
          <div className="grid gap-5 xl:grid-cols-2">
            <ChartPanel
              title="Customer Churn Distribution"
              subtitle="Historical retained vs churned customer records"
            >
              <div className="relative h-[270px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data?.churn_distribution ?? []}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={72}
                      outerRadius={105}
                      paddingAngle={4}
                      stroke="none"
                    >
                      {(data?.churn_distribution ?? []).map((entry) => (
                        <Cell
                          key={entry.name}
                          fill={entry.name === "Retained" ? GREEN : RED}
                        />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend
                      verticalAlign="bottom"
                      iconType="circle"
                      formatter={(value) => (
                        <span className="text-xs text-gray-400">{value}</span>
                      )}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pb-5">
                  <span className="text-2xl font-bold text-white">
                    {summary.churn_rate.toFixed(1)}%
                  </span>
                  <span className="text-[10px] tracking-wider text-gray-500">
                    CHURN RATE
                  </span>
                </div>
              </div>
            </ChartPanel>

            <ChartPanel
              title="Churn by Contract"
              subtitle="Compare churned and retained customers by contract type"
            >
              <div className="h-[270px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data?.by_contract ?? []} barGap={5}>
                    <CartesianGrid
                      stroke="rgba(255,255,255,0.06)"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="Contract"
                      tick={{ fill: MUTED, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: MUTED, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend
                      iconType="circle"
                      formatter={(value) => (
                        <span className="text-xs text-gray-400">{value}</span>
                      )}
                    />
                    <Bar dataKey="retained" name="Retained" fill={GREEN} radius={[5, 5, 0, 0]} />
                    <Bar dataKey="churned" name="Churned" fill={ORANGE} radius={[5, 5, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartPanel>

            <ChartPanel
              title="Churn by Internet Service"
              subtitle="Historical customer outcomes by internet subscription"
            >
              <div className="h-[270px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data?.by_internet_service ?? []}>
                    <CartesianGrid
                      stroke="rgba(255,255,255,0.06)"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="InternetService"
                      tick={{ fill: MUTED, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: MUTED, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend
                      iconType="circle"
                      formatter={(value) => (
                        <span className="text-xs text-gray-400">{value}</span>
                      )}
                    />
                    <Bar dataKey="retained" name="Retained" fill={GREEN} radius={[5, 5, 0, 0]} />
                    <Bar dataKey="churned" name="Churned" fill={ORANGE} radius={[5, 5, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartPanel>

            <ChartPanel
              title="Churn by Payment Method"
              subtitle="Compare customer outcomes across payment preferences"
            >
              <div className="h-[270px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data?.by_payment_method ?? []}
                    layout="vertical"
                    margin={{ left: 15, right: 10 }}
                  >
                    <CartesianGrid
                      stroke="rgba(255,255,255,0.06)"
                      horizontal={false}
                    />
                    <XAxis
                      type="number"
                      tick={{ fill: MUTED, fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="PaymentMethod"
                      width={125}
                      tick={{ fill: MUTED, fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="churned" name="Churned" fill={ORANGE} radius={[0, 5, 5, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartPanel>
          </div>

          {/* Tenure trend */}
          <ChartPanel
            title="Customer Tenure Analysis"
            subtitle="Historical churn and retention counts across customer tenure"
          >
            <div className="h-[290px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={tenureData}>
                  <CartesianGrid
                    stroke="rgba(255,255,255,0.06)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="tenure"
                    tick={{ fill: MUTED, fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    label={{
                      value: "Tenure (months)",
                      position: "insideBottom",
                      offset: -5,
                      fill: MUTED,
                      fontSize: 11,
                    }}
                  />
                  <YAxis
                    tick={{ fill: MUTED, fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend
                    iconType="circle"
                    formatter={(value) => (
                      <span className="text-xs text-gray-400">{value}</span>
                    )}
                  />
                  <Line
                    type="monotone"
                    dataKey="retained"
                    name="Retained"
                    stroke={GREEN}
                    strokeWidth={2.5}
                    dot={false}
                    activeDot={{ r: 5 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="churned"
                    name="Churned"
                    stroke={ORANGE}
                    strokeWidth={2.5}
                    dot={false}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </ChartPanel>

          {/* Customer directory */}
          <section className={panel}>
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div>
                <h3 className="text-sm font-bold text-white">
                  Customer Explorer
                </h3>
                <p className="mt-1 text-xs text-gray-500">
                  Search, filter and inspect real customer records.
                </p>
              </div>
              <button
                onClick={exportCurrentPage}
                disabled={!data?.customers.length}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#ff762e]/25 bg-[#ff762e]/10 px-4 py-2.5 text-xs font-semibold text-[#ff985f] transition hover:bg-[#ff762e]/20 disabled:opacity-40"
              >
                <Download size={15} />
                Export Current Page
              </button>
            </div>

            {/* Filters */}
            <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
              <div className="relative sm:col-span-2 xl:col-span-1">
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
                />
                <input
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Search customer ID..."
                  className="w-full rounded-xl border border-white/10 bg-[#0d1117] py-3 pl-9 pr-3 text-xs text-white outline-none transition placeholder:text-gray-600 focus:border-[#ff762e]/60"
                />
              </div>

              {[
                {
                  label: "Churn Status",
                  value: churn,
                  change: setChurn,
                  options: ["All", "Yes", "No"],
                },
                {
                  label: "Contract",
                  value: contract,
                  change: setContract,
                  options: ["All", ...(data?.by_contract ?? []).map((item) => String(item.Contract))],
                },
                {
                  label: "Internet",
                  value: internetService,
                  change: setInternetService,
                  options: ["All", ...(data?.by_internet_service ?? []).map((item) => String(item.InternetService))],
                },
                {
                  label: "Payment",
                  value: paymentMethod,
                  change: setPaymentMethod,
                  options: ["All", ...(data?.by_payment_method ?? []).map((item) => String(item.PaymentMethod))],
                },
              ].map((filter) => (
                <select
                  key={filter.label}
                  value={filter.value}
                  onChange={(event) => {
                    filter.change(event.target.value);
                    setPage(1);
                  }}
                  aria-label={filter.label}
                  className="w-full min-w-0 rounded-xl border border-white/10 bg-[#0d1117] px-3 py-3 text-xs text-gray-300 outline-none focus:border-[#ff762e]/60"
                >
                  {filter.options.map((option) => (
                    <option key={option} value={option}>
                      {option === "All" ? `All ${filter.label}` : option}
                    </option>
                  ))}
                </select>
              ))}
            </div>

            {hasFilters && (
              <button
                onClick={resetFilters}
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#ff985f] hover:text-white"
              >
                <X size={13} />
                Clear all filters
              </button>
            )}

            {/* Results summary */}
            <div className="mt-5 flex flex-col justify-between gap-2 border-t border-white/[0.07] pt-4 sm:flex-row sm:items-center">
              <p className="text-xs text-gray-400">
                <Filter size={13} className="mr-1 inline" />
                {formatNumber(pagination?.total ?? 0)} matching customers
              </p>
              <div className="flex items-center gap-2 text-xs text-gray-500">
                Rows per page
                <select
                  value={pageSize}
                  onChange={(event) => {
                    setPageSize(Number(event.target.value));
                    setPage(1);
                  }}
                  className="rounded-lg border border-white/10 bg-[#0d1117] px-2 py-1.5 text-gray-300 outline-none"
                >
                  {[10, 20, 50, 100].map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Table */}
            <div className="mt-4 overflow-x-auto rounded-xl border border-white/[0.07]">
              <table className="w-full min-w-[850px] text-left text-xs">
                <thead className="bg-white/[0.035] text-[10px] uppercase tracking-wider text-gray-500">
                  <tr>
                    {[
                      "Customer ID",
                      "Tenure",
                      "Contract",
                      "Internet",
                      "Monthly Charges",
                      "Total Charges",
                      "Churn",
                    ].map((heading) => (
                      <th key={heading} className="px-4 py-4 font-bold">
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {data?.customers.map((customer, index) => (
                    <tr
                      key={customer.customerID ?? index}
                      className="transition hover:bg-white/[0.025]"
                    >
                      <td className="px-4 py-4 font-semibold text-white">
                        {customer.customerID ?? "—"}
                      </td>
                      <td className="px-4 py-4 text-gray-400">
                        {customer.tenure ?? "—"} months
                      </td>
                      <td className="px-4 py-4 text-gray-400">
                        {customer.Contract ?? "—"}
                      </td>
                      <td className="px-4 py-4 text-gray-400">
                        {customer.InternetService ?? "—"}
                      </td>
                      <td className="px-4 py-4 text-gray-300">
                        {typeof customer.MonthlyCharges === "number"
                          ? formatCurrency(customer.MonthlyCharges)
                          : "—"}
                      </td>
                      <td className="px-4 py-4 text-gray-300">
                        {customer.TotalCharges ?? "—"}
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                            customer.Churn === "Yes"
                              ? "bg-red-500/10 text-red-400"
                              : "bg-emerald-500/10 text-emerald-400"
                          }`}
                        >
                          {customer.Churn === "Yes" ? "Churned" : "Retained"}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {!loading && !data?.customers.length && (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-12 text-center text-gray-500"
                      >
                        No customers match these filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="mt-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <p className="text-xs text-gray-500">
                Page {pagination?.page ?? page} of{" "}
                {pagination?.total_pages ?? 0}
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  disabled={page <= 1 || loading}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-xs text-gray-300 hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-30"
                >
                  <ChevronLeft size={14} />
                  Previous
                </button>
                <button
                  onClick={() =>
                    setPage((current) =>
                      Math.min(pagination?.total_pages ?? current, current + 1)
                    )
                  }
                  disabled={
                    loading ||
                    page >= (pagination?.total_pages ?? 0)
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-xs text-gray-300 hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-30"
                >
                  Next
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </section>

          <p className="text-[11px] leading-5 text-gray-600">
            Data source: cleaned customer churn dataset. Churn charts show
            historical outcomes, not machine-learning predictions or
            independently validated future-risk assessments. CSV export
            contains the currently displayed page only.
          </p>
        </>
      )}
    </div>
  );
}
