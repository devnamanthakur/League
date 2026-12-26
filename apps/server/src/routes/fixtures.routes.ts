import { Router } from "express";
import type { Request, Response } from "express";
import {
  fixtureIdInput,
  resultInput,
  type FixtureIdInput,
  type ResultInput,
} from "@league/shared";
import { requireAuth, type AuthRequest } from "../middleware/auth.ts";
import { validate, validateParams } from "../middleware/validate.ts";
import { enterResult } from "../services/resultService.ts";

const router: Router = Router();

router.post(
  "/:fixtureId/result",
  requireAuth,
  validateParams(fixtureIdInput),
  validate(resultInput),
  async (req: Request, res: Response) => {
    const { user } = req as AuthRequest;
    const { fixtureId } = req.params as FixtureIdInput;
    const { homeGoals, awayGoals } = req.body as ResultInput;

    const result = await enterResult({
      fixtureId,
      actorUserId: user.id,
      homeGoals,
      awayGoals,
    });

    res.status(200).json(result);
  },
);

export default router;
