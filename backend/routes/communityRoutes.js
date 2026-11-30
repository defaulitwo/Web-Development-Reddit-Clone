import express from "express";
import * as communityController from "../controllers/communityController.js";
import { authenticateUserRequired, authenticateUserOptional } from "../middleware/auth.js";

const router = express.Router();

// create community
router.post("/",authenticateUserRequired,communityController.createCommunity);
router.get("/me/joined",authenticateUserRequired,communityController.getJoinedCommunities);
router.patch("/:id",authenticateUserRequired,communityController.updateCommunity);
router.post("/:id/join",authenticateUserRequired,communityController.joinCommunity);
router.delete("/:id/join",authenticateUserRequired,communityController.leaveCommunity);
router.delete("/:id",authenticateUserRequired,communityController.deleteCommunity);









export default router;