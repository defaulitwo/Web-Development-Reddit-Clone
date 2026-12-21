import { Router } from "express";
import { summarizePost } from "../controllers/aiController.js";

const router = Router();

router.post("/posts/:id/summarize", summarizePost);

export default router;