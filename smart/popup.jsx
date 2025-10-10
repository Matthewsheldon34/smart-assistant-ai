import React from "react";
import ReactDOM from "react-dom/client";
import Front from "./Front.jsx";
import "./Front.css";

const rootElement = document.getElementById("root");
if(rootElement){
  ReactDOM.createRoot(rootElement).render(<React.StrictMode><Front /></React.StrictMode>);
} else console.error("#root element not found");
