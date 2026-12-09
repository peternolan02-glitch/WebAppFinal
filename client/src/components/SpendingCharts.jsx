import { // List of rechart components used in this file
  Bar,                // Draws the vertical bars in the bar chart
  BarChart,           // Main wrapper for the bar chart
  CartesianGrid,      // Subtle dashed background grid lines
  Cell,               // Lets us give each slice or bar its own individual color
  Legend,             // Displays the color key (category names) under the donut chart
  Pie,                // Draws the circular slices (becomes a donut with innerRadius)
  PieChart,           // Main wrapper for the pie/donut chart
  ResponsiveContainer,// Auto-resizes charts to fit their container width and height
  Tooltip,            // Interactive popup box when you hover over a slice or bar
  XAxis,              // Horizontal axis labels ("Income", "Expenses")
  YAxis,              // Vertical axis numbers (€ amounts)
} from "recharts";

// Helper to format numbers as Euro currency for chart labels and tooltips
const formatEuro = (amount) =>
  new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency: "EUR",
  }).format(amount ?? 0); // if default is empty or null format is to 0

// Shared dark-theme styling for both chart hover tooltips
const tooltipStyle = {
  backgroundColor: "#0f172a",
  border: "1px solid #334155",
  borderRadius: "0.75rem",
  color: "#f1f5f9",
};

// SpendingCharts receives "summary" as a prop passed down from App.jsx
export default function SpendingCharts({ summary }) {
  // Expense breakdown array from MongoDB aggregation (defaults to [] if empty)
  const categoryData = summary?.byCategory || [];

  // Two-item array for the bar chart: green bar for Income, red bar for Expenses
  const incomeVsExpenseData = [
    { name: "Income", amount: summary?.totalIncome || 0, color: "#34d399" },
    { name: "Expenses", amount: summary?.totalExpense || 0, color: "#fb7185" },
  ];

  return (
    // 2-column grid on desktop (lg:grid-cols-2), stacked 1-column on mobile
    <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Chart 1: Spending by Category (Donut Chart) */}
      <div className="p-5 rounded-xl bg-slate-900 border border-slate-800">
        <div className="mb-4">
          <h2 className="font-semibold text-white">Spending by Category</h2>
          <p className="text-xs text-slate-400">
            Expense breakdown from MongoDB aggregation
          </p>
        </div>

        {/* If there are no expenses yet, show a fallback message instead of an empty chart */}
        {categoryData.length === 0 ? (
          <p className="text-sm text-slate-400 py-16 text-center">
            No expense data to display yet.
          </p>
        ) : (
          // Fixed height container (h-72 = 288px) required by ResponsiveContainer
          <div className="h-72">
            {/* ResponsiveContainer automatically resizes the chart to fit its parent div */}
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData} // Array of { _id, name, color, total, count }
                  dataKey="total"     // Which field determines the size of each slice
                  nameKey="name"      // Which field is used as the slice label
                  cx="50%"            // Center horizontally
                  cy="50%"            // Center vertically
                  innerRadius={60}    // Cuts out the middle to make it a donut chart
                  outerRadius={95}    // Outer size of the ring
                  paddingAngle={3}    // Small gap between each slice
                >
                  {/* Color each slice using the color saved on that Category in MongoDB */}
                  {categoryData.map((category) => (
                    <Cell
                      key={category._id}
                      fill={category.color || "#38bdf8"}
                    />
                  ))}
                </Pie>
                {/* Hover popup showing the slice amount formatted in Euros */}
                <Tooltip
                  formatter={(value) => formatEuro(value)}
                  contentStyle={tooltipStyle}
                  itemStyle={{ color: "#f1f5f9" }}
                />
                {/* Color legend listing each category name */}
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Chart 2: Income vs. Expenses (Bar Chart) */}
      <div className="p-5 rounded-xl bg-slate-900 border border-slate-800">
        <div className="mb-4">
          <h2 className="font-semibold text-white">Income vs. Expenses</h2>
          <p className="text-xs text-slate-400">
            Overall cash flow comparison
          </p>
        </div>

        {/* Fixed height container (h-72 = 288px) for the bar chart */}
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={incomeVsExpenseData}>
              {/* Subtle dashed grid lines behind the bars */}
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              {/* Bottom axis showing "Income" and "Expenses" */}
              <XAxis dataKey="name" stroke="#94a3b8" />
              {/* Left axis showing Euro values like €500, €1000 */}
              <YAxis
                stroke="#94a3b8"
                tickFormatter={(value) => `€${value}`}
              />
              {/* Hover popup formatted in Euros with a subtle highlight behind the hovered bar */}
              <Tooltip
                formatter={(value) => formatEuro(value)}
                contentStyle={tooltipStyle}
                itemStyle={{ color: "#f1f5f9" }}
                cursor={{ fill: "rgba(148, 163, 184, 0.08)" }}
              />
              {/* Bars read their height from "amount" and have rounded top corners [8, 8, 0, 0] */}
              <Bar dataKey="amount" radius={[8, 8, 0, 0]}>
                {/* Green bar for Income, red bar for Expenses */}
                {incomeVsExpenseData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}
