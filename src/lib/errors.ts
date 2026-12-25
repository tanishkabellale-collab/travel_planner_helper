import { NextResponse } from "next/server";
import type {
  ApiFailure,
  ApiSuccess,
  AppErrorCode,
  AppErrorPayload,
  DataProvenance,
} from "@/types";

const ERROR_STATUS_MAP: Record<AppErrorCode, number> = {
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  RATE_LIMITED: 429,
  CONFIGURATION_ERROR: 500,
  EXTERNAL_SERVICE_ERROR: 502,
  INTERNAL_ERROR: 500,
};

const GENERIC_SERVER_ERROR_MESSAGE = "An unexpected error occurred. Please try again.";

export interface AppErrorOptions {
  code: AppErrorCode;
  message: string;
  status?: number;
  expose?: boolean;
  details?: Record<string, unknown>;
  cause?: unknown;
}

export class AppError extends Error {
  readonly code: AppErrorCode;
  readonly status: number;
  readonly expose: boolean;
  readonly details?: Record<string, unknown>;

  constructor(options: AppErrorOptions) {
    super(options.message, { cause: options.cause });
    this.name = "AppError";
    this.code = options.code;
    this.status = options.status ?? ERROR_STATUS_MAP[options.code];
    this.expose = options.expose ?? this.status < 500;
    this.details = options.details;
  }

  toPayload(requestId?: string): AppErrorPayload {
    const safeMessage = this.expose ? this.message : GENERIC_SERVER_ERROR_MESSAGE;
    return {
      code: this.code,
      message: safeMessage,
      status: this.status,
      ...(this.expose && this.details ? { details: this.details } : {}),
      ...(requestId ? { requestId } : {}),
    };
  }
}

export function toAppError(error: unknown): AppError {
  if (error instanceof AppError) {
    return error;
  }

  return new AppError({
    code: "INTERNAL_ERROR",
    message: GENERIC_SERVER_ERROR_MESSAGE,
    status: 500,
    expose: false,
    cause: error,
  });
}

export function getSafeClientErrorMessage(error: unknown): string {
  if (error instanceof AppError && error.expose) {
    return error.message;
  }
  return GENERIC_SERVER_ERROR_MESSAGE;
}

export interface ApiSuccessOptions {
  status?: number;
  provenance?: DataProvenance;
  requestId?: string;
  headers?: HeadersInit;
}

export function apiSuccess<T>(
  data: T,
  options: ApiSuccessOptions = {},
): NextResponse<ApiSuccess<T>> {
  const body: ApiSuccess<T> = {
    ok: true,
    data,
    meta: {
      timestamp: new Date().toISOString(),
      ...(options.provenance ? { provenance: options.provenance } : {}),
      ...(options.requestId ? { requestId: options.requestId } : {}),
    },
  };

  return NextResponse.json(body, {
    status: options.status ?? 200,
    headers: options.headers,
  });
}

export interface ApiErrorOptions {
  requestId?: string;
  headers?: HeadersInit;
}

export function apiError(error: unknown, options: ApiErrorOptions = {}): NextResponse<ApiFailure> {
  const appError = toAppError(error);

  if (appError.status >= 500) {
    console.error(`[apiError] ${appError.code} (${appError.status})`, appError.cause ?? appError);
  }

  const body: ApiFailure = {
    ok: false,
    error: appError.toPayload(options.requestId),
    meta: {
      timestamp: new Date().toISOString(),
      ...(options.requestId ? { requestId: options.requestId } : {}),
    },
  };

  return NextResponse.json(body, {
    status: appError.status,
    headers: options.headers,
  });
}
