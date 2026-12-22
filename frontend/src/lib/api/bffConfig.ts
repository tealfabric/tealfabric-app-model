/**
 * WebApp shell path helpers.
 * BFF POSTs must hit the WebApp root (callback URL), never a hash route
 * such as `#/login`. After a stored-document redirect the pathname stays on
 * the public root and the SPA route lives in `location.hash`.
 */

export function resolveWebappPublicPath(defaultPath = "/app-model"): string {
  const configured = String(import.meta.env.VITE_ROUTER_BASENAME ?? "")
    .trim()
    .replace(/\/$/, "");
  if (typeof window === "undefined") {
    return configured || defaultPath;
  }

  const path = window.location.pathname;
  if (configured && (path === configured || path.startsWith(`${configured}/`))) {
    return configured;
  }

  const segment = path.split("/").filter(Boolean)[0];
  if (segment) return `/${segment}`;
  return configured || "/";
}

/** Same-origin WebApp callback URL (no nested React Router paths). */
export function getBffBaseUrl(defaultPath = "/app-model"): string {
  const fromEnv = String(import.meta.env.VITE_BFF_URL ?? "").trim();
  if (typeof window !== "undefined") {
    const hostname = window.location.hostname;
    const isLocalDev = hostname === "localhost" || hostname === "127.0.0.1";
    if (isLocalDev && fromEnv) return fromEnv.replace(/\/$/, "");

    const publicPath = resolveWebappPublicPath(defaultPath);
    if (publicPath === "/") return window.location.origin;
    return `${window.location.origin}${publicPath}`;
  }

  if (fromEnv) return fromEnv.replace(/\/$/, "");
  return "";
}
