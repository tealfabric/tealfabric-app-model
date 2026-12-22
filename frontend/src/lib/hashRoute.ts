/**
 * Stored-document WebApps redirect a subpath GET to the public root and put
 * the original suffix in the hash: `/app-model/items` → `/app-model#/items`.
 * App load must read that hash route. The hash never reaches the server.
 */

export type ParsedLocationHash = {
  route: string;
  hashQuery: string;
};

export function parseLocationHash(hash: string): ParsedLocationHash {
  const raw = String(hash ?? "").replace(/^#/, "");
  const queryIndex = raw.indexOf("?");
  const pathRaw = (queryIndex === -1 ? raw : raw.slice(0, queryIndex)).trim();
  const hashQuery = queryIndex === -1 ? "" : raw.slice(queryIndex);
  if (!pathRaw || pathRaw === "/") {
    return { route: "/", hashQuery };
  }
  const route = pathRaw.startsWith("/") ? pathRaw : `/${pathRaw}`;
  return { route: route || "/", hashQuery };
}

export function readLocationHashRoute(hash: string): string {
  return parseLocationHash(hash).route;
}

export function captureHashRouteOnLoad(
  locationLike: Pick<Location, "hash" | "pathname" | "search"> = window.location
): string {
  const { route, hashQuery } = parseLocationHash(locationLike.hash);
  if (typeof window !== "undefined" && locationLike.hash !== "") {
    const normalizedHash = `${route === "/" ? "#/" : `#${route}`}${hashQuery}`;
    if (locationLike.hash !== normalizedHash) {
      const next = `${locationLike.pathname}${locationLike.search}${normalizedHash}`;
      window.history.replaceState(window.history.state, "", next);
    }
  }
  return route;
}
