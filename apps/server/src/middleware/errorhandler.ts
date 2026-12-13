import type { NextFunction, Request, Response } from "express";
import { ApiError } from "../utils/ApiError.ts";

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      data: err.data,
    });
  }
  console.error(err);
  return res.status(500).json({ success: false, message: "Internal server error" });
}
