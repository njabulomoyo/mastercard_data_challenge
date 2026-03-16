export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.toString() || "http://127.0.0.1:8000";

export async function fetchJson<T>(
  path: string,
  init?: RequestInit
): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, init);
  const contentType = res.headers.get("content-type") || "";

  if (!res.ok) {
    let message = `Request failed with status ${res.status}`;
    if (contentType.includes("application/json")) {
      try {
        const body = (await res.json()) as { detail?: unknown };
        if (typeof body?.detail === "string") message = body.detail;
      } catch {
        // ignore JSON parsing errors
      }
    } else {
      try {
        const text = await res.text();
        if (text.trim()) message = text;
      } catch {
        // ignore
      }
    }
    throw new Error(message);
  }

  if (contentType.includes("application/json")) {
    return (await res.json()) as T;
  }

  throw new Error("Expected JSON response");
}

