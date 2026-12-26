import { Router } from "express";
import { requireAuth, type AuthRequest } from "../middleware/auth.ts";
import { validate } from "../middleware/validate.ts";
import {
  saveIdInput,
  autoSimInput,
  teamPickInput,
  type SaveIdInput,
  removedUserInput,
  type RemovedUserInput,
  type AutoSimInput,
  type TeamPickInput,
} from "@league/shared";
import type { Request, Response } from "express";
import {
  ChooseTeam,
  enableAutoSim,
  listOfMembers,
  removeMember,
} from "../services/saveMembersService.ts";
const router: Router = Router();

router.post(
  "/listMembers",
  requireAuth,
  validate(saveIdInput),
  async (req: Request, res: Response) => {
    const { saveId } = req.body as SaveIdInput;
    const members = await listOfMembers({ saveId });
    res.status(200).json({ members });
  },
);

router.post(
  "/removeMembers",
  requireAuth,
  validate(removedUserInput),
  async (req: Request, res: Response) => {
    const { user } = req as AuthRequest;
    const { saveId, targetUserId } = req.body as RemovedUserInput;
    const member = await removeMember({
      saveId: saveId,
      actorUserId: user.id,
      targetUserId: targetUserId,
    });

    res.status(200).json({ member });
  },
);

router.post(
  "/AutoSim",
  requireAuth,
  validate(autoSimInput),
  async (req: Request, res: Response) => {
    const { user } = req as AuthRequest;
    const { saveId, targetUserId, autoSim } = req.body as AutoSimInput;

    const member = await enableAutoSim({
      saveId: saveId,
      userId: targetUserId,
      actorUserId: user.id,
      autoSim: autoSim,
    });

    res.status(200).json({ member });
  },
);

router.post(
  "/TeamChoice",
  requireAuth,
  validate(teamPickInput),
  async (req: Request, res: Response) => {
    const { user } = req as AuthRequest;
    const { saveId, teamId } = req.body as TeamPickInput;

    const member = await ChooseTeam({
      saveId: saveId,
      userId: user.id,
      teamId: teamId,
    });

    res.status(200).json({ member });
  },
);

export default router;
