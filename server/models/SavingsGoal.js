import mongoose from "mongoose";

// Defines the structure and validation rules for a savings goal saved in MongoDB
const savingsGoalSchema = new mongoose.Schema(
  {
    // The name of the goal (between 2 and 60 characters, with extra spaces trimmed off)
    name: {
      type: String,
      required: [true, "Goal name is required."],
      trim: true,
      minlength: [2, "Goal name must be at least 2 characters."],
      maxlength: [60, "Goal name cannot exceed 60 characters."],
    },
    // The total amount the user wants to save (must be at least €1)
    targetAmount: {
      type: Number,
      required: [true, "Target amount is required."],
      min: [1, "Target amount must be at least €1."],
    },
    // How much has been saved so far, starting at 0 and never allowed to go below 0
    currentAmount: {
      type: Number,
      default: 0,
      min: [0, "Current amount cannot be negative."],
    },
    // The deadline date the user wants to hit their goal by
    targetDate: {
      type: Date,
      required: [true, "Target date is required."],
    },
    // How important the goal is—only allows "low", "medium", or "high", defaulting to "medium"
    priority: {
      type: String,
      enum: { // enum restricts this field to only the values listed below
        values: ["low", "medium", "high"],
        message: "Priority must be low, medium, or high.",
      },
      default: "medium",
    },
    // Tracks whether the goal is still active, completed, or paused, starting as "active"
    status: {
      type: String,
      enum: {
        values: ["active", "completed", "paused"],
        message: "Status must be active, completed, or paused.",
      },
      default: "active",
    },
    // List of individual deposits saved right inside this goal (each with an amount, date, and optional note)
    contributions: [
      {
        amount: {
          type: Number,
          required: [true, "Contribution amount is required."],
          min: [0.01, "Contribution must be at least €0.01."],
        },
        date: {
          type: Date,
          default: Date.now, // passes the function itself so MongoDB grabs the exact time each deposit is added
        },
        note: {
          type: String,
          trim: true,
          maxlength: [100, "Note cannot exceed 100 characters."],
          default: "",
        },
      },
    ],
  },
  { timestamps: true } // automatically adds createdAt and updatedAt dates to every goal
);

// Runs right before Mongoose validates a goal and automatically switches its status to "completed" if the saved amount hits or passes the target
savingsGoalSchema.pre("validate", function () { // uses a regular function instead of an arrow function so "this" points to the goal being saved
  if (this.currentAmount >= this.targetAmount) {
    this.status = "completed";
  }
});

// Turns the schema into the SavingsGoal model so other files can create, read, update, and delete savings goals
export const SavingsGoal = mongoose.model("SavingsGoal", savingsGoalSchema);
