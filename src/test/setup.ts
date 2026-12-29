import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Keep tests deterministic regardless of a developer's local `.env`: the
// offline/no-backend behavior is what the suite asserts.
import.meta.env.VITE_POCKETBASE_URL = "";

afterEach(() => {
  cleanup();
});
