import { useState } from "react";

// Builds the CategoryForm and takes in onCreated (runs after a new category is saved)
export default function CategoryForm({ onCreated }) {
  // Sets up the form inputs and their starting values so the form can remember what the user types or picks
  const [name, setName] = useState("");
  const [type, setType] = useState("expense");
  const [color, setColor] = useState("#6366F1"); // starts as a default indigo hex color
  const [subcategoriesInput, setSubcategoriesInput] = useState("");

  // Tracks whether the form is currently saving and holds any error or success message to show the user
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Runs when the form is submitted: stops the page from refreshing, clears any old error or success messages, and marks the form as currently saving
  async function handleSubmit(event) {
    event.preventDefault(); // stops the browser from reloading the page so React can handle the submit instead
    setErrorMessage("");
    setSuccessMessage("");
    setSubmitting(true);

    // Breaks the subcategories text into a list at each comma, removes extra spaces around each one, and drops any blank ones
    const parsedSubcategories = subcategoriesInput
      .split(",")
      .map((item) => item.trim())
      .filter((item) => item.length > 0); // ignores empty entries in case of extra or trailing commas like "Netflix, "

    // Tries to send the new category data to the server as JSON so it can be saved
    try {
      const response = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" }, // tells the server that the data in the body is formatted as JSON
        body: JSON.stringify({ // turns the category object into a JSON string so fetch can send it
          name,
          type,
          color,
          subcategories: parsedSubcategories,
        }),
      });

      // Reads the server's reply and, if something went wrong, throws an error using the server's message or a default one
      const responseData = await response.json();

      if (!response.ok) { // fetch doesn't throw on 400/500 errors on its own, so we check response.ok manually
        throw new Error(responseData.error || "Failed to create category.");
      }

      // After saving succeeds, resets the form fields back to their starting values and shows a success message with the new category's name
      setName("");
      setColor("#6366F1");
      setSubcategoriesInput("");
      setSuccessMessage(`Category "${responseData.name}" added.`); // uses the saved name returned by the server in the confirmation message

      // Runs onCreated if provided to refresh the categories list, shows an error message if anything failed, and marks the form as done saving either way
      if (onCreated) {
        await onCreated(); // waits for the parent component to reload the categories list
      }
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setSubmitting(false); // always re-enable the button even if the request threw an error
    }
  }

  // Renders the Add Category form card and all of its input fields
  return (
    <section className="p-5 rounded-xl bg-slate-900 border border-slate-800">
      {/* Form heading and short description */}
      <div className="mb-4">
        <h2 className="font-semibold text-white">Add Category</h2>
        <p className="text-xs text-slate-400">
          Create a custom category with a chart color
        </p>
      </div>

      {/* Shows an error banner if something went wrong while saving */}
      {errorMessage && (
        <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
          {errorMessage}
        </div>
      )}

      {/* Shows a green success banner after a category is saved */}
      {successMessage && (
        <div className="mb-4 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm">
          {successMessage}
        </div>
      )}

      {/* Runs handleSubmit when submitted and turns off browser popups so the server can send back clear error messages instead */}
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {/* Category name and type (expense or income) inputs */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Category Name
            </label>
            {/* controlled input: React state holds the value and updates on every keystroke */}
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Subscriptions"
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-sm focus:outline-none focus:border-sky-500"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Type</label>
            <select
              value={type}
              onChange={(event) => setType(event.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-sm focus:outline-none focus:border-sky-500"
            >
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>
          </div>
        </div>

        {/* Chart color picker and optional comma-separated subcategories input */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Chart Color
            </label>
            <div className="flex items-center gap-3">
              {/* type="color" opens the browser's built-in color picker and stores the chosen hex code */}
              <input
                type="color"
                value={color}
                onChange={(event) => setColor(event.target.value)}
                className="h-9 w-12 rounded bg-slate-950 border border-slate-800 cursor-pointer"
              />
              {/* Displays the chosen hex color code next to the picker */}
              <span className="text-xs font-mono text-slate-300 uppercase">
                {color}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Subcategories (optional, comma-separated)
            </label>
            <input
              type="text"
              value={subcategoriesInput}
              onChange={(event) => setSubcategoriesInput(event.target.value)}
              placeholder="e.g. Netflix, Spotify"
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-sm focus:outline-none focus:border-sky-500"
            />
          </div>
        </div>

        {/* Submit button that disables itself and changes text to "Saving..." while the form is sending */}
        <button
          type="submit"
          disabled={submitting}
          className="px-5 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-semibold text-sm transition"
        >
          {submitting ? "Saving..." : "Save Category"}
        </button>
      </form>
    </section>
  );
}
