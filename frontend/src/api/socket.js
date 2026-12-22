import { io } from "socket.io-client";
import { getAccessToken } from "./client.js";

let socket = null;

// One shared connection. The token is read again on every (re)connect.
export function connectSocket() {
    if (!socket) {
        socket = io(import.meta.env.VITE_SOCKET_URL || undefined, {
            path: "/socket.io",
            withCredentials: true,
            auth: (cb) => cb({ token: getAccessToken() }),
        });
    }
    return socket;
}

export function disconnectSocket() {
    if (socket) {
        socket.disconnect();
        socket = null;
    }
}