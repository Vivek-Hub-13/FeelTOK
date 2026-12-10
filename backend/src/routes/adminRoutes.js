import { Router } from "express";
import { requireAuth, requireAdmin } from "../middleware/authMiddleware.js";
import { getOverview, listUsers, updateUserStatus, listContent, moderateContent } from "../controllers/adminController.js";

const router = Router();
router.use(requireAuth, requireAdmin);
router.get("/overview", getOverview);
router.get("/users", listUsers);
router.patch("/users/:id/status", updateUserStatus);
router.get("/content", listContent);
router.patch("/content/:type/:id", moderateContent);
export default router;
