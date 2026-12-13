import { Router } from "express";
import { userSignIn, userSignUp, userLogOut } from "../db/queries/user.ts";
import type { Request, Response } from "express";
import { logInInput, signUpInput } from "@league/shared";
import { validate } from "../middleware/validate.ts";
import { requireAuth, type AuthRequest } from "../middleware/auth.ts";

const router: Router = Router();

router.post("/logIn", validate(logInInput), async (req: Request, res: Response) => {
  await userSignIn(req, res);
});

router.post("/logOut", (_req: Request, res: Response) => {
  userLogOut(res);
});

router.post("/signUp", validate(signUpInput), async (req: Request, res: Response) => {
  await userSignUp(req, res);
});

router.get("/me", requireAuth, (req: Request, res: Response) => {
  const { user } = req as AuthRequest;
  res.status(200).json({ userId: user.id });
});

export default router;
