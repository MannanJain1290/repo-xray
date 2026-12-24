
import type { Response } from "express";
import type { ApiResponse } from "../types/server.js";

export function sendSuccess<T>(
  res: Response,
  data: T,
  status = 200
): void {
  const response: ApiResponse<T> = {
    success: true,
    data,
  };

  res.status(status).json(response);
}

export function sendError(
  res: Response,
  message: string,
  status = 400
): void {
  const response: ApiResponse<never> = {
    success: false,
    error: message,
  };

  res.status(status).json(response);
}
