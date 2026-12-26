import { Router } from "express";
import {
  createSave,
  getSaveDetail,
  getSaveTeams,
  listSaves,
  startSave,
} from "../services/saveService.ts";
import {
  saveInput,
  saveIdInput,
  type SaveIdInput,
  type SaveInput,
  type JoinSaveInput,
  joinSaveInput,
  startSaveInput,
  type StartSaveInput,
  forceSimInput,
  type ForceSimInput,
} from "@league/shared";
import { requireAuth, type AuthRequest } from "../middleware/auth.ts";
import { validate, validateParams } from "../middleware/validate.ts";
import type { Request, Response } from "express";
import { joinSave } from "../services/saveMembersService.ts";
import { listSaveFixtures } from "../services/fixtureService.ts";
import { getStandings } from "../services/standingsService.ts";
import { forceSimMatchday } from "../services/resultService.ts";

const router: Router = Router();

router.post(
  "/",
  requireAuth,
  validate(saveInput),
  async (req: Request, res: Response) => {
    const { user } = req as AuthRequest;
    const { name, competitionId } = req.body as SaveInput;

    const save = await createSave({
      hostUserId: user.id,
      competitionId,
      name,
    });

    res.status(201).json({ save });
  },
);

router.post(
  "/joinSave",
  requireAuth,
  validate(joinSaveInput),
  async (req: Request, res: Response) => {
    const { user } = req as AuthRequest;
    const { inviteCode } = req.body as JoinSaveInput;

    const member = await joinSave({ inviteCode, userId: user.id });
    res.status(200).json({ member });
  },
);

router.post(
  "/startSave",
  requireAuth,
  validate(startSaveInput),
  async (req: Request, res: Response) => {
    const { user } = req as AuthRequest;
    const { saveId } = req.body as StartSaveInput;

    const result = await startSave({ saveId, actorUserId: user.id });

    res.status(200).json(result);
  },
);

router.get("/", requireAuth, async (req: Request, res: Response) => {
  const { user } = req as AuthRequest;
  const saves = await listSaves({ userId: user.id });
  res.status(200).json({ saves });
});

//going to that saveId and seeing its fixtures
router.get(
  "/:saveId/fixtures",
  requireAuth,
  validateParams(saveIdInput),
  async (req: Request, res: Response) => {
    const { user } = req as AuthRequest;
    const { saveId } = req.params as SaveIdInput;

    const result = await listSaveFixtures({
      saveId,
      userId: user.id,
    });

    res.status(200).json(result);
  },
);


//going into that saveId and seeing the standings
router.get(
  "/:saveId/standings",
  requireAuth,
  validateParams(saveIdInput),
  async (req: Request, res: Response) => {
    const { user } = req as AuthRequest;
    const { saveId } = req.params as SaveIdInput;

    const result = await getStandings({
      saveId,
      userId: user.id,
    });

    res.status(200).json(result);
  },
);

router.post(
  "/:saveId/matchdays/:n/force-sim",
  requireAuth,
  validateParams(forceSimInput),
  async (req: Request, res: Response) => {
    const { user } = req as AuthRequest;
    const { saveId, n } = req.params as unknown as ForceSimInput;

    const result = await forceSimMatchday({
      saveId,
      matchday: n,
      actorUserId: user.id,
    });

    res.status(200).json(result);
  },
);

router.get(
  "/:saveId/teams",
  requireAuth,
  validateParams(saveIdInput),
  async (req: Request, res: Response) => {
    const { user } = req as AuthRequest;
    const { saveId } = req.params as SaveIdInput;

    const result = await getSaveTeams({
      saveId,
      userId: user.id,
    });

    res.status(200).json(result);
  },
);

router.get(
  "/:saveId",
  requireAuth,
  validateParams(saveIdInput),
  async (req: Request, res: Response) => {
    const { user } = req as AuthRequest;
    const { saveId } = req.params as SaveIdInput;

    const detail = await getSaveDetail({
      saveId,
      userId: user.id,
    });

    res.status(200).json(detail);
  },
);

export default router;
