"use client";

import { useState, useRef, useEffect } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import { createClient } from "@/lib/supabase/client";
import { edgeFunctionUrl } from "@/lib/edge-functions";

type ChatMessage = { role: "user" | "assistant"; content: string };

// The AI agent responds in Markdown (headings, bold, bullet lists). Render
// it properly instead of showing raw ** and ### characters — compact
// overrides keep it readable inside a narrow chat bubble.
const markdownComponents: Components = {
  p: (props) => <p className="mb-2 last:mb-0" {...props} />,
  strong: (props) => <strong className="font-semibold" {...props} />,
  em: (props) => <em className="italic" {...props} />,
  ul: (props) => <ul className="mb-2 ml-4 list-disc space-y-1 last:mb-0" {...props} />,
  ol: (props) => <ol className="mb-2 ml-4 list-decimal space-y-1 last:mb-0" {...props} />,
  li: (props) => <li {...props} />,
  h1: (props) => <p className="mb-1 mt-2 font-semibold first:mt-0" {...props} />,
  h2: (props) => <p className="mb-1 mt-2 font-semibold first:mt-0" {...props} />,
  h3: (props) => <p className="mb-1 mt-2 font-semibold first:mt-0" {...props} />,
  a: (props) => (
    <a className="underline underline-offset-2" target="_blank" rel="noreferrer" {...props} />
  ),
  code: (props) => <code className="rounded bg-black/10 px-1 py-0.5 text-xs" {...props} />,
  hr: () => <hr className="my-2 border-slate-300/60" />,
};

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content: "Hi! Ask me about current job or internship listings.",
    },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages, open]);

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    const message = input.trim();
    if (!message || sending) return;

    setMessages((prev) => [...prev, { role: "user", content: message }]);
    setInput("");
    setSending(true);
    setError(null);

    try {
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) throw new Error("Not signed in");

      const res = await fetch(edgeFunctionUrl("chat-proxy"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ message }),
      });

      if (!res.ok) throw new Error(`Chat service returned ${res.status}`);
      const data = await res.json();
      setMessages((prev) => [...prev, { role: "assistant", content: data.reply }]);
    } catch {
      setError("Couldn't reach the assistant. Try again in a moment.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {open && (
        <div className="mb-3 flex h-[min(75vh,42rem)] w-[min(92vw,26rem)] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-5 py-4 text-white">
            <span className="text-base font-semibold">CSO Assistant</span>
            <button onClick={() => setOpen(false)} aria-label="Close chat" className="text-white/80 hover:text-white">
              ✕
            </button>
          </div>
          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto p-5 text-sm">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`max-w-[85%] rounded-lg px-3.5 py-2.5 ${
                  m.role === "user"
                    ? "ml-auto bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-800"
                }`}
              >
                {m.role === "assistant" ? (
                  <ReactMarkdown components={markdownComponents}>{m.content}</ReactMarkdown>
                ) : (
                  m.content
                )}
              </div>
            ))}
            {error && <p className="text-xs text-red-600">{error}</p>}
          </div>
          <form onSubmit={sendMessage} className="flex gap-2 border-t border-slate-200 p-4">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about open jobs…"
              className="flex-1 rounded-md border border-slate-300 px-3 py-2.5 text-sm"
            />
            <button
              type="submit"
              disabled={sending}
              className="rounded-md bg-slate-900 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-60"
            >
              Send
            </button>
          </form>
        </div>
      )}
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-900 text-2xl text-white shadow-lg hover:bg-slate-700"
        aria-label="Toggle chat"
      >
        💬
      </button>
    </div>
  );
}
