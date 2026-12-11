import "dotenv/config"; //first so it loads first. This is will pull my mongodb conneciton string from the env so it can stay ignored and not be hardcoded in the project. Important security measure. Mongo_URI= becomes process.env.MONGODB_URI in the code below
import express from "express"; //Import the express framework for node.js for server handling and routing runs on backend and handles the API requests and responses
import cors from "cors"; //Huge helper for local developement to avoid Cross origin Resouce Sharing (CORS) issues
import mongoose from "mongoose"; //mongoose import for data strucutre
import path from "path"; // Built-in Node module for building cross-platform file paths
import fs from "fs"; // Built-in Node module for checking if client/dist exists
import { fileURLToPath } from "url"; // Needed to get __dirname when using ES6 modules
import { Category } from "./models/Category.js"; //ES6 importer for node.js (defined in package.json)
import { Transaction } from "./models/Transaction.js"; //same as above for transactions
import { Budget } from "./models/Budget.js"; // Budget model for monthly category spending limits
import { SavingsGoal } from "./models/SavingsGoal.js"; // SavingsGoal model for tracking savings targets and deposits

const app = express(); // decares the api apps for express
const PORT = process.env.PORT || 5000; //decarles the 5000 port

app.use(cors()); //runs cors first to avoid cross origin resource sharing
app.use(express.json()); // parse incoming json from frontend into req.body so backend can read it
//here req.body is a js object that will hold the data from api post or put requests. express.json() is used because over HTTP data doesnt arrive as javascript objects its just raw text
// app.use(express.json()) basically says "app whenever data is in JSON format parse into JS object adn attach it to req.body"

// checks the health of our express API (returns okay if connected, checks with mongoose from database connection creatres a time stamp every time as its in the function)
app.get("/api/health", (req, res) => {
  // registerins a http get on /api/health on express app
  // (req, res) => {} is a route handler call back. req will hold the request details and res is for sending the response back
  res.json({
    // converts the js object into json as the js object cant respond over http. we use json as its human readable and light weight
    status: "ok", // hardcoded response if req gets the res back we know its ok
    dbConnected: mongoose.connection.readyState === 1, // boolean check: if mongo returns 1 and only 1 its okay anything else and mongodb is not connected
    timestamp: new Date().toISOString(), // save a timestamp on request in form of 2026-12-04T12:51:58.000Z which is iso 8601 universally used and timezone safe (zulu time )
  });
});

// GET all categories from MongoDB, sorted first by type (expense/income) and then alphabetically by name
app.get("/api/categories", async (req, res) => {
  //GET is for fetching data and "/api/categories", is url path, async allows this to run while we wait for mongo to respond
  try {
    //try and catch lets us fix errors without server crash
    const categories = await Category.find().sort({ type: 1, name: 1 }); // local var categories returns every doc in collection as find() has empty brackets we then sort by type is sorted alphabetically and name is the same but is used to break ties
    res.json(categories); // returns the categories (js array) as json over https; this is reparsed into javascript by response.json
  } catch (err) {
    //runs if anyting in try fails err is the object js uses
    res.status(500).json({ error: err.message }); // sets the http stats to 500 (server error) tells the frontend the issues. the js object is sent as json and returns the err.message
  }
});

// POST a new category (Mongoose automatically runs our schema validations before saving)
app.post("/api/categories", async (req, res) => {
  // defines a POST route for creating a new category
  try {
    // wrap DB POST in try/catch so we can try make a new category and not crash the server
    const category = await Category.create(req.body); // takes the JSON from req.body and inserts a new Category document into MongoDB
    res.status(201).json(category); // 201 = Created (standard HTTP status when a new record is saved) and we are returning the category(req.body info)
  } catch (err) {
    // catches validation or duplicate-key errors
    // ValidationError = failed schema rules (e.g. missing name); 11000 = specific MongoDB duplicate key error (if the compound index we declared in Category.js already exists)
    if (err.name === "ValidationError" || err.code === 11000) {
      // checks if the client sent bad or duplicate data
      return res.status(400).json({ error: err.message }); // 400 = Bad Request (return stops the function here); failed mongoose validation
    } // closes the if block
    res.status(500).json({ error: err.message }); // fallback 500 error for anything else; 500 is internal server error so catch all
  }
});

// GET all transactions, using .populate() to swap the categoryId for the actual Category's name, type, and color
app.get("/api/transactions", async (req, res) => {
  // defines a GET route for fetching all transactions
  try {
    // wrap DB read in try/catch
    const transactions = await Transaction.find() // local var transacitons with empty find() will query all documents in the transactions collection (await so we wait here for mongo)
      .populate("categoryId", "name type color") // this enriches the get request with the categoryId we declared in Transactions.js and also returns the name type color of all docs found in the open find(). basically returns all data connected to transaction
      .sort({ date: -1 }); // -1 is for descending order so newest transaction first on get return
    res.json(transactions); // sends the populated transactions array back as JSON
  } catch (err) {
    // catches any DB read error
    res.status(500).json({ error: err.message }); // Catch all error for errors
  }
});

// POST a new transaction to MongoDB
app.post("/api/transactions", async (req, res) => {
  // defines a POST route for creating a transaction
  try {
    // wrap DB write in try/catch
    const created = await Transaction.create(req.body); // local var created creates a transaction and pushes it to req.body so it can be further pushed
    const populated = await created.populate("categoryId", "name type color"); // this will generate a raw objectID (created.categoryId) and then populate that id with "categoryId", "name type color"
    res.status(201).json(populated); // returns 201 Created with the full populated transaction
  } catch (err) {
    // catches validation or bad-ID errors
    if (err.name === "ValidationError" || err.name === "CastError") {
      //ValidationError check for inncorrect fields decalred in transaciton.js CastError checks to seee if the Value can be converted or cast to the data tyoe in schema
      return res.status(400).json({ error: err.message }); // returns 400 Bad Request with the exact Mongoose error
    } // closes the if block
    res.status(500).json({ error: err.message }); // fallback 500 error catch all after we check inputs for errors anything else is internal server
  }
});

// DELETE a transaction by its MongoDB _id (the :id in the URL is read via req.params.id)
// When a user makes a new transaction it is assigned a ObjectID.
// Delete request "/api/transactions/:id" will put that ObjectID (_id) into the url :id
// Transaction.findByIdAndDelete asks mongo to delete the document connect to the url :id
// if the id (ObjectId) was valid but no document was connected to it (null) !deleted is true and 404 (no found) is returned
// if the doc gets deleted return (deleted:true) return the id that was deleted
// catch 400 for bad request if above doesnt qualify
app.delete("/api/transactions/:id", async (req, res) => {
  //the URL has the Mongo_id of the item
  try {
    // wrap DB delete in try/catch
    const deleted = await Transaction.findByIdAndDelete(req.params.id); // local var deleted looks for the id in the Transaction.js
    if (!deleted) {
      // if deleted is null, no document with that ID existed
      return res.status(404).json({ error: "Transaction not found." }); // 404 = Not Found
    } // closes the if block
    res.json({ deleted: true, id: req.params.id }); // confirms deletion and returns the deleted ID
  } catch (err) {
    // catches malformed ObjectId errors
    res.status(400).json({ error: err.message }); // e.g. invalid ID format in the URL
  }
});

// GET analytics summary using MongoDB .aggregate()
// Returns totalIncome, totalExpense, netBalance, and expense breakdown byCategory
app.get("/api/analytics/summary", async (req, res) => {
  try { 
    // Sum all transactions grouped by type ("income" vs "expense")
    const totalsByType = await Transaction.aggregate([ // we aggregate on Transactions and open a array of steps below
      { //totalsBYType is (_id:income or expense, total:1500)
        $group: { //$group is a aggregation stage that will group the transaction by type income or expense (_id is the key)
          _id: "$type", //the "$type" means read the type field from each transaction and group by it. _id is so one id for income and one for expense
          total: { $sum: "$amount" }, // total is a new field that will hold the $sum of the amount field for each group (income or expense) defined by there assigned _id
        },
      },
    ]);

    let totalIncome = 0; //decalering a local variable before the for loop so it can be used outside the loop and avoid error if its empty
    let totalExpense = 0; 
    //row._id is expense or income, row.total is the total amount both type and total declared above
    for (const row of totalsByType) { // for every row in totalsByType (decarled above) we will check if the row._id if its income or expense adn then assign the total._id to the local var totalIncome or totalExpense
      if (row._id === "income") totalIncome = row.total; // if the row._id is the 
      if (row._id === "expense") totalExpense = row.total;
    }
    const netBalance = totalIncome - totalExpense; // netBalance is the difference between a users income and users expense 

    //  Expense breakdown by category using $match -> $group -> $lookup -> $unwind -> $project -> $sort
    const byCategory = await Transaction.aggregate([ //local  var byCategory is an array of steps to get expense by category
      { $match: { type: "expense" } }, // keep only expense transactions decared by the field in
      {
        $group: { //group info below
          _id: "$categoryId", //group tranactioinis by _id and call it categoryID 
          total: { $sum: "$amount" }, //total is a new field that uses the operator $sum to sum the field in transaction under amount
          count: { $sum: 1 }, // count is a new field that uses the $sum operator to count the number of transactions by adding 1 for each transaction in the group
        },
      },
      {
        $lookup: { //$lookup is a aggregation stage that allows us to join data from a different colleciton si in this case we are joining the category collection
          from: "categories", // MongoDB collection name for Category model
          localField: "_id", // Pulls the _id we defined abovew in $group which is the categoryID from the transacrtion collection (line 35)
          foreignField: "_id", //Pulls the _id from the categories collection (defined in the Catgory.js) this is generated by mongoDB automatically when a new doc is created
          as: "category", //this is the name for the new field that will hold the joined data from the categories collection.
        },
      },
      {
        $unwind: { // $unwind is a aggregation stage that takes an array field and deconstructs it into a document for all elements of the array
          path: "$category", // this is the field we want to unwind (tge bew local field made in $lookup)
          preserveNullAndEmptyArrays: true, // keep row even if category is missing
        },
      },
      {
        $project: { // $project is the aggregatioin stage that will allow us to shape the output document and include or exclude specific fields
          _id: 0, //we want to exclude the _id field from the output because we are going to use the categoryId as the unique identifier
          categoryId: "$_id", //we want to include the categoryId field in the output and we are going to use the _id field from the $group stage 
          name: { $ifNull: ["$category.name", "Uncategorized"] }, //we want to include the name field but but if its null we want "uncategorized"
          color: { $ifNull: ["$category.color", "#ffffff"] }, // we want to include the colour but if its null we wabt a default
          total: 1, // include the total
          count: 1, // include the count
        },
      },
      { $sort: { total: -1 } }, // highest spending category first
    ]);

    res.json({ // returns the information as a json object to the frontend
      totalIncome,
      totalExpense,
      netBalance,
      byCategory,
    });
  } catch (err) { // catch all error if the above fails
    res.status(500).json({ error: err.message });
  }
});

// GET all budgets enriched with actual spending for each category/month
app.get("/api/budgets", async (req, res) => {
  try {
    // Load all budgets and populate their linked category name and color
    const budgets = await Budget.find()
      .populate("categoryId", "name type color")
      .sort({ month: -1, createdAt: -1 });

    // Group expense transactions by categoryId + YYYY-MM month to calculate actual spent amounts
    const spendingByCategoryMonth = await Transaction.aggregate([
      { $match: { type: "expense" } },
      {
        $group: {
          _id: {
            categoryId: "$categoryId",
            month: { $dateToString: { format: "%Y-%m", date: "$date" } },
          },
          spent: { $sum: "$amount" },
        },
      },
    ]);

    // Build a quick lookup map keyed by "categoryId_YYYY-MM"
    const spentLookup = {};
    for (const row of spendingByCategoryMonth) {
      const key = `${row._id.categoryId}_${row._id.month}`;
      spentLookup[key] = row.spent;
    }

    // Attach spent, remaining, percentUsed, and alert status to each budget
    const enrichedBudgets = budgets.map((budget) => {
      const categoryIdString = budget.categoryId?._id?.toString() || "";
      const spent = spentLookup[`${categoryIdString}_${budget.month}`] || 0;
      const remaining = budget.limitAmount - spent;
      const percentUsed = Math.round((spent / budget.limitAmount) * 100);

      let status = "on-track";
      if (spent > budget.limitAmount) {
        status = "exceeded";
      } else if (percentUsed >= budget.alertThresholdPercent) {
        status = "warning";
      }

      return {
        ...budget.toObject(),
        spent,
        remaining,
        percentUsed,
        status,
      };
    });

    res.json(enrichedBudgets);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST a new monthly budget (rejects invalid fields or duplicate category + month)
app.post("/api/budgets", async (req, res) => {
  try {
    const created = await Budget.create(req.body);
    const populated = await created.populate("categoryId", "name type color");
    res.status(201).json(populated);
  } catch (err) {
    if (err.name === "ValidationError" || err.name === "CastError") {
      return res.status(400).json({ error: err.message });
    }
    if (err.code === 11000) {
      return res
        .status(400)
        .json({ error: "A budget already exists for that category and month." });
    }
    res.status(500).json({ error: err.message });
  }
});

// DELETE a budget by its MongoDB _id
app.delete("/api/budgets/:id", async (req, res) => {
  try {
    const deleted = await Budget.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: "Budget not found." });
    }
    res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// GET all savings goals sorted with the soonest target date first
app.get("/api/savings-goals", async (req, res) => {
  try {
    const goals = await SavingsGoal.find().sort({ targetDate: 1 });
    res.json(goals);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST a new savings goal
app.post("/api/savings-goals", async (req, res) => {
  try {
    const created = await SavingsGoal.create(req.body);
    res.status(201).json(created);
  } catch (err) {
    if (err.name === "ValidationError" || err.name === "CastError") {
      return res.status(400).json({ error: err.message });
    }
    res.status(500).json({ error: err.message });
  }
});

// POST a contribution towards an existing savings goal (updates total and logs deposit)
app.post("/api/savings-goals/:id/contribute", async (req, res) => {
  try {
    const contributionAmount = Number(req.body.amount);
    if (!contributionAmount || contributionAmount <= 0) {
      return res
        .status(400)
        .json({ error: "Contribution amount must be greater than €0." });
    }

    const goal = await SavingsGoal.findById(req.params.id);
    if (!goal) {
      return res.status(404).json({ error: "Savings goal not found." });
    }

    // Push into embedded contributions log and increment currentAmount
    goal.contributions.push({
      amount: contributionAmount,
      note: req.body.note || "",
    });
    goal.currentAmount += contributionAmount;

    // save() triggers the pre("validate") hook to auto-mark status as "completed" if target is reached
    await goal.save();
    res.json(goal);
  } catch (err) {
    if (err.name === "ValidationError" || err.name === "CastError") {
      return res.status(400).json({ error: err.message });
    }
    res.status(500).json({ error: err.message });
  }
});

// DELETE a savings goal by its MongoDB _id
app.delete("/api/savings-goals/:id", async (req, res) => {
  try {
    const deleted = await SavingsGoal.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: "Savings goal not found." });
    }
    res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Serve the built React frontend (client/dist) in production from the same Express server
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientDistPath = path.resolve(__dirname, "../client/dist");

if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));

  // Send index.html for any non-API route so the React SPA loads cleanly
  app.get("*", (req, res) => {
    res.sendFile(path.join(clientDistPath, "index.html"));
  });
}

// Connect to MongoDB Atlas first, and only start listening for HTTP requests once the database is ready
async function start() {
  if (!process.env.MONGODB_URI) {
    //checks if the link is in the env; reads "if the uri is not in the env"
    console.error("Missing MONGODB_URI in server/.env"); // error message it throws
    process.exit(1); // stop the app and outputs 1
  }

  await mongoose.connect(process.env.MONGODB_URI); // opens the connection to MongoDB Atlas; will wait for it
  console.log("Connected to FinPulse_MongoDB"); // confirm message on connection

  app.listen(PORT, () => {
    // () shorthand for function () no inputs for funciton
    // tells node/express to claim the port in the env
    // tells Express to start listening for incoming HTTP requests on PORT =>
    console.log(`Server running on http://localhost:${PORT}`); // logs the local URL so you know it's ready
  }); // closes app.listen
} // closes start()

start(); // calls the startup function when the file runs
