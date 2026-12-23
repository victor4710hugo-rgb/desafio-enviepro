export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080"
).replace(/\/+$/, "");

export const AUTH_UNAUTHORIZED_EVENT = "auth:unauthorized";
export const API_FORBIDDEN_EVENT = "api:forbidden";

let unauthorizedEventDispatched = false;

export async function apiFetch(
  path: string,
  init: RequestInit = {},
  options: { includeAuth?: boolean } = {},
): Promise<Response> {
  const headers = new Headers(init.headers);

  if (
    options.includeAuth !== false &&
    typeof window !== "undefined" &&
    !headers.has("Authorization")
  ) {
    const token = window.sessionStorage.getItem("enviepro_token");
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  }

  const isAuthenticatedRequest =
    options.includeAuth !== false && headers.has("Authorization");
  const normalizedPath = path.replace(/^\/+/, "");
  const response = await fetch(`${API_URL}/${normalizedPath}`, {
    ...init,
    headers,
  });

  if (normalizedPath === "auth/login" && response.ok) {
    unauthorizedEventDispatched = false;
  }

  if (
    response.status === 401 &&
    isAuthenticatedRequest &&
    typeof window !== "undefined"
  ) {
    window.sessionStorage.removeItem("enviepro_token");
    if (!unauthorizedEventDispatched) {
      unauthorizedEventDispatched = true;
      window.dispatchEvent(new Event(AUTH_UNAUTHORIZED_EVENT));
    }
  }

  if (
    response.status === 403 &&
    isAuthenticatedRequest &&
    normalizedPath !== "auth/me" &&
    typeof window !== "undefined"
  ) {
    window.dispatchEvent(new Event(API_FORBIDDEN_EVENT));
  }

  return response;
}
