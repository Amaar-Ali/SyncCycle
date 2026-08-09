import { useEffect, useMemo, useRef, useState } from "react";
import { useChat, type Message } from "@/lib/chat-store";
import { cn } from "@/lib/utils";
import {
  Check,
  CheckCheck,
  CornerUpLeft,
  Mic,
  MoreHorizontal,
  Paperclip,
  Search,
  Send,
  Smile,
  X,
} from "lucide-react";

const STICKERS = ["🌙", "☕️", "🫧", "🌾", "🕯️", "🍑"];
const REACTIONS = ["🤍", "✻", "◦", "✓"];

export function ChatDock() {
  const chat = useChat();
  const { open, setOpen, unread } = chat;

  return (
    <>
      <button
        onClick={() => setOpen(!open)}
        aria-label="Open chat"
        className={cn(
          "quiet-ring fixed bottom-24 right-5 z-50 flex h-12 items-center gap-2.5 rounded-full border border-hairline bg-background/95 px-5 text-[0.8125rem] shadow-[0_1px_2px_rgba(0,0,0,0.04),0_12px_28px_-14px_rgba(0,0,0,0.35)] backdrop-blur-xl transition-all duration-400 ease-quiet hover:border-foreground/25 active:scale-[0.97] md:bottom-8 md:right-8",
          open && "opacity-0 pointer-events-none",
        )}
      >
        <span className="relative flex h-2 w-2">
          <span className="absolute inset-0 rounded-full bg-phase-follicular" />
        </span>
        Chat
        {unread ? (
          <span className="ml-1 rounded-full bg-accent px-1.5 py-0.5 text-[0.625rem] font-medium text-accent-foreground tabular-nums">
            {unread}
          </span>
        ) : null}
      </button>

      <div
        onClick={() => setOpen(false)}
        className={cn(
          "fixed inset-0 z-50 bg-foreground/15 backdrop-blur-[2px] transition-opacity duration-400 md:hidden",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      />
      <ChatPanel />
    </>
  );
}

function ChatPanel() {
  const chat = useChat();
  const {
    messages,
    visibleCount,
    hasOlder,
    loadOlder,
    send,
    edit,
    remove,
    react,
    partnerTyping,
    partnerOnline,
    setTyping,
    markRead,
    open,
    setOpen,
  } = chat;

  const [text, setText] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [stickers, setStickers] = useState(false);
  const [recording, setRecording] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const recTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (open) {
      markRead();
      setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), 60);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, messages.length]);

  const shown = useMemo(() => {
    const base = messages.slice(Math.max(messages.length - visibleCount, 0));
    if (!query) return base;
    return messages.filter((m) => m.text.toLowerCase().includes(query.toLowerCase()));
  }, [messages, visibleCount, query]);

  const submit = () => {
    const value = text.trim();
    if (!value) return;
    if (editingId) {
      edit(editingId, value);
      setEditingId(null);
    } else {
      send({ text: value, replyTo });
      setReplyTo(null);
    }
    setText("");
    setTyping(true);
  };

  const startRecording = () => {
    if (recTimer.current) return;
    setRecording(1);
    recTimer.current = setInterval(() => setRecording((s) => s + 1), 1000);
  };
  const stopRecording = () => {
    if (recTimer.current) clearInterval(recTimer.current);
    recTimer.current = null;
    if (recording > 0) {
      send({
        text: "",
        attachment: { kind: "voice", name: "Voice note", duration: recording },
      });
    }
    setRecording(0);
  };

  return (
    <aside
      className={cn(
        "fixed z-50 flex flex-col border-hairline bg-background transition-all duration-500 ease-quiet",
        "inset-x-0 bottom-0 top-16 rounded-t-2xl border-t md:inset-auto md:bottom-8 md:right-8 md:top-auto md:h-[34rem] md:w-[24rem] md:rounded-xl md:border md:shadow-[0_24px_60px_-24px_rgba(0,0,0,0.4)]",
        open
          ? "translate-y-0 opacity-100"
          : "pointer-events-none translate-y-4 opacity-0 md:translate-y-6",
      )}
    >
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-hairline px-5 py-4">
        <div className="min-w-0">
          <p className="truncate text-[0.9375rem]">Partner</p>
          <p className="mt-0.5 flex items-center gap-1.5 text-[0.6875rem] text-muted-foreground">
            <span
              className={cn(
                "h-1.5 w-1.5 rounded-full",
                partnerOnline ? "bg-phase-follicular" : "bg-foreground/25",
              )}
            />
            {partnerTyping ? "typing…" : partnerOnline ? "online" : "last seen recently"}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <IconBtn label="Search" onClick={() => setSearching((v) => !v)}>
            <Search className="h-4 w-4" strokeWidth={1.5} />
          </IconBtn>
          <IconBtn label="Close chat" onClick={() => setOpen(false)}>
            <X className="h-4 w-4" strokeWidth={1.5} />
          </IconBtn>
        </div>
      </header>

      {searching ? (
        <div className="border-b border-hairline px-5 py-3">
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search messages"
            className="quiet-ring w-full bg-transparent text-[0.8125rem] placeholder:text-muted-foreground/70"
          />
        </div>
      ) : null}

      <div className="flex-1 space-y-1 overflow-y-auto px-5 py-5">
        {hasOlder && !query ? (
          <button
            onClick={loadOlder}
            className="quiet-ring mx-auto mb-4 block rounded-full border border-hairline px-3 py-1 text-[0.6875rem] text-muted-foreground transition-colors hover:border-foreground/25 hover:text-foreground"
          >
            Load older
          </button>
        ) : null}

        {shown.map((m) => (
          <Bubble
            key={m.id}
            m={m}
            all={messages}
            onReply={() => setReplyTo(m.id)}
            onEdit={() => {
              setEditingId(m.id);
              setText(m.text);
            }}
            onDelete={() => remove(m.id)}
            onReact={(e) => react(m.id, e)}
          />
        ))}

        {partnerTyping ? (
          <div className="flex items-center gap-1 py-2 pl-1">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="h-1 w-1 animate-pulse rounded-full bg-muted-foreground"
                style={{ animationDelay: `${i * 140}ms` }}
              />
            ))}
          </div>
        ) : null}
        <div ref={endRef} />
      </div>

      {replyTo ? (
        <div className="flex items-center gap-3 border-t border-hairline bg-surface px-5 py-2.5">
          <CornerUpLeft className="h-3.5 w-3.5 shrink-0 text-muted-foreground" strokeWidth={1.4} />
          <p className="min-w-0 flex-1 truncate text-[0.75rem] text-muted-foreground">
            {messages.find((m) => m.id === replyTo)?.text || "Attachment"}
          </p>
          <button onClick={() => setReplyTo(null)} className="quiet-ring text-muted-foreground">
            <X className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
        </div>
      ) : null}

      {stickers ? (
        <div className="flex gap-2 border-t border-hairline px-5 py-3">
          {STICKERS.map((s) => (
            <button
              key={s}
              onClick={() => {
                send({ text: "", sticker: s });
                setStickers(false);
              }}
              className="quiet-ring rounded-md px-2 py-1 text-[1.25rem] transition-transform duration-200 hover:scale-110"
            >
              {s}
            </button>
          ))}
        </div>
      ) : null}

      <footer className="border-t border-hairline px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="flex items-end gap-1.5">
          <IconBtn label="Attach" onClick={() => fileRef.current?.click()}>
            <Paperclip className="h-4 w-4" strokeWidth={1.4} />
          </IconBtn>
          <IconBtn label="Stickers" onClick={() => setStickers((v) => !v)}>
            <Smile className="h-4 w-4" strokeWidth={1.4} />
          </IconBtn>
          <input
            ref={fileRef}
            type="file"
            hidden
            accept="image/*,video/*"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const kind = f.type.startsWith("image")
                ? "image"
                : f.type.startsWith("video")
                  ? "video"
                  : "file";
              send({ text: "", attachment: { kind, name: f.name, url: URL.createObjectURL(f) } });
            }}
          />
          <textarea
            rows={1}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                submit();
              }
            }}
            placeholder={editingId ? "Edit message" : "Message"}
            className="quiet-ring max-h-24 min-h-9 flex-1 resize-none rounded-lg border border-hairline bg-transparent px-3 py-2 text-[0.875rem] leading-snug placeholder:text-muted-foreground/70 focus:border-foreground/25"
          />
          {text.trim() || editingId ? (
            <button
              onClick={submit}
              aria-label="Send"
              className="quiet-ring flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-foreground text-background transition-transform duration-200 active:scale-95"
            >
              <Send className="h-3.5 w-3.5" strokeWidth={1.6} />
            </button>
          ) : (
            <button
              onMouseDown={startRecording}
              onMouseUp={stopRecording}
              onMouseLeave={stopRecording}
              onTouchStart={startRecording}
              onTouchEnd={stopRecording}
              aria-label="Hold to record voice note"
              className={cn(
                "quiet-ring flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-hairline transition-all duration-300",
                recording ? "border-accent bg-accent/10 text-accent" : "text-muted-foreground",
              )}
            >
              {recording ? (
                <span className="text-[0.625rem] tabular-nums">{recording}s</span>
              ) : (
                <Mic className="h-4 w-4" strokeWidth={1.4} />
              )}
            </button>
          )}
        </div>
      </footer>
    </aside>
  );
}

function IconBtn({
  children,
  onClick,
  label,
}: {
  children: React.ReactNode;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className="quiet-ring flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors duration-300 hover:bg-surface hover:text-foreground"
    >
      {children}
    </button>
  );
}

function Bubble({
  m,
  all,
  onReply,
  onEdit,
  onDelete,
  onReact,
}: {
  m: Message;
  all: Message[];
  onReply: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onReact: (emoji: string) => void;
}) {
  const [menu, setMenu] = useState(false);
  const mine = m.author === "me";
  const parent = m.replyTo ? all.find((x) => x.id === m.replyTo) : null;

  return (
    <div
      className={cn("group flex flex-col gap-1 py-1", mine ? "items-end" : "items-start")}
      onMouseLeave={() => setMenu(false)}
    >
      {parent ? (
        <p className="max-w-[80%] truncate border-l border-hairline pl-2 text-[0.6875rem] text-muted-foreground">
          {parent.text || "Attachment"}
        </p>
      ) : null}

      <div className={cn("flex max-w-[85%] items-end gap-1.5", mine && "flex-row-reverse")}>
        {m.sticker ? (
          <span className="px-1 text-[2rem] leading-none">{m.sticker}</span>
        ) : (
          <div
            className={cn(
              "rounded-[14px] px-3 py-2 text-[0.875rem] leading-snug transition-colors",
              mine
                ? "bg-foreground text-background"
                : "bg-surface-strong text-foreground",
              m.deleted && "bg-transparent italic text-muted-foreground ring-1 ring-hairline",
            )}
          >
            {m.deleted ? (
              "Message removed"
            ) : (
              <>
                {m.attachment ? <AttachmentView a={m.attachment} mine={mine} /> : null}
                {m.text ? <p className="whitespace-pre-wrap">{m.text}</p> : null}
                {m.editedAt ? (
                  <span
                    className={cn(
                      "mt-1 block text-[0.625rem]",
                      mine ? "text-background/60" : "text-muted-foreground",
                    )}
                  >
                    edited
                  </span>
                ) : null}
              </>
            )}
          </div>
        )}

        {!m.deleted ? (
          <button
            onClick={() => setMenu((v) => !v)}
            aria-label="Message actions"
            className="quiet-ring mb-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-muted-foreground opacity-0 transition-opacity duration-200 group-hover:opacity-100 focus-visible:opacity-100"
          >
            <MoreHorizontal className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
        ) : null}
      </div>

      {menu ? (
        <div className="fade-quiet flex items-center gap-1 rounded-full border border-hairline bg-background px-2 py-1">
          {REACTIONS.map((r) => (
            <button
              key={r}
              onClick={() => {
                onReact(r);
                setMenu(false);
              }}
              className="quiet-ring rounded-full px-1 text-[0.75rem] transition-transform hover:scale-110"
            >
              {r}
            </button>
          ))}
          <span className="mx-1 h-3 w-px bg-hairline" />
          <MenuAction onClick={() => { onReply(); setMenu(false); }}>Reply</MenuAction>
          {mine ? (
            <>
              <MenuAction onClick={() => { onEdit(); setMenu(false); }}>Edit</MenuAction>
              <MenuAction onClick={() => { onDelete(); setMenu(false); }}>Delete</MenuAction>
            </>
          ) : null}
        </div>
      ) : null}

      {m.reactions.length ? (
        <div className="flex gap-1">
          {m.reactions.map((r) => (
            <span
              key={r.emoji}
              className="rounded-full border border-hairline bg-background px-1.5 py-0.5 text-[0.625rem]"
            >
              {r.emoji} {r.by.length}
            </span>
          ))}
        </div>
      ) : null}

      <span className="flex items-center gap-1 text-[0.625rem] text-muted-foreground">
        {new Date(m.at).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
        {mine ? (
          m.read ? (
            <CheckCheck className="h-3 w-3" strokeWidth={1.5} />
          ) : (
            <Check className="h-3 w-3" strokeWidth={1.5} />
          )
        ) : null}
      </span>
    </div>
  );
}

function MenuAction({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="quiet-ring rounded-full px-2 py-0.5 text-[0.6875rem] text-muted-foreground transition-colors hover:text-foreground"
    >
      {children}
    </button>
  );
}

function AttachmentView({
  a,
  mine,
}: {
  a: NonNullable<Message["attachment"]>;
  mine: boolean;
}) {
  if (a.kind === "image" && a.url) {
    return <img src={a.url} alt={a.name} className="mb-1 max-h-40 rounded-lg object-cover" />;
  }
  if (a.kind === "video" && a.url) {
    return <video src={a.url} controls className="mb-1 max-h-40 rounded-lg" />;
  }
  if (a.kind === "voice") {
    return (
      <span className="flex items-center gap-2">
        <Mic className="h-3.5 w-3.5" strokeWidth={1.5} />
        <span className="flex items-end gap-[2px]">
          {Array.from({ length: 14 }).map((_, i) => (
            <span
              key={i}
              className={cn("w-[2px] rounded-full", mine ? "bg-background/70" : "bg-foreground/40")}
              style={{ height: `${4 + ((i * 7) % 12)}px` }}
            />
          ))}
        </span>
        <span className="text-[0.6875rem] tabular-nums">{a.duration ?? 0}s</span>
      </span>
    );
  }
  return (
    <span className="flex items-center gap-2 text-[0.8125rem]">
      <Paperclip className="h-3.5 w-3.5" strokeWidth={1.5} />
      {a.name}
    </span>
  );
}
