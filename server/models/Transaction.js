import mongoose from "mongoose"; //this is for data modeling given that Mongodb is schemaless  it will happily allow us to save negative numbers or typos. this will sit between express and mongodb for strucutre and saftey
//Mongoose is allowing us to have defined required fields and min and maxs figures als enums

const transactionSchema = new mongoose.Schema( //Similar to the category schema, this will define the strucutre of the transactions documents that are going to be stored on the MOngoDB database.
  {
    title: {
      //title of the transactions
      type: String, // the transaciton title is stroed as a string
      required: [true, "Transaction title is required."], // it is required and if not provided it will displat the message
      trim: true, // tim white space or leading and trialing spaces
      minlength: [2, "Title must be at least 2 characters."], //name minimum length is 2 characters and if not met it will display the message
      maxlength: [100, "Title cannot exceed 100 characters."], // name max length
    },
    type: {
      // type or transaciction
      type: String, //stored as string
      required: [true, "Transaction type is required."], //required
      enum: {
        //enum is used to speciify thr allowed strings or values entered (income, expense)
        values: ["income", "expense"], // the enum values
        message: "Type must be income or expense.", // error message if enum string is not met
      },
    },
    amount: {
      // transaciot amount
      type: Number, // stored as a number (10.50, 100)
      required: [true, "Amount is required."], //required field error message
      min: [0.01, "Amount must be at least €0.01."], //minimum amount is 0.01 and has error emssage for min
    },
    date: {
      // transacion date
      type: Date, // stored as date (yyyy-mm-dd)
      default: Date.now, //not required field so will just default to the current date date.now in js normally needs () mongoose is being told to call this fresh everytime a new doc is created
    },
    categoryId: { //This holds a copy of the category ID
      //jere we cam see the category id in refrence to the category model (defined in the category.js file) We said the ID was the type of mongoose.Schema.Types.ObjectId which is a special type in mongoose that is used to store the unique identifier for documents in a collection. The ref: 'Category' part tells Mongoose that this field is a reference to the Category model, allowing us to populate this field with the actual category document when querying transactions. This is useful for establishing relationships between different collections in MongoDB.
      type: mongoose.Schema.Types.ObjectId, // this is a special type in mongoose that we can use to storge unique IDs for documents in collection
      ref: "Category", // are refrence is to the categoty model which is defined in the category.js file at line 47 (this is the benefit and ease of using es6 modules)
      required: [true, "Category is required."], //decalres required field
    },
    paymentMethod: {
      //the payment method of the transaciton
      type: String, //stored string (we list them below in the enum)
      enum: ["card", "cash", "bank_transfer", "other"], // enum specifiec strings
      default: "card", // not required field so we have a default to card (can be changed to other for more clearity)
    },
    notes: {
      // any additonal notes for the transaction (optional field)
      type: String, // stored as string as the entry is optioanl notes
      trim: true, //trim extra space
      maxlength: [200, "Notes cannot exceed 200 characters."], //cut length to 200 as its just notes
      default: "", //as its not required we cab set deadult to empty
    },

    tags: [
      // "[]" tells mongoose anything in the {} is a array
      // tags are user defined so "holiday", "household","weekend" and if its not added it will be blank (not requrired)
      {
        type: String,
        trim: true,
      },
    ],
    splitItems: [
      // this array is not required although if a user chooese to split items both label and amount must be filled no {label: "food"} and no amount
      {
        label: {
          type: String,
          required: [true, "Split item label is required."],
          trim: true,
        },
        amount: {
          type: Number,
          required: [true, "Split item amount is required."],
          min: [0.01, "Split item amount must be greater than 0."],
        },
      },
    ],
  },
  { timestamps: true }, //set timestamsps to true so when we create a transaction it will automatically add the created and updated date and time (mongoose feature)
);

transactionSchema.pre("validate", function () {
  if (this.splitItems && this.splitItems.length > 0) {
    //checks if split items has any conents or if its empty []
    const splitTotal = this.splitItems.reduce(
      (sum, item) => sum + (item.amount || 0),
      0,
    ); // if the sum of the items matches the item amount or if the sum is 0 or empty
    if (splitTotal > this.amount) {
      // if splitTotal is greater than the amount field then throw error
      this.invalidate(
        //split items is the field we are checking and the error message is the second param
        "splitItems",
        `Split items total (${splitTotal}) cannot exceed transaction amount (${this.amount}).`,
      );
    }
  }
});

export const Transaction = mongoose.model("Transaction", transactionSchema); // ES6 export for so it can be globally accessed in project model name transaction and sche
