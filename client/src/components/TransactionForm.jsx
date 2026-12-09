import { useState } from "react";


const getTodayDate = () => new Date().toISOString().split("T")[0]; // create  a initally empty constant that points to a function that returns the current date  in the format YYYY-MM-DD

// Builds the TransactionForm and takes in two things: categories (the list to pick from) and onCreated (runs after a new transaction is saved)
export default function TransactionForm({ categories, onCreated }) {
  // Sets up the form inputs and their starting values so the form can remember everything the user types or picks
  const [title, setTitle] = useState("");
  const [type, setType] = useState("expense");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(getTodayDate());
  const [categoryId, setCategoryId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("card");
  const [notes, setNotes] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [splitItems, setSplitItems] = useState([]);

  // Tracks whether the form is currently saving and holds any error or success message to show the user
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Goes through the full list of categories and only keeps the ones whose type matches the type selected in the form (income or expense)
  const filteredCategories = categories.filter(
    (category) => category.type === type
  );

  // When the user switches between income and expense, update the type and clear the chosen category so the old one doesn't stay selected
  function handleTypeChange(newType) {
    setType(newType);
    setCategoryId("");
  }
  // Adds a new blank split item (with an empty label and amount) to the end of the current split items list
  function addSplitItem() {
    setSplitItems([...splitItems, { label: "", amount: "" }]); // ...splitItems copies the existing list into a new array so React notices the change and updates the screen
  }

  // Updates one specific split item in the list by finding its position and changing just the field the user edited (label or amount)
  function updateSplitItem(index, field, value) {
    const updatedSplits = splitItems.map((item, currentIndex) =>
      currentIndex === index ? { ...item, [field]: value } : item // copies the matching item and swaps out just the changed field using [field], leaving the rest untouched
    );
    setSplitItems(updatedSplits);
  }

  // Removes a split item from the list by keeping every item except the one at the chosen position
  function removeSplitItem(index) {
    setSplitItems(
      splitItems.filter((_, currentIndex) => currentIndex !== index) // the underscore (_) is a placeholder because we only need the item's position, not the item itself
    );
  }

  // Runs when the form is submitted: stops the page from refreshing, clears any old error or success messages, and marks the form as currently saving
  async function handleSubmit(event) {
    event.preventDefault(); // stops the browser from reloading the page so React can handle the submit instead
    setErrorMessage("");
    setSuccessMessage("");
    setSubmitting(true);

    // Breaks the tags text into a list at each comma, removes extra spaces around each tag, and drops any blank ones
    const parsedTags = tagsInput
      .split(",")
      .map((tag) => tag.trim())
      .filter((tag) => tag.length > 0);

    // Cleans up each split item by trimming extra spaces from its label and turning its amount into a number
    const formattedSplits = splitItems.map((item) => ({
      label: item.label.trim(),
      amount: item.amount === "" ? undefined : Number(item.amount),
    }));

    // Packs all the form values into one object to send to the server, turning the amount into a number and leaving blank optional fields out
    const payload = {
      title,
      type,
      amount: amount === "" ? undefined : Number(amount), // sends undefined if blank so the server knows it's missing, otherwise converts the text to a number
      date,
      categoryId: categoryId || undefined, // leave out categoryId if nothing was picked
      paymentMethod,
      notes,
      tags: parsedTags,
      splitItems: formattedSplits,
    };

    // Tries to send the new transaction data to the server as JSON so it can be saved
    try {
      const response = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" }, // tells the server that the data in the body is formatted as JSON
        body: JSON.stringify(payload), // turn the payload object into a JSON string so fetch can send it
      });

      // Reads the server's reply and, if something went wrong, throws an error using the server's message or a default one
      const responseData = await response.json();

      if (!response.ok) {
        throw new Error(responseData.error || "Failed to save transaction.");
      }

      // After saving succeeds, resets all the form fields back to their starting values and shows a success message
      setTitle("");
      setAmount("");
      setDate(getTodayDate());
      setCategoryId("");
      setPaymentMethod("card");
      setNotes("");
      setTagsInput("");
      setSplitItems([]);
      setSuccessMessage("Transaction added.");

      // Runs onCreated if provided to refresh the data, shows an error message if anything failed, and marks the form as done saving either way
      if (onCreated) {
        await onCreated();
      }
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setSubmitting(false); // always re-enable the button even if the request threw an error
    }
  }

  // Renders the Add Transaction form card and all of its input fields
  return (
    <section className="p-5 rounded-xl bg-slate-900 border border-slate-800">
      {/* Form heading and short description */}
      <div className="mb-4">
        <h2 className="font-semibold text-white">Add Transaction</h2>
        <p className="text-xs text-slate-400">
          Record a new income or expense item (validated by Mongoose)
        </p>
      </div>

      {/* Shows an error banner if something went wrong while saving */}
      {errorMessage && (
        <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
          {errorMessage}
        </div>
      )}

      {/* Shows a green success banner after a transaction is saved */}
      {successMessage && (
        <div className="mb-4 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm">
          {successMessage}
        </div>
      )}

      {/* Runs handleSubmit when submitted and turns off browser popups so the server can send back clear error messages instead */}
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {/* Main transaction fields: title, type, amount, date, category, and payment method */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-slate-400 mb-1">Title</label>
            <input
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g. Tesco Weekly Shop"
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-sm focus:outline-none focus:border-sky-500"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Type</label>
            <select
              value={type}
              onChange={(event) => handleTypeChange(event.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-sm focus:outline-none focus:border-sky-500"
            >
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Amount (€)
            </label>
            {/* step="0.01" lets the user type cents/decimals instead of whole numbers only */}
            <input
              type="number"
              step="0.01"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="0.00"
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-sm focus:outline-none focus:border-sky-500"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Date</label>
            <input
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-sm focus:outline-none focus:border-sky-500"
            />
          </div>

          {/* Category dropdown that only lists categories matching the chosen type */}
          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Category
            </label>
            <select
              value={categoryId}
              onChange={(event) => setCategoryId(event.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-sm focus:outline-none focus:border-sky-500"
            >
              <option value="">Select a category...</option>
              {/* build one dropdown option per matching category using its database _id */}
              {filteredCategories.map((category) => (
                <option key={category._id} value={category._id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Payment Method
            </label>
            <select
              value={paymentMethod}
              onChange={(event) => setPaymentMethod(event.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-sm focus:outline-none focus:border-sky-500"
            >
              <option value="card">Card</option>
              <option value="cash">Cash</option>
              <option value="bank_transfer">Bank Transfer</option>
              <option value="other">Other</option>
            </select>
          </div>
        </div>

        {/* Optional fields for comma-separated tags and extra notes */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Tags (optional, comma-separated)
            </label>
            <input
              type="text"
              value={tagsInput}
              onChange={(event) => setTagsInput(event.target.value)}
              placeholder="e.g. groceries, weekly"
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-sm focus:outline-none focus:border-sky-500"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Notes (optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Extra details..."
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-sm focus:outline-none focus:border-sky-500"
            />
          </div>
        </div>

        {/* Optional split items section where the user can add, edit, or remove individual item breakdowns */}
        <div className="pt-2 border-t border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400">
              Split Items (optional — total cannot exceed transaction amount)
            </span>
            {/* type="button" stops this button from accidentally submitting the whole form when clicked */}
            <button
              type="button"
              onClick={addSplitItem}
              className="text-xs px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-400 transition"
            >
              + Add Split Item
            </button>
          </div>

          {/* Shows a row with a label box, amount box, and remove button for each split item */}
          {splitItems.map((item, index) => (
            <div key={index} className="flex gap-2 items-center">
              <input
                type="text"
                value={item.label}
                onChange={(event) =>
                  updateSplitItem(index, "label", event.target.value)
                }
                placeholder="Item label (e.g. Fruit)"
                className="flex-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-sm focus:outline-none focus:border-sky-500"
              />
              <input
                type="number"
                step="0.01"
                value={item.amount}
                onChange={(event) =>
                  updateSplitItem(index, "amount", event.target.value)
                }
                placeholder="€"
                className="w-28 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-sm focus:outline-none focus:border-sky-500"
              />
              <button
                type="button"
                onClick={() => removeSplitItem(index)}
                className="px-3 py-2 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-xs transition"
              >
                Remove
              </button>
            </div>
          ))}
        </div>

        {/* Submit button that disables itself and changes text to "Saving..." while the form is sending */}
        <button
          type="submit"
          disabled={submitting}
          className="px-5 py-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-semibold text-sm transition"
        >
          {submitting ? "Saving..." : "Save Transaction"}
        </button>
      </form>
    </section>
  );
}
