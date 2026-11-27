import { Router } from "express";
import * as inviteController from "../controllers/inviteController.js";
import { requireAuth } from "../middleware/authMiddleware.js";

const router = Router();

router.post("/verify", inviteController.verifyCode);
router.post("/generate", requireAuth, inviteController.generateCode);
router.get("/my", requireAuth, inviteController.getMyInvitations);

export default router;
