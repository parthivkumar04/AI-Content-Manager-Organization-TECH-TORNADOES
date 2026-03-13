import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import ErrorBoundary from "./components/ErrorBoundary";
import "./index.css";

console.log('[main.jsx] 🚀 Starting application...');

const rootElement = document.getElementById("root");
if (!rootElement) {
  console.error('[main.jsx] ❌ Root element not found!');
  throw new Error('Root element not found');
}

console.log('[main.jsx] ✅ Root element found, rendering app...');

createRoot(rootElement).render(
  <ErrorBoundary>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </ErrorBoundary>
);

console.log('[main.jsx] ✅ App rendered successfully');