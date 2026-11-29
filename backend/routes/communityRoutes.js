import express from "express";
import * as communityController from "../controllers/communityController.js";
import * as auth from "../middleware/auth.js";

const router = express.Router();

// create community
router.post("/",communityController.createCommunity)
//router.post("/",auth.protect,communityController.createCommunity)









export default router;