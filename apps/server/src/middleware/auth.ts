import { SESSION_COOKIE, verifySession } from "../utils/session.ts";
import type { Request, Response, NextFunction } from "express";
import { ApiError } from "../utils/ApiError.ts";

export interface AuthRequest extends Request {
  user: { id: string };
}

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const token = req.cookies?.[SESSION_COOKIE] as string | undefined;

  const userId = verifySession(token);

  if (userId == null) {
    return next(new ApiError(401, "Unauthorized"));
  }

  (req as AuthRequest).user = { id: userId };

  next();
}
