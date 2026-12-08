import React from "react"; 
import ReactDOM from "react-dom/client"; 
import App from "./App.jsx";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render( //this is the main entry point for the react app, it renders the App component into the root div in the index.html file
  <React.StrictMode> 
    <App />
  </React.StrictMode>
);
