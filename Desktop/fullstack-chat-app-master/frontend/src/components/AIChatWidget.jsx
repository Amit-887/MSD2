import { useState, useRef } from "react";
import { axiosInstance } from "../lib/axios";
import { MessageSquare, X, Send } from "lucide-react";

const AIChatWidget = () => {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([
    { role: "assistant", content: "Hi! I’m your AI assistant. How can I help?" },
  ]);
  const listRef = useRef(null);

  const ask = async () => {
    if (!input.trim() || busy) return;
    const userMsg = { role: "user", content: input.trim() };
    setMessages((m) => [...m, userMsg]);
    setInput("");
    setBusy(true);
    try {
      const res = await axiosInstance.post("/ai/chat", {
        messages: [...messages, userMsg].map((m) => ({ role: m.role, content: m.content })),
      });
      const text = res.data?.text || "(no response)";
      setMessages((m) => [...m, { role: "assistant", content: text }]);
    } catch (e) {
      setMessages((m) => [
        ...m,
        { role: "assistant", content: "Sorry, I couldn’t process that request." },
      ]);
    } finally {
      setBusy(false);
      setTimeout(() => listRef.current?.scrollTo({ top: 1e9, behavior: "smooth" }), 50);
    }
  };

  return (
    <>
      {/* Floating button */}
      {!open && (
        <button
          className="fixed bottom-4 right-4 btn btn-primary gap-2 shadow-lg z-40"
          onClick={() => setOpen(true)}
          title="Open AI Assistant"
        >
          <MessageSquare size={18} /> AI
        </button>
      )}

      {open && (
        <div className="fixed bottom-4 right-4 w-full max-w-sm bg-base-100 border border-base-300 rounded-xl shadow-2xl z-40 flex flex-col">
          <div className="p-3 border-b border-base-300 flex items-center justify-between">
            <div className="font-semibold">AI Assistant</div>
            <button className="btn btn-ghost btn-xs" onClick={() => setOpen(false)}>
              <X size={16} />
            </button>
          </div>

          <div ref={listRef} className="p-3 space-y-3 max-h-80 overflow-y-auto">
            {messages.map((m, idx) => (
              <div key={idx} className={`chat ${m.role === "user" ? "chat-end" : "chat-start"}`}>
                <div className="chat-bubble whitespace-pre-wrap">{m.content}</div>
              </div>
            ))}
          </div>

          <div className="p-2 border-t border-base-300">
            <form
              className="flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                ask();
              }}
            >
              <input
                className="input input-bordered flex-1"
                placeholder={busy ? "Thinking..." : "Ask anything"}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={busy}
              />
              <button className="btn btn-primary" type="submit" disabled={busy}>
                <Send size={16} />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

export default AIChatWidget;
