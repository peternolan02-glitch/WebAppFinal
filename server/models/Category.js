import mongoose from "mongoose"; //import the mongoose library for mongoDB interactions and connecting to the database


// This is the Schema (blueprint) for the Category model, this defines the structure of the documents that will be stored in the "categories" collection in MongoDB. It includes fields for name, type, color, and subcategories, along with their respective validations and constraints.
// the schema uses ES6 Modules (import/export) as it was defined in the package.json file with "type": "module" which allows us to use import/export instead of require/moduele.exports (commonJS)

const categorySchema = new mongoose.Schema( // defining the new Schema for the category model with the following fields and there specific validations
  {
    name: {
      // defining the name field for the cat the "name" field is a string that is required
      type: String,
      required: [true, "Category name is required."], //display message
      trim: true, //removes any leading or trailiing spaces
      minlength: [2, "Category name must be at least 2 characters."], //required mininmum length
      maxlength: [40, "Category name cannot exceed 40 characters."], //required max length
    },
    type: {
      // defining the type field as category type
      type: String, //type is a string that is also required
      required: [true, "Category type is required."], //placeholder message
      enum: {
        //enum is used here to specifiy the allowed values from the type field
        values: ["income", "expense"], //allowed values from the type field so it can only be either income or expneses
        message: "Type must be either income or expense.", //error for incorrect values
      },
    },
    color: { // we usual this for visual representaiton
      // we need this because we want to assign a color to each category for better visual representation
      type: String, //the colour field is a string because it will be hex
      default: "#6366F1", //just sets a default colour 
      match: [ // this will validate the colour field to ensure it is a valid hex code
        /^#[0-9A-Fa-f]{6}$/, //regex to validate the hex /^#[0-9A-Fa-f]{6}$/ means it must start with a # followed by 6 characters that can be numbers or letters from A-F (case insensitive)
        "Color must be a 6-digit hex code (e.g. #6366F1).", //this is a placeholder error message
      ],
    },
    subcategories: { // this is for a array list of subcategories that belonng to the main categort
      type: [String], //this is for the array to declare that it is an arroy of strings
      default: [], //this is set to an empty array by default
    },
  },
  { timestamps: true }, //this will add a createdAt and updatedAt field to are schema this comes from mongoose 
);

// Prevent duplicate category names within the same type by creating a compounding index sp we pair the name and type together unique makes it a identifier
categorySchema.index({ name: 1, type: 1 }, { unique: true });

export const Category = mongoose.model("Category", categorySchema); //This is ES6 module syntax for exporting the Category model, which is created using the mongoose.model() method. the first term in the brackets "category" is the name and the second term is the schema we created above. this will allow for CRUD operations on the mongo database
