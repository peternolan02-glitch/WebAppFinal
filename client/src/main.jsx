import React from "react"; 
import ReactDOM from "react-dom/client"; 
import App from "./App.jsx";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render( //this is the main entry point for the react app, it renders the App component into the root div in the index.html file
  <React.StrictMode> //Strict mode is a tool for highlihting potential problems in an application, it activates addititoal checks and warnings for its descendants
    <App /> //this is the main component of the react app, it contains
  </React.StrictMode>
);
