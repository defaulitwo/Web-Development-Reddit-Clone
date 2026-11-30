import { Router } from "express";
import * as post from "../controllers/postController.js";
import * as comment from "../controllers/commentController.js";
import { authenticateUserRequired } from "../middleware/auth.js";

const router = Router();

router.post("/", authenticateUserRequired, post.createPost);
router.get("/", post.getPosts);
router.get("/:id", post.getPostById);
router.patch("/:id", authenticateUserRequired, post.updatePost);
router.delete("/:id", authenticateUserRequired, post.deletePost);
router.put("/:id/vote", authenticateUserRequired, post.votePost);

// comments of a post
router.post("/:postId/comments", authenticateUserRequired, comment.createComment);
router.get("/:postId/comments", comment.getComments);

export default router;