import { Router } from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import * as emotionBlockController from "../controllers/emotionBlockController.js";

const router = Router();

router.use(requireAuth);

router.get("/", emotionBlockController.getMyEmotionBlocks);
router.post("/", emotionBlockController.createEmotionBlock);
router.patch("/:id/pin", emotionBlockController.togglePinEmotionBlock);
router.delete("/:id", emotionBlockController.deleteEmotionBlock);

export default router;
