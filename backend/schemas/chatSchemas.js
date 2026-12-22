import { z } from "zod";

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, "invalid id");

export const startChatSchema = z.object({
    username: z.string().trim().min(1, "username is required"),
});

export const sendMessageSchema = z.object({
    body: z.string().trim().min(1, "message cannot be empty").max(2000, "message too long"),
});

export const chatIdParamSchema = z.object({
    id: objectId,
});