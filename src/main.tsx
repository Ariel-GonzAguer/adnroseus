import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import { ServiceWorkerRegister } from "./ui/ServiceWorkerRegister.tsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
    {/* Production-only; renders nothing in dev and where SW is unsupported. */}
    <ServiceWorkerRegister />
  </StrictMode>,
);
