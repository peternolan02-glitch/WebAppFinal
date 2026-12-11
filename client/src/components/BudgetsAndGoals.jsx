import { useState } from "react";

const formatEuro = (amount) =>
  new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency: "EUR",
  }).format(amount ?? 0);

// Default month formatted as YYYY-MM (e.g. "2026-12")
const getCurrentMonth = () => new Date().toISOString().slice(0, 7);

export default function BudgetsAndGoals({
  budgets,
  savingsGoals,
  categories,
  onUpdated,
}) {
  // Add Budget form state
  const [budgetCategoryId, setBudgetCategoryId] = useState("");
  const [budgetMonth, setBudgetMonth] = useState(getCurrentMonth());
  const [budgetLimit, setBudgetLimit] = useState("");
  const [budgetError, setBudgetError] = useState("");

  // Add Savings Goal form state
  const [goalName, setGoalName] = useState("");
  const [goalTarget, setGoalTarget] = useState("");
  const [goalDate, setGoalDate] = useState("");
  const [goalPriority, setGoalPriority] = useState("medium");
  const [goalError, setGoalError] = useState("");

  // Tracks quick contribution input per goal id (e.g. { "abc123": "50" })
  const [contributionInputs, setContributionInputs] = useState({});

  // Only expense categories can have spending budgets
  const expenseCategories = categories.filter(
    (category) => category.type === "expense"
  );

  // Create a new monthly budget via POST /api/budgets
  async function handleAddBudget(event) {
    event.preventDefault();
    setBudgetError("");

    try {
      const response = await fetch("/api/budgets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoryId: budgetCategoryId || undefined,
          month: budgetMonth,
          limitAmount: budgetLimit === "" ? undefined : Number(budgetLimit),
        }),
      });

      const responseData = await response.json();
      if (!response.ok) {
        throw new Error(responseData.error || "Failed to add budget.");
      }

      setBudgetCategoryId("");
      setBudgetLimit("");
      await onUpdated();
    } catch (error) {
      setBudgetError(error.message);
    }
  }

  // Delete a budget via DELETE /api/budgets/:id
  async function handleDeleteBudget(budgetId) {
    try {
      await fetch(`/api/budgets/${budgetId}`, { method: "DELETE" });
      await onUpdated();
    } catch (error) {
      setBudgetError(error.message);
    }
  }

  // Create a new savings goal via POST /api/savings-goals
  async function handleAddGoal(event) {
    event.preventDefault();
    setGoalError("");

    try {
      const response = await fetch("/api/savings-goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: goalName,
          targetAmount: goalTarget === "" ? undefined : Number(goalTarget),
          targetDate: goalDate || undefined,
          priority: goalPriority,
        }),
      });

      const responseData = await response.json();
      if (!response.ok) {
        throw new Error(responseData.error || "Failed to add savings goal.");
      }

      setGoalName("");
      setGoalTarget("");
      setGoalDate("");
      setGoalPriority("medium");
      await onUpdated();
    } catch (error) {
      setGoalError(error.message);
    }
  }

  // Add a deposit towards an existing savings goal
  async function handleContribute(goalId) {
    setGoalError("");
    const amountValue = Number(contributionInputs[goalId]);

    try {
      const response = await fetch(`/api/savings-goals/${goalId}/contribute`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: amountValue }),
      });

      const responseData = await response.json();
      if (!response.ok) {
        throw new Error(responseData.error || "Failed to add contribution.");
      }

      // Clear just this goal's input box and refresh dashboard
      setContributionInputs({ ...contributionInputs, [goalId]: "" });
      await onUpdated();
    } catch (error) {
      setGoalError(error.message);
    }
  }

  // Delete a savings goal via DELETE /api/savings-goals/:id
  async function handleDeleteGoal(goalId) {
    try {
      await fetch(`/api/savings-goals/${goalId}`, { method: "DELETE" });
      await onUpdated();
    } catch (error) {
      setGoalError(error.message);
    }
  }

  // Pick progress bar and badge colors based on budget status
  function getBudgetStyles(status) {
    if (status === "exceeded") {
      return {
        bar: "bg-rose-500",
        badge: "bg-rose-500/10 text-rose-400 border-rose-500/30",
        label: "Exceeded",
      };
    }
    if (status === "warning") {
      return {
        bar: "bg-amber-400",
        badge: "bg-amber-500/10 text-amber-300 border-amber-500/30",
        label: "Warning",
      };
    }
    return {
      bar: "bg-emerald-400",
      badge: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
      label: "On Track",
    };
  }

  return (
    <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Left Card: Monthly Budgets vs Actual Spending */}
      <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-5">
        <div>
          <h2 className="font-semibold text-white">Monthly Budgets</h2>
          <p className="text-xs text-slate-400">
            Compares category limits against actual MongoDB expenses
          </p>
        </div>

        {budgetError && (
          <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
            {budgetError}
          </div>
        )}

        {/* List of active budgets with color-coded progress bars */}
        <div className="space-y-4">
          {budgets.length === 0 ? (
            <p className="text-sm text-slate-400">No budgets set yet.</p>
          ) : (
            budgets.map((budget) => {
              const styles = getBudgetStyles(budget.status);
              const clampedWidth = Math.min(budget.percentUsed, 100);

              return (
                <div
                  key={budget._id}
                  className="p-3.5 rounded-lg bg-slate-950/70 border border-slate-800 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{
                          backgroundColor: budget.categoryId?.color || "#38bdf8",
                        }}
                      />
                      <span className="font-medium text-sm text-slate-100">
                        {budget.categoryId?.name || "Unknown"}
                      </span>
                      <span className="text-xs text-slate-500">
                        ({budget.month})
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full border ${styles.badge}`}
                      >
                        {styles.label}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteBudget(budget._id)}
                        className="text-xs text-slate-500 hover:text-rose-400 transition"
                      >
                        ✕
                      </button>
                    </div>
                  </div>

                  {/* Progress bar track */}
                  <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${styles.bar}`}
                      style={{ width: `${clampedWidth}%` }}
                    />
                  </div>

                  <div className="flex justify-between text-xs text-slate-400">
                    <span>
                      {formatEuro(budget.spent)} / {formatEuro(budget.limitAmount)}
                    </span>
                    <span>{budget.percentUsed}% used</span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Inline form to add a new monthly budget */}
        <form
          onSubmit={handleAddBudget}
          noValidate
          className="pt-4 border-t border-slate-800 space-y-3"
        >
          <p className="text-xs font-medium text-slate-300">Add Budget</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <select
              value={budgetCategoryId}
              onChange={(event) => setBudgetCategoryId(event.target.value)}
              className="px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-sky-500"
            >
              <option value="">Category...</option>
              {expenseCategories.map((category) => (
                <option key={category._id} value={category._id}>
                  {category.name}
                </option>
              ))}
            </select>

            <input
              type="text"
              value={budgetMonth}
              onChange={(event) => setBudgetMonth(event.target.value)}
              placeholder="YYYY-MM"
              className="px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-sky-500"
            />

            <input
              type="number"
              step="1"
              value={budgetLimit}
              onChange={(event) => setBudgetLimit(event.target.value)}
              placeholder="Limit (€)"
              className="px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-sky-500"
            />
          </div>

          <button
            type="submit"
            className="px-4 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs transition"
          >
            Save Budget
          </button>
        </form>
      </div>

      {/* Right Card: Savings Goals & Quick Contributions */}
      <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-5">
        <div>
          <h2 className="font-semibold text-white">Savings Goals</h2>
          <p className="text-xs text-slate-400">
            Track targets and log deposits towards each goal
          </p>
        </div>

        {goalError && (
          <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
            {goalError}
          </div>
        )}

        {/* List of savings goals with progress bars and quick deposit input */}
        <div className="space-y-4">
          {savingsGoals.length === 0 ? (
            <p className="text-sm text-slate-400">No savings goals yet.</p>
          ) : (
            savingsGoals.map((goal) => {
              const percentSaved = Math.min(
                Math.round((goal.currentAmount / goal.targetAmount) * 100),
                100
              );
              const isCompleted = goal.status === "completed";

              return (
                <div
                  key={goal._id}
                  className="p-3.5 rounded-lg bg-slate-950/70 border border-slate-800 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="font-medium text-sm text-slate-100">
                        {goal.name}
                      </span>
                      <span className="ml-2 text-xs text-slate-500">
                        Due {new Date(goal.targetDate).toLocaleDateString("en-IE")}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full border ${
                          isCompleted
                            ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                            : "bg-sky-500/10 text-sky-400 border-sky-500/30"
                        }`}
                      >
                        {isCompleted ? "Completed" : `${goal.priority} priority`}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteGoal(goal._id)}
                        className="text-xs text-slate-500 hover:text-rose-400 transition"
                      >
                        ✕
                      </button>
                    </div>
                  </div>

                  {/* Progress bar track */}
                  <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        isCompleted ? "bg-emerald-400" : "bg-sky-400"
                      }`}
                      style={{ width: `${percentSaved}%` }}
                    />
                  </div>

                  <div className="flex justify-between text-xs text-slate-400">
                    <span>
                      {formatEuro(goal.currentAmount)} /{" "}
                      {formatEuro(goal.targetAmount)}
                    </span>
                    <span>{percentSaved}%</span>
                  </div>

                  {/* Quick deposit input for active goals */}
                  {!isCompleted && (
                    <div className="flex gap-2 pt-1">
                      <input
                        type="number"
                        step="1"
                        value={contributionInputs[goal._id] || ""}
                        onChange={(event) =>
                          setContributionInputs({
                            ...contributionInputs,
                            [goal._id]: event.target.value,
                          })
                        }
                        placeholder="Add €..."
                        className="w-28 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-sky-500"
                      />
                      <button
                        type="button"
                        onClick={() => handleContribute(goal._id)}
                        className="px-3 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30 text-xs transition"
                      >
                        + Contribute
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Inline form to create a new savings goal */}
        <form
          onSubmit={handleAddGoal}
          noValidate
          className="pt-4 border-t border-slate-800 space-y-3"
        >
          <p className="text-xs font-medium text-slate-300">Add Savings Goal</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              value={goalName}
              onChange={(event) => setGoalName(event.target.value)}
              placeholder="Goal name (e.g. New Laptop)"
              className="px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-sky-500"
            />
            <input
              type="number"
              step="1"
              value={goalTarget}
              onChange={(event) => setGoalTarget(event.target.value)}
              placeholder="Target (€)"
              className="px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-sky-500"
            />
            <input
              type="date"
              value={goalDate}
              onChange={(event) => setGoalDate(event.target.value)}
              className="px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-sky-500"
            />
            <select
              value={goalPriority}
              onChange={(event) => setGoalPriority(event.target.value)}
              className="px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs focus:outline-none focus:border-sky-500"
            >
              <option value="low">Low Priority</option>
              <option value="medium">Medium Priority</option>
              <option value="high">High Priority</option>
            </select>
          </div>

          <button
            type="submit"
            className="px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition"
          >
            Save Goal
          </button>
        </form>
      </div>
    </section>
  );
}
