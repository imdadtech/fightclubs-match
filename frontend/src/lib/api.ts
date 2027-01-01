import { locale } from "../i18n";
import { track } from "./analytics";
import { eventFor } from "./analyticsEvents";

/** Adresse de l'API (voir `.env.example`). */
export const API_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? "http://localhost:3000";

export class ApiError extends Error {
  status: number;
  /** Code d'erreur renvoyé par l'API (ex. « email_taken »), s'il y en a un. */
  code?: string;

  constructor(status: number, code?: string) {
    super(code ?? `HTTP ${status}`);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

/** Appel JSON vers l'API. Les cookies de session sont toujours envoyés. */
export async function api<T>(path: string, init: { method?: string; body?: unknown; file?: Blob } = {}): Promise<T> {
  // `file` : le corps est le fichier lui-même (ex. affiche d'un événement), avec son type de contenu.
  const type = init.file ? init.file.type : init.body === undefined ? undefined : "application/json";
  // La langue suit le compte : l'API l'enregistre pour les e-mails et les notifications.
  const headers = { "X-Locale": locale, ...(type && { "Content-Type": type }) };
  const response = await fetch(`${API_URL}${path}`, {
    method: init.method ?? "GET",
    credentials: "include",
    headers,
    body: init.file ?? (init.body === undefined ? undefined : JSON.stringify(init.body)),
  });

  const data: unknown = await response.json().catch(() => undefined);
  if (!response.ok) {
    const code = typeof data === "object" && data !== null && "error" in data ? String(data.error) : undefined;
    throw new ApiError(response.status, code);
  }
  const event = eventFor(init.method ?? "GET", path);
  if (event) track(event);
  return data as T;
}
