import type { Response, Request, NextFunction } from "express";
import type { ZodType } from "zod";
import { ApiError } from "../utils/ApiError.ts";

export function validate(schema: ZodType) {
  return function validateBody(req: Request, _res: Response, next: NextFunction): void {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      return next(new ApiError(400, "Invalid request body", result.error.issues));
    }

    req.body = result.data;
    next();
  };
}
