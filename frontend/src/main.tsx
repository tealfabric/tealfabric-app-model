import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { captureHashRouteOnLoad } from "./lib/hashRoute";
import "./styles/globals.css";

captureHashRouteOnLoad();

const rootEl = document.getElementById("app-model-root");
if (!rootEl) {
  throw new Error("Missing #app-model-root");
}

createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>
);
