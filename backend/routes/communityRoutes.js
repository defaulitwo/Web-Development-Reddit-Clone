import express from "express";
import {createCommunity,getJoinedCommunities,updateCommunity,joinCommunity,leaveCommunity,deleteCommunity} from "../controllers/communityController.js";
import { authenticateUserRequired, authenticateUserOptional } from "../middleware/auth.js";

const router = express.Router();

// create community
router.post("/",authenticateUserRequired,createCommunity);
router.get("/me/joined",authenticateUserRequired,getJoinedCommunities);
router.patch("/:name",authenticateUserRequired,updateCommunity);
router.post("/:name/join",authenticateUserRequired,joinCommunity);
router.delete("/:name/join",authenticateUserRequired,leaveCommunity);
router.delete("/:name",authenticateUserRequired,deleteCommunity);









export default router;