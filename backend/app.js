import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";

const app = express();

// Middleware
app.use(express.json());
app.use(cookieParser());

app.use(cors({
    origin: "http://localhost:5173",
    credentials: true
}));

// Routes will be registered here
app.get("/api/health", (req, res) => {
    res.json({ status: "OK" });
});

export default app;