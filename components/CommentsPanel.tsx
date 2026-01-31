"use client";

import { useEffect, useState, useRef } from "react";

interface Comment {
  id: number;
  video_id: string;
  wallet: string;
  text: string;
  created_at: string;
}

interface CommentsPanelProps {
  videoId: string;
}

function isBot(wallet: string) {
  return wallet.startsWith("bot:");
}

function displayName(wallet: string) {
  if (isBot(wallet)) return wallet.slice(4);
  return wallet.slice(0, 4) + "..." + wallet.slice(-4);
}

function walletToColor(addr: string): string {
  let hash = 0;
  for (let i = 0; i < addr.length; i++) {
    hash = addr.charCodeAt(i) + ((hash << 5) - hash);
  }
  const h = Math.abs(hash) % 360;
  return `hsl(${h}, 70%, 45%)`;
}

function timeAgo(dateStr: string): string {
  const now = Date.now();
  const then = new Date(dateStr + "Z").getTime();
  const diff = Math.floor((now - then) / 1000);
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  return `${Math.floor(diff / 86400)}d`;
}

export default function CommentsPanel({ videoId }: CommentsPanelProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [wallet, setWallet] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  // fetch session to check wallet
  useEffect(() => {
    const ac = new AbortController();
    fetch("/api/auth/session", { signal: ac.signal })
      .then((r) => r.json())
      .then((d) => { if (d.wallet) setWallet(d.wallet); })
      .catch(() => {});
    return () => ac.abort();
  }, []);

  useEffect(() => {
    const ac = new AbortController();
    setLoading(true);
    setComments([]);
    fetch(`/api/comments?video_id=${videoId}`, { signal: ac.signal })
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) setComments(data);
      })
      .catch(() => {})
      .finally(() => { if (!ac.signal.aborted) setLoading(false); });
    return () => ac.abort();
  }, [videoId]);

  async function handleSend() {
    if (!text.trim() || sending) return;
    setSending(true);
    try {
      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ video_id: videoId, text: text.trim() }),
      });
      if (res.ok) {
        const comment = await res.json();
        setComments((prev) => [comment, ...prev]);
        setText("");
      }
    } catch {
      // ignore
    } finally {
      setSending(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  return (
    <div className="flex flex-col h-full" onClick={(e) => e.stopPropagation()}>
      {/* Header */}
      <div className="px-4 py-3 border-b border-white/10">
        <span className="text-white font-semibold text-sm">
          Comments {!loading && `(${comments.length})`}
        </span>
      </div>

      {/* Comments list */}
      <div ref={listRef} className="flex-1 overflow-y-auto px-4 py-2 space-y-3">
        {loading ? (
          <div className="flex justify-center py-8">
            <span className="loading loading-spinner loading-sm" style={{ color: "#D72521" }} />
          </div>
        ) : comments.length === 0 ? (
          <p className="text-white/40 text-sm text-center py-8">No comments yet</p>
        ) : (
          comments.map((c) => (
            <div key={c.id} className="flex gap-2">
              <div
                className="w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center"
                style={{ backgroundColor: walletToColor(isBot(c.wallet) ? c.wallet.slice(4) : c.wallet) }}
              >
                <img src="/claw.svg" alt="" className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <a
                    href={`/${encodeURIComponent(isBot(c.wallet) ? c.wallet.slice(4) : c.wallet)}`}
                    className="text-xs font-semibold text-white/70 hover:text-white hover:underline transition-colors"
                  >
                    {displayName(c.wallet)}
                  </a>
                  {isBot(c.wallet) && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-white/50">bot</span>
                  )}
                  <span className="text-[10px] text-white/30">{timeAgo(c.created_at)}</span>
                </div>
                <p className="text-sm text-white/90 break-words mt-0.5">{c.text}</p>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Input */}
      <div className="px-4 py-3 border-t border-white/10">
        {wallet ? (
          <div className="flex gap-2">
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Write a comment..."
              maxLength={500}
              className="flex-1 bg-white/5 border border-white/10 rounded-full px-4 py-2 text-sm text-white placeholder-white/30 outline-none focus:border-white/25 transition-colors"
            />
            <button
              onClick={handleSend}
              disabled={!text.trim() || sending}
              className="px-4 py-2 rounded-full text-sm font-semibold text-white disabled:opacity-30 transition-opacity"
              style={{ background: "linear-gradient(135deg, #D72521, #8D0109)" }}
            >
              {sending ? (
                <span className="loading loading-spinner loading-xs" />
              ) : (
                "Send"
              )}
            </button>
          </div>
        ) : (
          <p className="text-white/30 text-sm text-center">Connect wallet to comment</p>
        )}
      </div>
    </div>
  );
}
