import { Router } from "express";
import * as emotionController from "../controllers/emotionController.js";
import { requireAuth } from "../middleware/authMiddleware.js";

const router = Router();

router.use(requireAuth);

router.post("/", emotionController.createEmotion);
router.get("/", emotionController.getMyEmotions);
router.get("/stats", emotionController.getEmotionStats);

export default router;
