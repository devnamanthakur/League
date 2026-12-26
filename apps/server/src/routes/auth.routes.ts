import { Router } from "express";
import { signIn, signUp } from "../services/authService.ts";
import type { Request, Response } from "express";
import { logInInput, signUpInput } from "@league/shared";
import { validate } from "../middleware/validate.ts";
import { requireAuth, type AuthRequest } from "../middleware/auth.ts";
import { SESSION_COOKIE } from "../utils/session.ts";

const router: Router = Router();

router.post(
  "/logIn",
  validate(logInInput),
  async (
    req: Request<unknown, unknown, { email: string; password: string }>,
    res: Response,
  ) => {
    const { user, token } = await signIn(req.body);
    res
      .status(200)
      .cookie(SESSION_COOKIE, token, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
      })
      .json({ userId: user.userId, email: user.email });
  },
);

router.post("/logOut", (_req: Request, res: Response) => {
  res.status(204).clearCookie(SESSION_COOKIE, { path: "/" }).end();
});

router.post(
  "/signUp",
  validate(signUpInput),
  async (
    req: Request<
      unknown,
      unknown,
      { name: string; email: string; password: string }
    >,
    res: Response,
  ) => {
    const { user, token } = await signUp(req.body);
    res
      .status(201)
      .cookie(SESSION_COOKIE, token, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
      })
      .json({ userId: user.userId, name: user.name, email: user.email });
  },
);

router.get("/me", requireAuth, (req: Request, res: Response) => {
  // requireAuth has already verified the cookie and attached the id.
  const { user } = req as AuthRequest;
  res.status(200).json({ userId: user.id });
});

export default router;
