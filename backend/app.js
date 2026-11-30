import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import userRoutes from "./routes/userRoutes.js";
import postRoutes from "./routes/postRoutes.js";
import commentRoutes from "./routes/commentRoutes.js";
import authRoutes from "./routes/authRoutes.js"
import communityRoutes from "./routes/communityRoutes.js"
import {errorHandler} from "./middleware/errorHandler.js"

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

app.use("/api/posts", postRoutes);

app.use("/api/comments", commentRoutes);

// End routes

app.use(errorHandler)

export default app;