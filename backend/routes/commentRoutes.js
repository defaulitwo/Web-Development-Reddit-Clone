import { Router } from "express";
import * as comment from "../controllers/commentController.js";
import { authenticateUserRequired } from "../middleware/auth.js";

const router = Router();
router.get("/:id", comment.getCommentById);
router.patch("/:id", authenticateUserRequired, comment.updateComment);
router.delete("/:id", authenticateUserRequired, comment.deleteComment);
router.put("/:id/vote", authenticateUserRequired, comment.voteComment);

export default router;