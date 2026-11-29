
"use client";

const comparison = [
  {
    name: "Logistic Regression",
    accuracy: 80.38,
    precision: 64.76,
    recall: 57.49,
    f1: 60.91,
    rocAuc: 83.57,
    best: true,
  },
  {
    name: "Decision Tree",
    accuracy: 72.99,
    precision: 49.19,
    recall: 48.66,
    f1: 48.92,
    rocAuc: 65.28,
    best: false,
  },
  {
    name: "Random Forest",
    accuracy: 76.83,
    precision: 55.45,
    recall: 65.24,
    f1: 59.95,
    rocAuc: 82.09,
    best: false,
  },
  {
    name: "Gradient Boosting",
    accuracy: 79.53,
    precision: 63.78,
    recall: 53.21,
    f1: 58.02,
    rocAuc: 84.07,
    best: false,
  },
];

const selectedModel = comparison.find((model) => model.best)!;

const metrics = [
  { label: "Accuracy", value: selectedModel.accuracy, description: "Overall correct predictions" },
  { label: "Precision", value: selectedModel.precision, description: "Correct churn predictions" },
  { label: "Recall", value: selectedModel.recall, description: "Actual churners identified" },
  { label: "F1 Score", value: selectedModel.f1, description: "Balance of precision and recall" },
  { label: "ROC AUC", value: selectedModel.rocAuc, description: "Ability to distinguish classes" },
];

const chartMetrics = [
  { label: "Accuracy", key: "accuracy" as const },
  { label: "Precision", key: "precision" as const },
  { label: "Recall", key: "recall" as const },
  { label: "F1 Score", key: "f1" as const },
  { label: "ROC AUC", key: "rocAuc" as const },
];

export default function ModelPerformance() {
  return (
    <div className="space-y-8">
      {/* HEADER */}
      <div>
        <p className="mb-2 text-xs font-semibold tracking-[2px] text-[#ff762e]">
          MACHINE LEARNING INSIGHTS
        </p>
        <h2 className="text-2xl font-bold md:text-3xl">
          Model Performance
        </h2>
        <p className="mt-2 text-sm text-gray-500">
          Evaluation results from the customer churn classification experiment.
        </p>
      </div>

      {/* SELECTED MODEL */}
      <div className="rounded-2xl border border-[#ff762e]/30 bg-gradient-to-r from-[#ff762e]/10 to-[#12161c] p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold tracking-wider text-[#ff762e]">
              SELECTED MACHINE LEARNING MODEL
            </p>
            <h3 className="mt-2 text-xl font-bold">
              Logistic Regression
            </h3>
            <p className="mt-2 text-sm text-gray-400">
              Selected based on the highest F1 Score among the four evaluated models.
            </p>
          </div>
          <div className="rounded-xl border border-[#ff762e]/30 bg-[#ff762e]/10 px-5 py-4">
            <p className="text-xs text-gray-400">F1 Score</p>
            <p className="mt-1 text-3xl font-bold text-[#ff762e]">
              60.91%
            </p>
          </div>
        </div>
      </div>

      {/* METRIC CARDS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {metrics.map((metric) => (
          <div
            key={metric.label}
            className="rounded-2xl border border-white/10 bg-[#12161c] p-5 transition hover:-translate-y-1 hover:border-[#ff762e]/40"
          >
            <p className="text-xs font-semibold tracking-wider text-gray-500">
              {metric.label.toUpperCase()}
            </p>
            <p className="mt-3 text-3xl font-bold text-white">
              {metric.value.toFixed(2)}%
            </p>
            <p className="mt-2 text-xs leading-5 text-gray-500">
              {metric.description}
            </p>
          </div>
        ))}
      </div>

      {/* MODEL COMPARISON */}
      <div className="rounded-2xl border border-white/10 bg-[#12161c] p-5 md:p-7">
        <div className="mb-6">
          <h3 className="text-lg font-semibold">
            Model Comparison
          </h3>
          <p className="mt-1 text-xs text-gray-500">
            Performance comparison across all four trained models.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[650px] text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-xs text-gray-500">
                <th className="px-3 py-4">MODEL</th>
                <th className="px-3 py-4">ACCURACY</th>
                <th className="px-3 py-4">PRECISION</th>
                <th className="px-3 py-4">RECALL</th>
                <th className="px-3 py-4">F1 SCORE</th>
                <th className="px-3 py-4">ROC AUC</th>
              </tr>
            </thead>
            <tbody>
              {comparison.map((model) => (
                <tr
                  key={model.name}
                  className={`border-b border-white/5 ${
                    model.best ? "bg-[#ff762e]/5" : ""
                  }`}
                >
                  <td className="whitespace-nowrap px-3 py-4 font-medium">
                    {model.name}
                    {model.best && (
                      <span className="ml-2 rounded-full bg-[#ff762e]/15 px-2 py-1 text-[10px] text-[#ff762e]">
                        SELECTED
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-4">{model.accuracy.toFixed(2)}%</td>
                  <td className="px-3 py-4">{model.precision.toFixed(2)}%</td>
                  <td className="px-3 py-4">{model.recall.toFixed(2)}%</td>
                  <td className="px-3 py-4">{model.f1.toFixed(2)}%</td>
                  <td className="px-3 py-4">{model.rocAuc.toFixed(2)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* VISUAL COMPARISON CHARTS */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {chartMetrics.map((metric) => (
          <div
            key={metric.key}
            className="rounded-2xl border border-white/10 bg-[#12161c] p-5 md:p-6"
          >
            <h3 className="font-semibold">{metric.label} Comparison</h3>
            <p className="mb-6 mt-1 text-xs text-gray-500">
              Percentage score across evaluated models
            </p>

            <div className="space-y-5">
              {comparison.map((model) => {
                const value = model[metric.key];

                return (
                  <div key={model.name}>
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <span className="text-xs text-gray-300">
                        {model.name}
                      </span>
                      <span className="text-xs font-semibold text-white">
                        {value.toFixed(2)}%
                      </span>
                    </div>

                    <div className="h-2.5 overflow-hidden rounded-full bg-white/10">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ${
                          model.best ? "bg-[#ff762e]" : "bg-gray-500"
                        }`}
                        style={{ width: `${value}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* EVALUATION METHODOLOGY */}
      <div className="rounded-2xl border border-white/10 bg-[#12161c] p-5 md:p-6">
        <h3 className="font-semibold">Evaluation Methodology</h3>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl bg-[#1b2028] p-4">
            <p className="text-xs text-gray-500">TRAINING DATA</p>
            <p className="mt-2 text-2xl font-bold">80%</p>
          </div>
          <div className="rounded-xl bg-[#1b2028] p-4">
            <p className="text-xs text-gray-500">TESTING DATA</p>
            <p className="mt-2 text-2xl font-bold">20%</p>
          </div>
          <div className="rounded-xl bg-[#1b2028] p-4">
            <p className="text-xs text-gray-500">RANDOM STATE</p>
            <p className="mt-2 text-2xl font-bold">42</p>
          </div>
        </div>

        <p className="mt-5 text-xs leading-6 text-gray-500">
          The dataset was divided using an 80:20 train-test split with
          stratified sampling and random_state=42. All four models were
          evaluated on the same test set. Logistic Regression used
          StandardScaler, fitted on the training data only. Model selection
          was based on the highest churn-class F1 Score.
        </p>
      </div>

      <p className="rounded-xl border border-[#ff762e]/20 bg-[#ff762e]/5 p-4 text-xs leading-6 text-gray-400">
        These results are taken from the project's saved model comparison
        report. They represent the recorded evaluation experiment, not
        live predictions or a guarantee of future performance.
      </p>
    </div>
  );
}
