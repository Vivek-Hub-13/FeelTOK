import { Router } from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import { getMyNotifications, getUnreadCount, markRead, markAllRead, getPreferences, updatePreferences } from "../controllers/notificationController.js";

const router = Router();
router.use(requireAuth);
router.get("/", getMyNotifications);
router.get("/preferences", getPreferences);
router.patch("/preferences", updatePreferences);
router.get("/unread-count", getUnreadCount);
router.patch("/read-all", markAllRead);
router.patch("/read", markRead);
router.patch("/:id/read", markRead);
export default router;
