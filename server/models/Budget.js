import mongoose from "mongoose";

// Defines the structure and validation rules for a monthly budget saved in MongoDB
const budgetSchema = new mongoose.Schema(
  {
    // Links this budget to an existing category in the Category collection
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category", // tells Mongoose which model this ID points to so we can populate its details
      required: [true, "Category is required for a budget."],
    },
    // Stores the month this budget applies to and checks that it matches YYYY-MM format
    month: {
      type: String,
      required: [true, "Budget month is required (YYYY-MM)."],
      match: [
        /^\d{4}-(0[1-9]|1[0-2])$/, // regex requiring 4 digits for the year, a dash, and a month from 01 to 12
        "Month must follow YYYY-MM format (e.g. 2026-12).",
      ],
    },
    // The maximum spending amount allowed for this category in that month (at least €1)
    limitAmount: {
      type: Number,
      required: [true, "Budget limit amount is required."],
      min: [1, "Budget limit must be at least €1."],
    },
    // Percentage of the budget spent before showing a warning, defaulting to 80%
    alertThresholdPercent: {
      type: Number,
      default: 80,
      min: [1, "Alert threshold must be at least 1%."],
      max: [100, "Alert threshold cannot exceed 100%."],
    },
    // Optional short note about the budget, trimmed of extra spaces and capped at 200 characters
    notes: {
      type: String,
      trim: true, // automatically strips leading and trailing spaces before saving
      maxlength: [200, "Notes cannot exceed 200 characters."],
      default: "",
    },
  },
  { timestamps: true } // automatically adds createdAt and updatedAt dates to every budget
);

// Stops duplicate budgets from being created for the same category in the same month
budgetSchema.index({ categoryId: 1, month: 1 }, { unique: true });

// Turns the schema into the Budget model so other files can create, read, update, and delete budgets
export const Budget = mongoose.model("Budget", budgetSchema);
