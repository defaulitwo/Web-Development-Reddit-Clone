import express from "express";
import * as communityController from "../controllers/communityController.js";
import { authenticateUserRequired, authenticateUserOptional } from "../middleware/auth.js";
import { validateRequest } from "../middleware/validateRequest.js";
import {
    communityIdParamSchema,
    createCommunitySchema,
    updateCommunitySchema,
} from "../schemas/communitySchemas.js";

const router = express.Router();
// create community
router.post("/", authenticateUserRequired, validateRequest(createCommunitySchema), communityController.createCommunity);
router.get("/me/joined", authenticateUserRequired, communityController.getJoinedCommunities);
router.get("/", authenticateUserOptional, communityController.getCommunities);
router.get("/:id", authenticateUserOptional, validateRequest(communityIdParamSchema, "params"), communityController.getCommunity);
router.patch("/:id", authenticateUserRequired, validateRequest(communityIdParamSchema, "params"), validateRequest(updateCommunitySchema), communityController.updateCommunity);
router.post("/:id/join", authenticateUserRequired, validateRequest(communityIdParamSchema, "params"), communityController.joinCommunity);
router.delete("/:id/join", authenticateUserRequired, validateRequest(communityIdParamSchema, "params"), communityController.leaveCommunity);
router.delete("/:id", authenticateUserRequired, validateRequest(communityIdParamSchema, "params"), communityController.deleteCommunity);
export default router;
