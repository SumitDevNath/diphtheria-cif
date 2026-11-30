/**
 * Diphtheria CIF API adapter.
 * The existing form controls validation and JSON structure; this module only
 * transports the validated payload and returns PostgreSQL record metadata.
 *
 * LOCAL USE ONLY: VITE_DIPH_LOCAL_API_ENABLED=true sends the local dev marker
 * only in Vite development and only to a loopback FastAPI address.
 * NDSS integration: supply an approved access token via options.accessToken;
 * never obtain or store a refresh token here.
 */
import type { DiphtheriaFormData } from "../pages/DiphtheriaDemoPageBackend";
import {
  toDiphtheriaCifPayload,
  type DiphtheriaCifPayload,
} from "./diphtheriaCifPayload";

const API_ROOT = (
  import.meta.env.VITE_DIPH_API_BASE_URL || "http://127.0.0.1:8000"
).replace(/\/+$/, "");
const INVESTIGATIONS_PATH = "/api/v1/diphtheria/investigations";

export type DiphtheriaFieldErrors = Record<string, string>;

export interface DiphtheriaInvestigation {
  id: string;
  createdAt: string;
  updatedAt: string;
  form: DiphtheriaCifPayload;
}

export interface DiphtheriaApiResult {
  investigation: DiphtheriaInvestigation;
  etag: string;
}

export interface DiphtheriaApiOptions {
  /** Injected by the approved NDSS host application, never hard-coded. */
  accessToken?: string;
}

export class DiphtheriaApiError extends Error {
  readonly status: number;
  readonly fieldErrors: DiphtheriaFieldErrors;

  constructor(
    status: number,
    message: string,
    fieldErrors: DiphtheriaFieldErrors = {},
  ) {
    super(message);
    this.name = "DiphtheriaApiError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getFieldErrors(value: unknown): DiphtheriaFieldErrors {
  if (!isObject(value) || !isObject(value.errors)) return {};
  const errors: DiphtheriaFieldErrors = {};
  for (const [key, message] of Object.entries(value.errors)) {
    if (typeof message === "string") errors[key] = message;
  }
  return errors;
}

function apiHeaders(
  options: DiphtheriaApiOptions,
  withBody: boolean,
  ifMatch?: string,
): Headers {
  const headers = new Headers({ Accept: "application/json" });
  if (withBody) headers.set("Content-Type", "application/json");
  if (ifMatch) headers.set("If-Match", ifMatch);

  const hostname = new URL(API_ROOT).hostname;
  const loopback =
    hostname === "127.0.0.1" ||
    hostname === "localhost" ||
    hostname === "[::1]";
  const localMode =
    import.meta.env.DEV &&
    import.meta.env.VITE_DIPH_LOCAL_API_ENABLED === "true" &&
    loopback;

  if (localMode) {
    headers.set("X-Diphtheria-Local-Dev", "true");
  } else if (options.accessToken) {
    headers.set("Authorization", `Bearer ${options.accessToken}`);
  }
  return headers;
}

async function requestInvestigation(
  method: "POST" | "GET" | "PUT",
  path: string,
  options: DiphtheriaApiOptions,
  form?: DiphtheriaFormData,
  ifMatch?: string,
): Promise<DiphtheriaApiResult> {
  let response: Response;
  try {
    response = await fetch(`${API_ROOT}${path}`, {
      method,
      headers: apiHeaders(options, form !== undefined, ifMatch),
      body:
        form === undefined
          ? undefined
          : JSON.stringify(toDiphtheriaCifPayload(form)),
    });
  } catch {
    throw new DiphtheriaApiError(
      0,
      "Cannot connect to the Diphtheria API. Check that FastAPI is running and CORS is configured.",
    );
  }

  const json: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const fieldErrors = getFieldErrors(json);
    if (response.status === 422 && Object.keys(fieldErrors).length) {
      const problems = Object.entries(fieldErrors)
        .slice(0, 4)
        .map(([field, message]) => `${field}: ${message}`)
        .join("; ");
      throw new DiphtheriaApiError(
        422,
        `Backend validation failed. ${problems}`,
        fieldErrors,
      );
    }
    const detail =
      isObject(json) && typeof json.detail === "string"
        ? json.detail
        : `Diphtheria API request failed (HTTP ${response.status}).`;
    throw new DiphtheriaApiError(response.status, detail, fieldErrors);
  }

  if (
    !isObject(json) ||
    typeof json.id !== "string" ||
    typeof json.createdAt !== "string" ||
    typeof json.updatedAt !== "string" ||
    !isObject(json.form)
  ) {
    throw new DiphtheriaApiError(
      0,
      "The backend returned an invalid investigation response.",
    );
  }

  const etag = response.headers.get("ETag");
  if (!etag) {
    throw new DiphtheriaApiError(
      0,
      "Backend response is missing the ETag header.",
    );
  }

  return {
    investigation: json as unknown as DiphtheriaInvestigation,
    etag,
  };
}

/** POST: create and save a new investigation. */
export function createDiphtheriaInvestigation(
  form: DiphtheriaFormData,
  options: DiphtheriaApiOptions = {},
): Promise<DiphtheriaApiResult> {
  return requestInvestigation("POST", INVESTIGATIONS_PATH, options, form);
}

/** GET: load an existing investigation (for a future NDSS editing workflow). */
export function getDiphtheriaInvestigation(
  investigationId: string,
  options: DiphtheriaApiOptions = {},
): Promise<DiphtheriaApiResult> {
  return requestInvestigation(
    "GET",
    `${INVESTIGATIONS_PATH}/${encodeURIComponent(investigationId)}`,
    options,
  );
}

/** PUT: replace an existing investigation, guarded by the last received ETag. */
export function updateDiphtheriaInvestigation(
  investigationId: string,
  form: DiphtheriaFormData,
  ifMatch: string,
  options: DiphtheriaApiOptions = {},
): Promise<DiphtheriaApiResult> {
  if (!ifMatch) {
    throw new DiphtheriaApiError(
      428,
      "Reload the investigation before updating it.",
    );
  }
  return requestInvestigation(
    "PUT",
    `${INVESTIGATIONS_PATH}/${encodeURIComponent(investigationId)}`,
    options,
    form,
    ifMatch,
  );
}
