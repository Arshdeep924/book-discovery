import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";

// Add localStorage-based window.storage if not already defined
if (!window.storage) {
  window.storage = {
    get: async (key) => {
      const v = localStorage.getItem(key);
      return v ? { value: v } : null;
    },
    set: async (key, val) => {
      localStorage.setItem(key, val);
      return true;
    },
  };
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
