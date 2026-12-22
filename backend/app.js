import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import userRoutes from "./routes/userRoutes.js";
import authRoutes from "./routes/authRoutes.js"
import communityRoutes from "./routes/communityRoutes.js"
import profileRoutes from "./routes/profileRoutes.js"
import { errorHandler } from "./middleware/errorHandler.js"
import postRoutes from "./routes/postRoutes.js";
import commentRoutes from "./routes/commentRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
import swaggerUi from "swagger-ui-express";
import { swaggerSpec } from "./config/swagger.js";

const app = express();

// Middleware
app.use(express.json());
app.use(cookieParser());

app.use(cors(
    {
        origin: "http://localhost:5173",
        credentials: true
    }
));

// Routes will be registered here
app.get("/api/health", (req, res) => {
    res.json({ status: "OK" });
});

app.use('/api/users', userRoutes)

app.use('/api/auth', authRoutes)

app.use("/api/communities", communityRoutes);

app.use("/api/profile", profileRoutes);

app.use("/api/posts", postRoutes);

app.use("/api/comments", commentRoutes);

app.use("/api/ai", aiRoutes);

app.use("/api/chats", chatRoutes);

// End routes

app.use(errorHandler)

app.get("/api/docs.json", (req, res) => res.json(swaggerSpec));
app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

export default app;