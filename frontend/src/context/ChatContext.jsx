import { useCallback, useEffect, useMemo, useState } from "react";
import { authApi, chatsApi } from "../api/services.js";
import { connectSocket, disconnectSocket } from "../api/socket.js";
import { ChatContext } from "./useChat.js";
import { useApp } from "./useApp.js";

export function ChatProvider({ children }) {
    const { user } = useApp();
    const userId = user?.id;
    const [unread, setUnread] = useState(0);

    const refreshUnread = useCallback(async () => {
        try {
            const res = await chatsApi.unreadCount();
            setUnread(res?.count || 0);
        } catch {
            // ignore: badge is not critical
        }
    }, []);

    useEffect(() => {
        if (!userId) return undefined;
        let active = true;

        const socket = connectSocket();
        chatsApi
            .unreadCount()
            .then((res) => {
                if (active) setUnread(res?.count || 0);
            })
            .catch(() => { });

        const onNewMessage = (msg) => {
            if (String(msg.sender) !== String(userId)) setUnread((n) => n + 1);
        };

        // access token expired while the socket was reconnecting -> refresh it, then retry
        const onConnectError = async (err) => {
            if (err?.message === "unauthorized") {
                const token = await authApi.refresh();
                if (token) socket.connect();
            }
        };

        socket.on("message:new", onNewMessage);
        socket.on("connect_error", onConnectError);

        return () => {
            active = false;
            socket.off("message:new", onNewMessage);
            socket.off("connect_error", onConnectError);
            disconnectSocket();
        };
    }, [userId]);

    const value = useMemo(
        () => ({ unreadCount: userId ? unread : 0, refreshUnread }),
        [unread, userId, refreshUnread],
    );

    return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}