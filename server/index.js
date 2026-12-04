import "dotenv/config"; //first so it loads first. This is will pull my mongodb conneciton string from the env so it can stay ignored and not be hardcoded in the project. Important security measure. Mongo_URI= becomes process.env.MONGODB_URI in the code below
import express from "express"; //Import the express framework for node.js for server handling and routing runs on backend and handles the API requests and responses
import cors from "cors"; //Huge helper for local developement to avoid Cross origin Resouce Sharing (CORS) issues
import mongoose from "mongoose"; //mongoose import for data strucutre
import { Category } from "./models/Category.js"; //ES6 importer for node.js (defined in package.json)
import { Transaction } from "./models/Transaction.js"; //same as above for transactions

const app = express(); // decares the api apps for express
const PORT = process.env.PORT || 5000; //decarles the 5000 port

app.use(cors()); //runs cors first to avoid cross origin resource sharing
app.use(express.json()); // parse incoming json from frontend into req.body so backend can read it
//here req.body is a js object that will hold the data from api post or put requests. express.json() is used because over HTTP data doesnt arrive as javascript objects its just raw text
// app.use(express.json()) basically says "app whenever data is in JSON format parse into JS object adn attach it to req.body"

// checks the health of our express API (returns okay if connected, checks with mongoose from database connection creatres a time stamp every time as its in the function)
app.get("/api/health", (req, res) => { // registerins a http get on /api/health on express app 
  // (req, res) => {} is a route handler call back. req will hold the request details and res is for sending the response back 
  res.json({ // converts the js object into json as the js object cant respond over http. we use json as its human readable and light weight
    status: "ok", // hardcoded response if req gets the res back we know its ok 
    dbConnected: mongoose.connection.readyState === 1, // boolean check: if mongo returns 1 and only 1 its okay anything else and mongodb is not connected
    timestamp: new Date().toISOString(), // save a timestamp on request in form of 2026-12-04T12:51:58.000Z which is iso 8601 universally used and timezone safe (zulu time )
  });
});

// GET all categories from MongoDB, sorted first by type (expense/income) and then alphabetically by name
app.get("/api/categories", async (req, res) => {
  // async arrow function: (params) => { body } is shorthand for function(params) { body }; async lets us use await for DB queries
  try {
    // try/catch lets us handle database errors without crashing the server
    const categories = await Category.find().sort({ type: 1, name: 1 }); // .find() with no filter returns every document; .sort(1) sorts A-Z
    res.json(categories); // sends the array back as JSON with a 200 OK status
  } catch (err) {
    // runs if anything inside try fails
    res.status(500).json({ error: err.message }); // 500 = unexpected server/database error
  } // closes try/catch
}); // closes GET /api/categories

// POST a new category (Mongoose automatically runs our schema validations before saving)
app.post("/api/categories", async (req, res) => {
  // defines a POST route for creating a new category
  try {
    // wrap DB write in try/catch
    const category = await Category.create(req.body); // takes the JSON from req.body and inserts a new Category document into MongoDB
    res.status(201).json(category); // 201 = Created (standard HTTP status when a new record is saved)
  } catch (err) {
    // catches validation or duplicate-key errors
    // ValidationError = failed schema rules (e.g. missing name); 11000 = MongoDB duplicate key (e.g. same name+type already exists)
    if (err.name === "ValidationError" || err.code === 11000) {
      // checks if the client sent bad or duplicate data
      return res.status(400).json({ error: err.message }); // 400 = Bad Request (return stops the function here)
    } // closes the if block
    res.status(500).json({ error: err.message }); // fallback 500 error for anything else
  } // closes try/catch
}); // closes POST /api/categories

// GET all transactions, using .populate() to swap the categoryId for the actual Category's name, type, and color
app.get("/api/transactions", async (req, res) => {
  // defines a GET route for fetching all transactions
  try {
    // wrap DB read in try/catch
    const transactions = await Transaction.find() // queries all documents in the transactions collection
      .populate("categoryId", "name type color") // pulls only name, type, and color from the linked Category document
      .sort({ date: -1 }); // -1 = descending, so newest transactions appear first
    res.json(transactions); // sends the populated transactions array back as JSON
  } catch (err) {
    // catches any DB read error
    res.status(500).json({ error: err.message }); // sends 500 Internal Server Error
  } // closes try/catch
}); // closes GET /api/transactions

// POST a new transaction to MongoDB
app.post("/api/transactions", async (req, res) => {
  // defines a POST route for creating a transaction
  try {
    // wrap DB write in try/catch
    const created = await Transaction.create(req.body); // validates & saves the transaction
    const populated = await created.populate("categoryId", "name type color"); // attaches category details so the frontend can display them right away
    res.status(201).json(populated); // returns 201 Created with the full populated transaction
  } catch (err) {
    // catches validation or bad-ID errors
    // CastError happens if an invalid MongoDB ObjectId is passed for categoryId
    if (err.name === "ValidationError" || err.name === "CastError") {
      // checks if the client sent invalid fields or a malformed ID
      return res.status(400).json({ error: err.message }); // returns 400 Bad Request with the exact Mongoose error
    } // closes the if block
    res.status(500).json({ error: err.message }); // fallback 500 error
  } // closes try/catch
}); // closes POST /api/transactions

// DELETE a transaction by its MongoDB _id (the :id in the URL is read via req.params.id)
app.delete("/api/transactions/:id", async (req, res) => {
  // :id is a URL parameter (e.g. /api/transactions/123)
  try {
    // wrap DB delete in try/catch
    const deleted = await Transaction.findByIdAndDelete(req.params.id); // finds the document by _id and deletes it in one step
    if (!deleted) {
      // if deleted is null, no document with that ID existed
      return res.status(404).json({ error: "Transaction not found." }); // 404 = Not Found
    } // closes the if block
    res.json({ deleted: true, id: req.params.id }); // confirms deletion and returns the deleted ID
  } catch (err) {
    // catches malformed ObjectId errors
    res.status(400).json({ error: err.message }); // e.g. invalid ID format in the URL
  } // closes try/catch
}); // closes DELETE /api/transactions/:id

// Connect to MongoDB Atlas first, and only start listening for HTTP requests once the database is ready
async function start() {
  // async startup function so we can await the database connection
  if (!process.env.MONGODB_URI) {
    // checks that the connection string exists in server/.env
    console.error("Missing MONGODB_URI in server/.env"); // logs a clear error to the terminal
    process.exit(1); // stop the app immediately if no DB connection string is configured
  } // closes the if block

  await mongoose.connect(process.env.MONGODB_URI); // opens the connection to MongoDB Atlas
  console.log("Connected to MongoDB"); // confirms in the terminal that the DB connection succeeded

  app.listen(PORT, () => {
    // tells Express to start listening for incoming HTTP requests on PORT
    console.log(`Server running on http://localhost:${PORT}`); // logs the local URL so you know it's ready
  }); // closes app.listen
} // closes start()

start(); // calls the startup function when the file runs
