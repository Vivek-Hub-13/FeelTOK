import { Router } from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import * as storyController from "../controllers/storyController.js";

const router = Router();

router.use(requireAuth);

router.get("/", storyController.getStories);
router.get("/:id", storyController.getStoryById);

export default router;
