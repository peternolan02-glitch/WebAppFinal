import { useEffect, useState } from "react";
import SpendingCharts from "./components/SpendingCharts"; // Recharts donut + bar charts component
import TransactionForm from "./components/TransactionForm"; // Form for adding new income/expense entries
import CategoryForm from "./components/CategoryForm"; // Form for creating custom categories
import BudgetsAndGoals from "./components/BudgetsAndGoals"; // Monthly budgets and savings goals cards

// Helper to format numbers as Euro currency
const formatEuro = (amount) =>
  new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency: "EUR",
  }).format(amount ?? 0);

// State hooks for the dashboard data
// const [summary, setSummary] = useState(null); summary is the current value and setSummary is the function to call to update it, useState is a hook that allows us to add state to a functional component, it takes an initial value as an argument and returns an array with the current value and a function to update it
export default function App() { //the main component of the react app it contains the logic for fetching and displaying the anayltics summary and recent transactions from the express api
  const [summary, setSummary] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]); // Holds categories for the TransactionForm dropdown
  const [budgets, setBudgets] = useState([]); // Monthly budgets enriched with actual spending
  const [savingsGoals, setSavingsGoals] = useState([]); // Savings goals and contribution totals
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Moved outside useEffect so forms and delete actions can call it to refresh the whole dashboard
  async function loadDashboard() {
    try {
      // Fetch all dashboard data from Express in parallel
      const [
        summaryResponse,
        transactionResponse,
        categoryResponse,
        budgetResponse,
        goalResponse,
      ] = await Promise.all([
        fetch("/api/analytics/summary"),
        fetch("/api/transactions"),
        fetch("/api/categories"),
        fetch("/api/budgets"),
        fetch("/api/savings-goals"),
      ]);

      if (
        !summaryResponse.ok ||
        !transactionResponse.ok ||
        !categoryResponse.ok ||
        !budgetResponse.ok ||
        !goalResponse.ok
      ) {
        throw new Error("Failed to fetch dashboard data from server");
      }

      const [
        summaryData,
        transactionData,
        categoryData,
        budgetData,
        goalData,
      ] = await Promise.all([
        summaryResponse.json(),
        transactionResponse.json(),
        categoryResponse.json(),
        budgetResponse.json(),
        goalResponse.json(),
      ]);

      setSummary(summaryData);
      setTransactions(transactionData);
      setCategories(categoryData);
      setBudgets(budgetData);
      setSavingsGoals(goalData);
      setError(""); // Clear any previous error after a successful reload
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // Load dashboard data once when the page first mounts
  useEffect(() => {
    loadDashboard();
  }, []);

  // Send a DELETE request for one transaction, then reload KPIs, charts, and list
  async function handleDeleteTransaction(transactionId) {
    try {
      const response = await fetch(`/api/transactions/${transactionId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Failed to delete transaction");
      }

      await loadDashboard();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-10">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Top header bar with app title and API connection badge */}
        <header className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              FinPulse
            </h1>
            <p className="text-sm text-slate-400">
              Personal Finance &amp; Expense Analytics
            </p>
          </div>
          <span className="text-xs px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            Live API Connected
          </span>
        </header>

        {/* Show a loading message while waiting for the API response */}
        {loading && (
          <p className="text-slate-400">Loading financial data...</p>
        )}

        {/* Show a red error box if the API request fails */}
        {error && (
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
            Error: {error}. Make sure the Express server is running on port 5000.
          </div>
        )}

        {/* Only show the dashboard once loading is done, there is no error, and summary data exists */}
        {!loading && !error && summary && (
          <>
            {/* Top 3 summary cards (3 columns on medium+ screens, 1 column on mobile) */}
            <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Card 1: Total Income */}
              <div className="p-5 rounded-xl bg-slate-900 border border-slate-800">
                <p className="text-xs uppercase tracking-wider text-slate-400">
                  Total Income
                </p>
                <p className="mt-2 text-2xl font-semibold text-emerald-400">
                  {formatEuro(summary.totalIncome)}
                </p>
              </div>

              {/* Card 2: Total Expenses */}
              <div className="p-5 rounded-xl bg-slate-900 border border-slate-800">
                <p className="text-xs uppercase tracking-wider text-slate-400">
                  Total Expenses
                </p>
                <p className="mt-2 text-2xl font-semibold text-rose-400">
                  {formatEuro(summary.totalExpense)}
                </p>
              </div>

              {/* Card 3: Net Balance (income minus expenses) */}
              <div className="p-5 rounded-xl bg-slate-900 border border-slate-800">
                <p className="text-xs uppercase tracking-wider text-slate-400">
                  Net Balance
                </p>
                <p className="mt-2 text-2xl font-semibold text-sky-400">
                  {formatEuro(summary.netBalance)}
                </p>
              </div>
            </section>

            {/* Interactive Recharts visualizations (passed the summary object as a prop) */}
            <SpendingCharts summary={summary} />

            {/* Monthly budgets vs actual spending and savings goals tracker */}
            <BudgetsAndGoals
              budgets={budgets}
              savingsGoals={savingsGoals}
              categories={categories}
              onUpdated={loadDashboard}
            />

            {/* Forms for adding new transactions and categories (onCreated refreshes the dashboard) */}
            <div className="space-y-6">
              <TransactionForm
                categories={categories}
                onCreated={loadDashboard}
              />
              <CategoryForm onCreated={loadDashboard} />
            </div>

            {/* Recent Transactions list card */}
            <section className="rounded-xl bg-slate-900 border border-slate-800 overflow-hidden">
              {/* List header showing title and total number of transactions */}
              <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
                <h2 className="font-semibold text-white">
                  Recent Transactions
                </h2>
                <span className="text-xs text-slate-400">
                  {transactions.length} records
                </span>
              </div>

              {/* Loop through each transaction and render one row per item */}
              <div className="divide-y divide-slate-800">
                {transactions.map((tx) => (
                  <div
                    key={tx._id} // React needs a unique key for each item in a list
                    className="px-5 py-3.5 flex items-center justify-between hover:bg-slate-800/40 transition"
                  >
                    {/* Left side: transaction title, category name, payment method, and date */}
                    <div>
                      <p className="font-medium text-slate-100">{tx.title}</p>
                      <p className="text-xs text-slate-400">
                        {tx.categoryId?.name || "Uncategorized"} &bull;{" "}
                        {tx.paymentMethod} &bull;{" "}
                        {new Date(tx.date).toLocaleDateString("en-IE")}
                      </p>
                    </div>

                    {/* Right side: green +€ for income, red -€ for expense, plus delete button */}
                    <div className="flex items-center gap-4">
                      <span
                        className={`font-semibold ${
                          tx.type === "income"
                            ? "text-emerald-400"
                            : "text-rose-400"
                        }`}
                      >
                        {tx.type === "income" ? "+" : "-"}
                        {formatEuro(tx.amount)}
                      </span>
                      {/* Triggers DELETE /api/transactions/:id for this row */}
                      <button
                        type="button"
                        onClick={() => handleDeleteTransaction(tx._id)}
                        className="text-xs px-2.5 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 transition"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
