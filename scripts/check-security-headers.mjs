/**
 * Verifies that the deployed site sends the security headers the game
 * declares in `public/_headers`. Fails (exit 1) when a required header is
 * missing or has an unexpected value; lists every failure with its reason.
 *
 * Usage:
 *   node scripts/check-security-headers.mjs [baseUrl]
 *   pnpm security:check-headers
 * The base URL defaults to PUBLIC_APP_URL or the production site.
 *
 * @example
 * ```sh
 * node scripts/check-security-headers.mjs https://adnroseus.gatorojolab.com
 * ```
 */
const fallback = "https://adnroseus.gatorojolab.com";
const baseUrl = (process.argv[2] || process.env.PUBLIC_APP_URL || fallback).replace(/\/$/, "");

/** Required headers on the HTML document and their validation rules. */
const requiredHeaders = {
  "content-security-policy": (value) =>
    value.includes("default-src 'self'") &&
    value.includes("frame-ancestors 'self'") &&
    value.includes("object-src 'none'") &&
    value.includes("api-adn.gatorojolab.com"),
  "strict-transport-security": (value) => value.includes("max-age="),
  "x-content-type-options": (value) => value.toLowerCase() === "nosniff",
  "x-frame-options": (value) => value.toUpperCase() === "SAMEORIGIN",
  "referrer-policy": (value) => value.length > 0,
  "permissions-policy": (value) => value.length > 0,
  "cross-origin-opener-policy": (value) => value.toLowerCase() === "same-origin",
  "cross-origin-resource-policy": (value) => value.toLowerCase() === "same-origin",
};

let response = null;
for (let attempt = 1; attempt <= 5; attempt += 1) {
  try {
    response = await fetch(baseUrl, {
      redirect: "follow",
      headers: { Accept: "text/html" },
      signal: AbortSignal.timeout(15_000),
    });
    if (response.ok && response.headers.get("content-security-policy")) break;
  } catch {
    // Network hiccup: retry with backoff before failing.
  }
  await new Promise((resolve) => setTimeout(resolve, attempt * 2_000));
}

if (!response?.ok) {
  console.error(
    `[security:check-headers] ${baseUrl} respondió ${response?.status ?? "sin respuesta"}.`,
  );
  process.exit(1);
}

const failures = Object.entries(requiredHeaders).flatMap(([name, validate]) => {
  const value = response.headers.get(name);
  return value && validate(value) ? [] : [name];
});

if (failures.length > 0) {
  console.error(`[security:check-headers] Headers ausentes o inválidos: ${failures.join(", ")}`);
  process.exit(1);
}

console.log(`[security:check-headers] OK: ${baseUrl}`);
