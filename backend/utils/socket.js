import { Server } from "socket.io";
import jwt from "jsonwebtoken";

let io = null;

export function initSocket(httpServer) {
    io = new Server(httpServer, {
        cors: {
            origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
            credentials: true,
        },
    });

    // Same JWT as the REST API: client sends it in the handshake `auth.token`
    io.use((socket, next) => {
        const token = socket.handshake.auth?.token;
        if (!token) return next(new Error("unauthorized"));

        jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, (err, payload) => {
            if (err) return next(new Error("unauthorized"));
            socket.user = payload; // { id, username }
            return next();
        });
    });

    io.on("connection", (socket) => {
        // every user has a private room, so one user can be connected from many tabs
        socket.join(`user:${socket.user.id}`);
    });

    return io;
}

export function emitToUser(userId, event, payload) {
    if (io) io.to(`user:${String(userId)}`).emit(event, payload);
}