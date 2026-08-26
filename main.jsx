import React from "react";
import { createRoot } from "react-dom/client";
import EconomicModel from "./EconomicModel.jsx";
import "./styles.css";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <EconomicModel />
  </React.StrictMode>
);
