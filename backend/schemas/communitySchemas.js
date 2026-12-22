import { z } from "zod";
export const communityIdParamSchema = z.object({
    id: z.string("community id is required")
        .trim()
        .regex(/^[0-9a-fA-F]{24}$/, "invalid community id"),
});

export const createCommunitySchema = z.object({
    name: z.string("name of the community is required")
        .trim()
        .min(3, "Community name can't be less than 3 characters")
        .max(21, "Community name can't be more than 21 characters")
        .regex(/^[a-zA-Z0-9_]+$/, "only letters & numbers & underscore are allowed"),
    icon: z.string().trim().optional().default(""),
    backgroundbanner: z.string().trim().optional().default(""),
    description: z.string()
        .trim()
        .max(500, "description can't exceed 500 characters")
        .optional()
        .default(""),
});

export const updateCommunitySchema = z
    .object({
        name: z.string()
            .trim()
            .min(3, "Community name can't be less than 3 characters")
            .max(21, "Community name can't be more than 21 characters")
            .regex(/^[a-zA-Z0-9_]+$/, "only letters & numbers & underscore are allowed")
            .optional(),
        icon: z.string().trim().optional(),
        backgroundbanner: z.string().trim().optional(),
        description: z.string()
            .trim()
            .max(500, "description can't exceed 500 characters")
            .optional(),
    })
    .refine((data) => Object.values(data).some((value) => value !== undefined), {
        message: "at least one field must be provided to update",
    });

export const addModeratorSchema = z.object({
    username: z.string("username is required").trim().min(1, "username is required"),
});

export const moderatorParamSchema = z.object({
    id: z.string("community id is required")
        .trim()
        .regex(/^[0-9a-fA-F]{24}$/, "invalid community id"),
    username: z.string("username is required").trim().min(1, "username is required"),
});