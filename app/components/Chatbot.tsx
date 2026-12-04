"use client";

import { useEffect, useRef, useState } from "react";
import {
  ChatBubbleLeftRightIcon,
  XMarkIcon,
  PaperAirplaneIcon,
} from "@heroicons/react/24/outline";

type Message = {
  id: string;
  sender: "bot" | "user";
  text: string;
};

export default function Chatbot() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [wsReady, setWsReady] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const activeBotIdRef = useRef<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      sender: "bot",
      text: "Hi! I'm the JSON Translator Studio assistant. Ask me anything about translating, formats, or QA.",
    },
  ]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading, open]);

  useEffect(() => {
    if (!open || typeof window === "undefined") return;
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const ws = new WebSocket(`${protocol}//${window.location.host}/ws/chat`);
    wsRef.current = ws;

    ws.onopen = () => setWsReady(true);
    ws.onclose = () => setWsReady(false);
    ws.onerror = () => setWsReady(false);

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === "chunk" && typeof data.text === "string") {
          const botId = activeBotIdRef.current;
          if (!botId) return;
          setMessages((prev) => {
            const exists = prev.some((m) => m.id === botId);
            if (!exists) {
              return [...prev, { id: botId, sender: "bot", text: data.text }];
            }
            return prev.map((m) =>
              m.id === botId ? { ...m, text: m.text + data.text } : m
            );
          });
        } else if (data.type === "done") {
          activeBotIdRef.current = null;
          setLoading(false);
        } else if (data.type === "error") {
          const botId = activeBotIdRef.current || `${Date.now()}_err`;
          setMessages((prev) => [
            ...prev.filter((m) => m.id !== botId),
            { id: botId, sender: "bot", text: data.error || "Unable to generate a response." },
          ]);
          activeBotIdRef.current = null;
          setLoading(false);
        }
      } catch {
        // ignore
      }
    };

    return () => {
      ws.close();
      wsRef.current = null;
      setWsReady(false);
    };
  }, [open]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    const userMsg: Message = { id: Date.now().toString(), sender: "user", text: trimmed };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      activeBotIdRef.current = `${Date.now()}_bot`;
      wsRef.current.send(JSON.stringify({ message: trimmed }));
      return;
    }

    // Fallback to HTTP POST /api/chat
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}_bot`,
          sender: "bot",
          text: data.reply || data.error || "Unable to generate a response.",
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { id: `${Date.now()}_bot`, sender: "bot", text: "Network error. Please try again." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open ? (
        <div className="w-80 sm:w-96 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-card)] shadow-2xl overflow-hidden flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
            <div className="flex items-center gap-2">
              <ChatBubbleLeftRightIcon className="w-4 h-4 text-[var(--accent)]" />
              <span className="text-xs font-semibold text-[var(--text-primary)]">
                Studio Assistant
              </span>
              <span
                title={wsReady ? "Live WebSocket connected" : "HTTP mode"}
                className={`h-2 w-2 rounded-full ${wsReady ? "bg-emerald-500" : "bg-zinc-500"}`}
              />
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <XMarkIcon className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="h-64 overflow-y-auto p-3.5 space-y-2.5 text-xs">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.sender === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-lg px-3 py-2 leading-relaxed whitespace-pre-wrap ${
                    m.sender === "user"
                      ? "bg-[var(--accent)] text-white"
                      : "bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)]"
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {loading && !activeBotIdRef.current && (
              <div className="flex justify-start">
                <div className="rounded-lg px-3 py-2 bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)]">
                  Thinking...
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="flex items-center gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a question..."
              className="flex-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
            />
            <button
              type="submit"
              aria-label="Send message"
              className="rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] p-1.5 text-white cursor-pointer"
            >
              <PaperAirplaneIcon className="w-4 h-4" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open Studio Assistant"
          className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white shadow-lg transition cursor-pointer"
        >
          <ChatBubbleLeftRightIcon className="w-6 h-6" />
        </button>
      )}
    </div>
  );
}
