import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { asList, chatsApi } from "../api/services.js";
import { connectSocket } from "../api/socket.js";
import Avatar from "../components/Avatar.jsx";
import { SendIcon } from "../components/Icons.jsx";
import { useApp } from "../context/useApp.js";
import { useChat } from "../context/useChat.js";
import { useInfiniteScroll } from "../hooks/useInfiniteScroll.js";
import { shortTimeAgo } from "../utils/format.js";
import { cn, userPath } from "../utils/helpers.js";

/* ------------------------------ Inbox list ------------------------------ */
function ConversationList() {
    const [items, setItems] = useState(null);

    const load = useCallback(async () => {
        try {
            const res = await chatsApi.list();
            setItems(res?.conversations || []);
        } catch {
            setItems([]);
        }
    }, []);

    useEffect(() => {
        let active = true;
        chatsApi
            .list()
            .then((res) => {
                if (active) setItems(res?.conversations || []);
            })
            .catch(() => {
                if (active) setItems([]);
            });

        const socket = connectSocket();
        socket.on("message:new", load);
        return () => {
            active = false;
            socket.off("message:new", load);
        };
    }, [load]);

    return (
        <div className="rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-6">
            <h1 className="mb-4 font-serif text-2xl font-bold text-ink">Messages</h1>

            {items === null ? (
                <div className="animate-pulse space-y-3">
                    <div className="h-14 rounded-xl bg-elevated" />
                    <div className="h-14 rounded-xl bg-elevated" />
                </div>
            ) : items.length === 0 ? (
                <div className="rounded-xl border border-dashed border-line bg-elevated/50 px-4 py-10 text-center">
                    <p className="text-sm font-semibold text-ink-soft">No conversations yet</p>
                    <p className="mt-1 text-xs text-ink-muted">
                        Open someone&apos;s profile and press <b>Message</b> to start chatting.
                    </p>
                </div>
            ) : (
                <ul className="space-y-1">
                    {items.map((conv) => (
                        <li key={conv._id}>
                            <Link
                                to={`/messages/${conv._id}`}
                                className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-hover"
                            >
                                <Avatar
                                    name={conv.other?.username}
                                    src={conv.other?.avatar}
                                    color="#38b6ff"
                                    size="lg"
                                    showInitial
                                />
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-center justify-between gap-2">
                                        <p className="truncate text-sm font-bold text-ink">
                                            u/{conv.other?.username || "unknown"}
                                        </p>
                                        <span className="shrink-0 text-[11px] text-ink-muted">
                                            {shortTimeAgo(conv.lastMessageAt)}
                                        </span>
                                    </div>
                                    <p
                                        className={cn(
                                            "truncate text-xs",
                                            conv.unreadCount > 0 ? "font-semibold text-ink" : "text-ink-muted",
                                        )}
                                    >
                                        {conv.lastMessage?.body}
                                    </p>
                                </div>
                                {conv.unreadCount > 0 && (
                                    <span className="min-w-5 rounded-full bg-reddit px-1.5 text-center text-[11px] leading-5 font-bold text-white">
                                        {conv.unreadCount}
                                    </span>
                                )}
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

/* ----------------------------- One conversation ----------------------------- */
function ChatThread({ conversationId }) {
    const { user, notify } = useApp();
    const { refreshUnread } = useChat();
    const myId = String(user.id);

    const [other, setOther] = useState(null);
    const [messages, setMessages] = useState([]); // oldest -> newest
    const [nextCursor, setNextCursor] = useState(null);
    const [status, setStatus] = useState("loading"); // loading | ready | error
    const [loadingOlder, setLoadingOlder] = useState(false);
    const [peerReadAt, setPeerReadAt] = useState(null);
    const [draft, setDraft] = useState("");
    const [sending, setSending] = useState(false);

    const listRef = useRef(null);
    const keepHeightRef = useRef(null);

    const markRead = useCallback(() => {
        chatsApi.markRead(conversationId).then(refreshUnread).catch(() => { });
    }, [conversationId, refreshUnread]);

    // 1) first page of history
    useEffect(() => {
        let active = true;

        Promise.all([
            chatsApi.get(conversationId),
            chatsApi.messages(conversationId, { limit: 30 }),
        ])
            .then(([conv, page]) => {
                if (!active) return;
                const items = asList(page).slice().reverse();
                const readByPeer = items
                    .filter((m) => String(m.sender) === myId && m.readAt)
                    .map((m) => m.readAt);

                setOther(conv?.conversation?.other || null);
                setMessages(items);
                setNextCursor(page?.pagination?.hasNextPage ? page.pagination.after : null);
                setPeerReadAt(readByPeer.length ? readByPeer[readByPeer.length - 1] : null);
                setStatus("ready");
                markRead();
            })
            .catch(() => {
                if (active) setStatus("error");
            });

        return () => {
            active = false;
        };
    }, [conversationId, myId, markRead]);

    // 2) real-time events
    useEffect(() => {
        const socket = connectSocket();

        const onNew = (msg) => {
            if (String(msg.conversation) !== String(conversationId)) return;
            setMessages((prev) => (prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]));
            if (String(msg.sender) !== myId) markRead();
        };
        const onRead = ({ conversation }) => {
            if (String(conversation) === String(conversationId)) {
                setPeerReadAt(new Date().toISOString());
            }
        };

        socket.on("message:new", onNew);
        socket.on("message:read", onRead);
        return () => {
            socket.off("message:new", onNew);
            socket.off("message:read", onRead);
        };
    }, [conversationId, myId, markRead]);

    // 3) older messages load automatically when you scroll to the top
    const loadOlder = useCallback(async () => {
        if (!nextCursor || loadingOlder) return;
        setLoadingOlder(true);
        try {
            const page = await chatsApi.messages(conversationId, { limit: 30, after: nextCursor });
            const older = asList(page).slice().reverse();
            keepHeightRef.current = listRef.current?.scrollHeight ?? null;
            setMessages((prev) => {
                const seen = new Set(prev.map((m) => m._id));
                return [...older.filter((m) => !seen.has(m._id)), ...prev];
            });
            setNextCursor(page?.pagination?.hasNextPage ? page.pagination.after : null);
        } finally {
            setLoadingOlder(false);
        }
    }, [conversationId, loadingOlder, nextCursor]);

    const topSentinelRef = useInfiniteScroll({
        hasMore: Boolean(nextCursor),
        loading: status !== "ready" || loadingOlder,
        onLoadMore: loadOlder,
    });

    // keep the view at the bottom for new messages, but don't jump when older ones are prepended
    useLayoutEffect(() => {
        const el = listRef.current;
        if (!el) return;
        if (keepHeightRef.current != null) {
            el.scrollTop = el.scrollHeight - keepHeightRef.current;
            keepHeightRef.current = null;
        } else {
            el.scrollTop = el.scrollHeight;
        }
    }, [messages, status]);

    const send = async () => {
        const body = draft.trim();
        if (!body || sending) return;
        setSending(true);
        try {
            const res = await chatsApi.send(conversationId, body);
            const msg = res?.chatMessage;
            if (msg) {
                setMessages((prev) => (prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]));
            }
            setDraft("");
        } catch (err) {
            notify(err?.message || "Could not send message.", "error");
        } finally {
            setSending(false);
        }
    };

    const lastMine = [...messages].reverse().find((m) => String(m.sender) === myId);

    return (
        <div className="flex h-[calc(100dvh-9rem)] min-h-[420px] flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
            {/* Header */}
            <div className="flex items-center gap-3 border-b border-line px-4 py-3">
                <Link
                    to="/messages"
                    aria-label="Back to messages"
                    className="rounded-full px-2 py-1 text-sm font-bold text-ink-soft hover:bg-hover"
                >
                    &larr;
                </Link>
                <Avatar name={other?.username} src={other?.avatar} color="#38b6ff" size="md" showInitial />
                {other ? (
                    <Link
                        to={userPath(other.username)}
                        className="truncate text-sm font-bold text-ink hover:text-reddit"
                    >
                        u/{other.username}
                    </Link>
                ) : (
                    <span className="text-sm font-bold text-ink-muted">Conversation</span>
                )}
            </div>

            {/* Messages */}
            {status === "loading" && (
                <div className="flex-1 animate-pulse space-y-3 p-4">
                    <div className="h-10 w-2/3 rounded-2xl bg-elevated" />
                    <div className="ml-auto h-10 w-1/2 rounded-2xl bg-elevated" />
                </div>
            )}

            {status === "error" && (
                <div className="flex flex-1 items-center justify-center p-6 text-center">
                    <div>
                        <p className="font-serif text-lg font-bold text-ink">Conversation not found</p>
                        <Link to="/messages" className="mt-2 inline-block text-sm font-bold text-reddit hover:underline">
                            Back to messages
                        </Link>
                    </div>
                </div>
            )}

            {status === "ready" && (
                <div ref={listRef} className="flex-1 space-y-1.5 overflow-y-auto px-4 py-3">
                    <div ref={topSentinelRef} className="h-px" />
                    {loadingOlder && (
                        <p className="py-1 text-center text-xs text-ink-muted">Loading earlier messages...</p>
                    )}

                    {messages.length === 0 && (
                        <p className="py-10 text-center text-sm text-ink-muted">
                            Say hi to u/{other?.username || "them"} 👋
                        </p>
                    )}

                    {messages.map((m) => {
                        const mine = String(m.sender) === myId;
                        const seen =
                            mine &&
                            lastMine?._id === m._id &&
                            (m.readAt || (peerReadAt && m.createdAt <= peerReadAt));

                        return (
                            <div key={m._id} className={cn("flex flex-col", mine ? "items-end" : "items-start")}>
                                <div
                                    className={cn(
                                        "max-w-[80%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed break-words whitespace-pre-wrap",
                                        mine ? "bg-reddit text-white" : "bg-elevated text-ink",
                                    )}
                                >
                                    {m.body}
                                </div>
                                <span className="mt-0.5 px-1 text-[10px] text-ink-muted">
                                    {shortTimeAgo(m.createdAt)}
                                    {seen ? " · Seen" : ""}
                                </span>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Composer */}
            {status === "ready" && (
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        send();
                    }}
                    className="flex items-end gap-2 border-t border-line bg-elevated px-3 py-2.5"
                >
                    <textarea
                        rows={1}
                        value={draft}
                        maxLength={2000}
                        onChange={(e) => setDraft(e.target.value)}
                        onKeyDown={(e) => {
                            // Enter sends, Shift+Enter makes a new line
                            if (e.key === "Enter" && !e.shiftKey) {
                                e.preventDefault();
                                send();
                            }
                        }}
                        placeholder="Write a message..."
                        className="max-h-32 min-h-10 flex-1 resize-none rounded-2xl border border-line bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-reddit focus:outline-none"
                    />
                    <button
                        type="submit"
                        disabled={!draft.trim() || sending}
                        aria-label="Send message"
                        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-reddit text-white transition-colors hover:bg-reddit-hover disabled:opacity-50"
                    >
                        <SendIcon className="h-4 w-4" />
                    </button>
                </form>
            )}
        </div>
    );
}

/* --------------------------------- Page --------------------------------- */
export default function ChatPage() {
    const { conversationId } = useParams();
    const { user, authReady, openAuthModal, setPageContext } = useApp();

    // clears the sidebar actions left over from the previous page
    useEffect(() => {
        setPageContext({ mode: "chat" });
    }, [setPageContext]);

    if (!authReady) return null;

    if (!user) {
        return (
            <div className="rounded-2xl border border-line bg-surface p-8 text-center shadow-card">
                <h1 className="font-serif text-xl font-bold text-ink">Sign in to see your messages</h1>
                <button
                    type="button"
                    onClick={() => openAuthModal("login")}
                    className="mt-4 rounded-full bg-reddit px-5 py-2 text-sm font-bold text-white hover:bg-reddit-hover"
                >
                    Log In
                </button>
            </div>
        );
    }

    return conversationId ? (
        <ChatThread key={conversationId} conversationId={conversationId} />
    ) : (
        <ConversationList />
    );
}