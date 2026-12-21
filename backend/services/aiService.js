import { GoogleGenAI } from "@google/genai";

const SUMMARY_SYSTEM_INSTRUCTION =
    "You summarize community forum posts concisely and neutrally. " +
    "Write 2 to 3 clear sentences capturing the main point and key details. " +
    "Do not add outside assumptions, markdown headings, or preambles like 'Here is a summary:'.";

const summaryCache = new Map();
const MAX_CACHE_ENTRIES = 200;

let aiClient = null;
let isVertexExpressClient = false;

function getAiClient() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        const err = new Error("GEMINI_API_KEY is not configured on the server");
        err.statusCode = 503;
        throw err;
    }

    if (!aiClient) {
        isVertexExpressClient = process.env.GOOGLE_GENAI_USE_VERTEXAI === "true";

        aiClient = isVertexExpressClient
            ? new GoogleGenAI({ vertexai: true, apiKey })
            : new GoogleGenAI({ apiKey });
    }

    return { ai: aiClient, isVertexExpress: isVertexExpressClient };
}

export async function summarizePostContent(post) {
    const versionTag = post.editedAt
        ? new Date(post.editedAt).getTime()
        : new Date(post.updatedAt || post.createdAt || 0).getTime();
    const cacheKey = `${post._id}:${versionTag}`;

    if (summaryCache.has(cacheKey)) {
        return summaryCache.get(cacheKey);
    }

    const { ai, isVertexExpress } = getAiClient();
    const model = process.env.GEMINI_MODEL || "gemini-4-hydrogen";

    const communityName = post.community?.name ? `c/${post.community.name}` : "Rockit";
    const prompt = [
        `Community: ${communityName}`,
        `Title: ${post.title}`,
        `Body: ${post.body?.trim() || "(No additional body text provided)"}`,
    ].join("\n\n");

    let summaryText = "";

    if (isVertexExpress) {
        const response = await ai.models.generateContent({
            model,
            contents: prompt,
            config: {
                systemInstruction: SUMMARY_SYSTEM_INSTRUCTION,
            },
        });
        summaryText = (response.text || "").trim();
    } else {
        const interaction = await ai.interactions.create({
            model,
            system_instruction: SUMMARY_SYSTEM_INSTRUCTION,
            input: prompt,
            store: false,
        });
        summaryText = (interaction.output_text || "").trim();
    }

    if (!summaryText) {
        const err = new Error("AI model returned an empty summary");
        err.statusCode = 502;
        throw err;
    }

    if (summaryCache.size >= MAX_CACHE_ENTRIES) {
        const oldestKey = summaryCache.keys().next().value;
        summaryCache.delete(oldestKey);
    }
    summaryCache.set(cacheKey, summaryText);

    return summaryText;
}