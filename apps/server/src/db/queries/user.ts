import type { Request, Response } from "express";
import { query } from "../pool.ts";
import { HashedPasswordCheck, PasswordHash } from "../../utils/password.ts";
import { createSession, SESSION_COOKIE } from "../../utils/session.ts";
import { ApiError } from "../../utils/ApiError.ts";

export async function userSignUp(req: Request, res: Response) {
  const { email, password, name } = req.body;

  const userAlreadyExists = await query(`SELECT email,name FROM users WHERE email=$1`, [email]);
  if (userAlreadyExists.rows.length > 0) {
    throw new ApiError(409, "email already exists");
  }

  const hashedPassword = await PasswordHash(password);

  const { rows } = await query(
    `INSERT INTO users(name,email,passwordHash)
        VALUES($1,$2,$3)
        RETURNING userId,name,email,createdAt`,
    [name, email, hashedPassword],
  );

  const user = rows[0];
  if (!user) {
    throw new ApiError(500, "Failed to create user");
  }

  const userId = user.userid;
  const token = createSession(userId);

  res
    .status(201)
    .cookie(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
    })
    .json({ userId, name, email });
}

export async function userSignIn(req: Request, res: Response) {
  const { email, password } = req.body;

  const { rows } = await query(`SELECT userId,passwordHash FROM users WHERE email = $1`, [email]);

  const user = rows[0];
  if (!user) {
    throw new ApiError(404, "User doesnt exist");
  }

  const isValid: boolean = await HashedPasswordCheck(user.passwordhash, password);
  if (!isValid) {
    throw new ApiError(401, "Password is Incorrect");
  }

  const userId = user.userid;
  const token = createSession(userId);

  res
    .status(200)
    .cookie(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
    })
    .json({ userId, email });
}

export function userLogOut(res: Response) {
  res.status(204).clearCookie(SESSION_COOKIE, { path: "/" }).end();
}
