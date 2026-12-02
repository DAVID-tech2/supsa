import React, { useEffect, useRef, useState } from 'react';
import { Sparkles, Send, X, Loader2, ShieldCheck, AlertCircle } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: Array<{ title: string; sourceType: string }>;
  provider?: string;
}

export const PharmifyWidget: React.FC = () => {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Hello! I am Mr Supsa, the SUPSA AI Assistant. Ask me about Seeta University Pharmacy Students Association leadership, vision & mission, official notices, or your authorized portal information.',
    },
  ]);

  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open, loading]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    const userMsg: Message = {
      id: String(Date.now()),
      role: 'user',
      content: trimmed,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setError(null);
    setLoading(true);

    try {
      const history = nextMessages
        .filter((m) => m.id !== 'welcome')
        .slice(-8)
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await apiRequest<{
        answer: string;
        sources: Array<{ title: string; sourceType: string }>;
        provider: string;
      }>('/pharmify/chat', {
        method: 'POST',
        body: JSON.stringify({
          question: trimmed,
          history: history.slice(0, -1),
        }),
      });

      setMessages((prev) => [
        ...prev,
        {
          id: String(Date.now() + 1),
          role: 'assistant',
          content: res.answer,
          sources: res.sources,
          provider: res.provider,
        },
      ]);
    } catch (err) {
      setError((err as Error).message || 'Unable to reach Mr Supsa right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {open && (
        <div
          role="dialog"
          aria-label="Mr Supsa AI Assistant"
          className="fixed bottom-36 md:bottom-24 right-4 sm:right-6 z-50 w-[calc(100vw-2rem)] sm:w-[400px] max-h-[70vh] md:max-h-[75vh] flex flex-col rounded-2xl border border-[#E2E8F0] bg-white shadow-2xl overflow-hidden"
        >
          {/* Header */}
          <div className="bg-[#0B2241] text-white px-4 py-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#F59E0B] to-[#D97706] flex items-center justify-center shadow-md">
                <Sparkles className="w-4 h-4 text-[#0B2241]" />
              </div>
              <div>
                <h3 className="font-display font-bold text-sm tracking-wide">
                  Mr Supsa
                </h3>
                <p className="text-[11px] text-[#E0F2FE]/80 flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-[#00AEEF]" />
                  {user ? `Verified: ${user.identifier}` : 'Public SUPSA Knowledge'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close Mr Supsa"
              className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F8FAFC] min-h-[260px]"
          >
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${
                  m.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-[#0B2241] text-white rounded-br-sm'
                      : 'bg-white border border-[#E2E8F0] text-[#0B2241] rounded-bl-sm shadow-sm'
                  }`}
                >
                  {m.content}
                </div>
                {m.sources && m.sources.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1 max-w-[88%]">
                    {m.sources.map((s, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center rounded-md bg-[#E0F2FE] px-2 py-0.5 text-[10px] font-medium text-[#0B2241]"
                      >
                        Source: {s.title}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2 text-xs text-slate-500 bg-white border border-[#E2E8F0] rounded-xl px-3 py-2 w-fit">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#D97706]" />
                Searching verified SUPSA records...
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-[#C81E2B]/30 bg-red-50 px-3 py-2 text-xs text-[#C81E2B]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={sendMessage}
            className="border-t border-[#E2E8F0] bg-white p-3 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Mr Supsa about SUPSA..."
              className="flex-1 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0B2241] focus:border-[#00AEEF] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="inline-flex items-center justify-center rounded-xl bg-gradient-to-br from-[#F59E0B] to-[#D97706] p-2.5 text-[#0B2241] font-semibold hover:brightness-105 disabled:opacity-50 transition"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Bottom-Right Golden Floating Button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Close Mr Supsa AI Assistant' : 'Open Mr Supsa AI Assistant'}
        className="pharmify-glow-btn fixed bottom-20 right-4 md:bottom-6 md:right-6 z-50 w-14 h-14 rounded-full bg-gradient-to-br from-[#FCD34D] via-[#F59E0B] to-[#B45309] text-[#0B2241] flex items-center justify-center border-2 border-[#FEF3C7] hover:scale-105 transition-transform focus:outline-none focus:ring-4 focus:ring-[#F59E0B]/40"
      >
        {open ? (
          <X className="w-6 h-6 text-[#0B2241]" />
        ) : (
          <Sparkles className="w-6 h-6 text-[#0B2241]" />
        )}
      </button>
    </>
  );
};

