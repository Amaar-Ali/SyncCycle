import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

export type Reaction = { emoji: string; by: string[] };
export type Attachment = {
  kind: "image" | "video" | "file" | "voice";
  name: string;
  url?: string | undefined;
  duration?: number | undefined;
};

export type Message = {
  id: string;
  author: "me" | "partner";
  text: string;
  at: number;
  editedAt?: number | undefined;
  deleted?: boolean | undefined;
  replyTo?: string | null | undefined;
  reactions: Reaction[];
  attachment?: Attachment | undefined;
  sticker?: string | undefined;
  read?: boolean | undefined;
};

type ChatShape = {
  messages: Message[];
  visibleCount: number;
  loadOlder: () => void;
  hasOlder: boolean;
  send: (payload: Partial<Message> & { text: string }) => void;
  edit: (id: string, text: string) => void;
  remove: (id: string) => void;
  react: (id: string, emoji: string) => void;
  partnerTyping: boolean;
  partnerOnline: boolean;
  setTyping: (v: boolean) => void;
  unread: number;
  markRead: () => void;
  open: boolean;
  setOpen: (v: boolean) => void;
};

const ChatContext = createContext<ChatShape | null>(null);
const KEY = "synccycle.chat.v1";

const seed = (): Message[] => {
  const now = Date.now();
  const m = (o: Partial<Message>, i: number): Message => ({
    id: `s${i}`,
    author: "partner",
    text: "",
    at: now - (30 - i) * 1000 * 60 * 37,
    reactions: [],
    read: true,
    ...o,
  });
  const lines: Partial<Message>[] = [
    { author: "partner", text: "Morning. Tea is on the stove." },
    { author: "me", text: "You're a menace in the best way." },
    { author: "partner", text: "Cramps today? I can move the 6pm." },
    { author: "me", text: "A little. Don't move anything yet.", reactions: [{ emoji: "🤍", by: ["partner"] }] },
    { author: "partner", text: "Picked these up on the way home.", attachment: { kind: "image", name: "peonies.jpg" } },
    { author: "me", text: "Okay that's unfair." },
    { author: "partner", sticker: "🌙", text: "" },
    { author: "partner", text: "Sleep early tonight?", read: false },
  ];
  return lines.map((l, i) => m(l, i + 22));
};

export function ChatProvider({ children }: { children: ReactNode }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [visibleCount, setVisibleCount] = useState(6);
  const [open, setOpen] = useState(false);
  const [partnerTyping, setPartnerTyping] = useState(false);
  const [partnerOnline] = useState(true);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      setMessages(raw ? JSON.parse(raw) : seed());
    } catch {
      setMessages(seed());
    }
  }, []);

  useEffect(() => {
    if (messages.length) localStorage.setItem(KEY, JSON.stringify(messages));
  }, [messages]);

  const unread = useMemo(
    () => messages.filter((m) => m.author === "partner" && !m.read && !m.deleted).length,
    [messages],
  );

  const value: ChatShape = {
    messages,
    visibleCount,
    hasOlder: visibleCount < messages.length,
    loadOlder: () => setVisibleCount((c) => c + 10),
    send: (payload) =>
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          author: "me",
          at: Date.now(),
          reactions: [],
          read: false,
          replyTo: null,
          ...payload,
        },
      ]),
    edit: (id, text) =>
      setMessages((prev) =>
        prev.map((m) => (m.id === id ? { ...m, text, editedAt: Date.now() } : m)),
      ),
    remove: (id) =>
      setMessages((prev) =>
        prev.map((m) =>
          m.id === id ? { ...m, deleted: true, text: "", attachment: undefined, sticker: undefined } : m,
        ),
      ),
    react: (id, emoji) =>
      setMessages((prev) =>
        prev.map((m) => {
          if (m.id !== id) return m;
          const existing = m.reactions.find((r) => r.emoji === emoji);
          if (!existing) return { ...m, reactions: [...m.reactions, { emoji, by: ["me"] }] };
          const mine = existing.by.includes("me");
          const by = mine ? existing.by.filter((b) => b !== "me") : [...existing.by, "me"];
          return {
            ...m,
            reactions: m.reactions
              .map((r) => (r.emoji === emoji ? { ...r, by } : r))
              .filter((r) => r.by.length),
          };
        }),
      ),
    partnerTyping,
    partnerOnline,
    setTyping: (v) => {
      if (!v) return;
      if (typingTimer.current) clearTimeout(typingTimer.current);
      setPartnerTyping(true);
      typingTimer.current = setTimeout(() => setPartnerTyping(false), 1800);
    },
    unread,
    markRead: () =>
      setMessages((prev) => prev.map((m) => (m.author === "partner" ? { ...m, read: true } : m))),
    open,
    setOpen,
  };

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

export function useChat() {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error("useChat must be used within ChatProvider");
  return ctx;
}
