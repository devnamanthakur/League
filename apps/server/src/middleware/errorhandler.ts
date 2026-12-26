import type { NextFunction, Request, Response } from "express";
import { ApiError } from "../utils/ApiError.ts";
import { ValidationError, type Validation_code } from "../domain/validation.ts";

const VALIDATION_STATUS: Record<Validation_code, number> = {
  // bad input / missing resource
  LEAGUE_TOO_SMALL: 400,
  EMPTY_LOBBY: 400,
  ROSTER_ABSENT: 400,
  INVALID_TEAM: 400,
  WRONG_CONFIG: 400,
  // forbidden
  INVALID_ENTERER: 403,
  INACTIVE_USER: 403,
  ENTERER_MISMATCH: 403,
  // not found / not a member
  NOT_IN_LOBBY: 404,
  // state conflicts
  LEAGUE_FULL: 409,
  LOBBY_SIZE_EXCEEDED: 409,
  LOBBY_INACTIVE: 409,
  ALREADYINLOBBY: 409,
  ROSTER_PICK_FULL: 409,
  SAVE_NOT_LOBBY: 409,
  SAVE_ARCHIVED: 409,
  MEMBER_WITHOUT_TEAM: 409,
  DUPLICATE: 409,
  OPERATION_NOT_ALLOWED: 409,
  INVALID_TRANSITION: 409,
  RESULT_ALREADY_EXISTS: 409,
  NOT_IN_SEASON: 409,
  TEAM_ALREADY_CLAIMED: 409,
};

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  if (err instanceof ApiError) {
    console.error(
      `[ApiError] ${_req.method} ${_req.originalUrl} -> ${err.statusCode} ${err.message}`,
      err,
    );
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      data: err.data,
    });
  }

  if (err instanceof ValidationError) {
    console.error(
      `[ValidationError] ${_req.method} ${_req.originalUrl} -> ${err.code} ${err.message}`,
      err,
    );
    return res.status(VALIDATION_STATUS[err.code] ?? 400).json({
      success: false,
      message: err.message,
      data: [{ code: err.code }],
    });
  }

  console.error(err);
  return res
    .status(500)
    .json({ success: false, message: "Internal server error" });
}
