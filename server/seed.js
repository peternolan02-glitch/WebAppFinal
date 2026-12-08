import "dotenv/config"; // Load environment variables (MONGODB_URI) from server/.env
import mongoose from "mongoose"; // Mongoose ODM for connecting to MongoDB Atlas
import { Category } from "./models/Category.js"; // Category Mongoose model
import { Transaction } from "./models/Transaction.js"; // Transaction Mongoose model

//Throught this we use await so as all of this is over internet we need and can take a moment each process will wait for the previous one to finish before moving on.
//this will avoid functions like inserMany running before deleteMany

// Sample categories (both income and expense) to populate the database
const sampleCategories = [
  { name: "Salary", type: "income", color: "#10b981", subcategories: ["Monthly Pay", "Bonus"] },
  { name: "Freelance", type: "income", color: "#06b6d4", subcategories: ["Web Dev", "Consulting"] },
  { name: "Groceries", type: "expense", color: "#f59e0b", subcategories: ["Supermarket", "Bakery"] },
  { name: "Rent", type: "expense", color: "#ef4444", subcategories: ["Apartment"] },
  { name: "Transport", type: "expense", color: "#3b82f6", subcategories: ["Bus", "Train", "Fuel"] },
  { name: "Entertainment", type: "expense", color: "#8b5cf6", subcategories: ["Cinema", "Streaming"] },
];

async function seedDatabase() {
  try {
    // Stop if mongo uri is not in env (run first so it doesnt try to connec to non-existent db)
    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI is missing in server/.env");
    }

    // Connect to MongoDB Atlas
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("Connected to MongoDB Atlas for seeding...");

    // Clear existing documents first so re-running the seeder never creates duplicates
    //this will be run everytime the server is started, so we always have a clean slate for testing
    await Transaction.deleteMany({});
    await Category.deleteMany({});

    // Insert all sample categories in one batch
    const createdCategories = await Category.insertMany(sampleCategories);

    // Build a lookup map { "Category Name": ObjectId } so transactions can reference categoryId
    // This is necessary because we need to reference the _id of the categories in the transactions
    const catMap = {}; //emtpy object to hold mapping
    for (const cat of createdCategories) { //loop through for every category in the created categories array
      catMap[cat.name] = cat._id; // ues the category name as the key and the object id as the value
      //catMap will look like { "Salary": ObjectId("..."), "Freelance": ObjectId("..."), ... }
    }

    // Sample transactions linked to the created categories, including tags and splitItems (fields match the Transaction schema)
    const sampleTransactions = [
      {
        title: "December Salary",
        type: "income",
        amount: 2800,
        categoryId: catMap["Salary"],
        paymentMethod: "bank_transfer",
        date: new Date("2026-12-01"),
        tags: ["work", "monthly"],
      },
      {
        title: "Portfolio Website Project",
        type: "income",
        amount: 450,
        categoryId: catMap["Freelance"],
        paymentMethod: "bank_transfer",
        date: new Date("2026-12-03"),
        tags: ["freelance", "web"],
      },
      {
        title: "Monthly Rent",
        type: "expense",
        amount: 950,
        categoryId: catMap["Rent"],
        paymentMethod: "bank_transfer",
        date: new Date("2026-12-01"),
        tags: ["housing", "fixed"],
      },
      {
        title: "Tesco Weekly Shop",
        type: "expense",
        amount: 85,
        categoryId: catMap["Groceries"],
        paymentMethod: "card",
        date: new Date("2026-12-04"),
        tags: ["food", "household"],
        splitItems: [
          { label: "Fresh Food", amount: 60 },
          { label: "Cleaning Supplies", amount: 25 },
        ],
      },
      {
        title: "Leap Card Top-up",
        type: "expense",
        amount: 40,
        categoryId: catMap["Transport"],
        paymentMethod: "card",
        date: new Date("2026-12-05"),
        tags: ["commute"],
      },
      {
        title: "Cinema & Snacks",
        type: "expense",
        amount: 32,
        categoryId: catMap["Entertainment"],
        paymentMethod: "cash",
        date: new Date("2026-12-06"),
        tags: ["weekend", "social"],
        splitItems: [
          { label: "Tickets", amount: 20 },
          { label: "Popcorn & Drink", amount: 12 },
        ],
      },
    ];

    // Insert all sample transactions in one batch
    await Transaction.insertMany(sampleTransactions);
    console.log(`Seeded ${createdCategories.length} categories and ${sampleTransactions.length} transactions.`); //log how many were seeded by pulling the length of arrays
  } catch (err) {
    // Log any connection or validation error and mark exit code as failed
    console.error("Seeding failed:", err.message);
    process.exitCode = 1;
  } finally {
    // Always close the MongoDB connection so the script exits cleanly
    await mongoose.disconnect();
    console.log("Disconnected from MongoDB.");
  }
}

// Run the seeder function
seedDatabase();
