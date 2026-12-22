import { Router } from "express";
import * as chat from "../controllers/chatController.js";
import { authenticateUserRequired } from "../middleware/auth.js";
import { validateRequest } from "../middleware/validateRequest.js";
import { chatIdParamSchema, sendMessageSchema, startChatSchema } from "../schemas/chatSchemas.js";

const router = Router();

router.use(authenticateUserRequired); // every chat route needs a logged-in user

router.get("/", chat.listConversations);
router.post("/", validateRequest(startChatSchema), chat.startConversation);

// static route BEFORE the /:id routes
router.get("/unread-count", chat.getUnreadCount);

router.get("/:id", validateRequest(chatIdParamSchema, "params"), chat.getConversation);
router.get("/:id/messages", validateRequest(chatIdParamSchema, "params"), chat.getMessages);
router.post(
    "/:id/messages",
    validateRequest(chatIdParamSchema, "params"),
    validateRequest(sendMessageSchema),
    chat.sendMessage
);
router.put("/:id/read", validateRequest(chatIdParamSchema, "params"), chat.markRead);

export default router;