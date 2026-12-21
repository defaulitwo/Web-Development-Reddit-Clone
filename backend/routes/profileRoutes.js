import express from "express";
import {
    getProfile,
    getmyProfile,
    updateProfile,
    get_user_communities,
    get_user_posts,
    get_user_comments,
} from "../controllers/profileController.js";
import { authenticateUserRequired, authenticateUserOptional } from "../middleware/auth.js";

const router = express.Router();

router.get("/me", authenticateUserRequired, getmyProfile);
router.put("/me", authenticateUserRequired, updateProfile);
router.get("/me/communities", authenticateUserRequired, get_user_communities);
router.get("/me/posts", authenticateUserRequired, get_user_posts);
router.get("/me/comments", authenticateUserRequired, get_user_comments);

router.get("/:username/communities", authenticateUserOptional, get_user_communities);
router.get("/:username/posts", authenticateUserOptional, get_user_posts);
router.get("/:username/comments", authenticateUserOptional, get_user_comments);
router.get("/:username", authenticateUserOptional, getProfile);

export default router;