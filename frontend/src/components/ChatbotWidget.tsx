import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageCircle, X, Send, Bot, Loader2 } from 'lucide-react';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

const SYSTEM_PROMPT = `Sei un assistente AI integrato nella piattaforma LearnAI, una piattaforma e-learning con funzionalità AI. Aiuta gli utenti a:
- Creare corsi con l'AI (spiega come usare "Crea Corso AI")
- Usare l'Avatar Creator per generare video con avatar
- Usare il Sound Studio per creare musica di sottofondo
- Navigare la piattaforma e risolvere problemi
Rispondi in italiano, in modo conciso e amichevole. Max 3 frasi per risposta.`;

export default function ChatbotWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: 'Ciao! 👋 Sono l\'assistente di LearnAI. Come posso aiutarti?' },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [apiKey] = useState(() => localStorage.getItem('learnai-openai-key') ?? import.meta.env.VITE_OPENAI_API_KEY ?? '');
  const [keyInput, setKeyInput] = useState('');
  const [showKeySetup, setShowKeySetup] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || loading) return;

    const key = apiKey || localStorage.getItem('learnai-openai-key') || '';
    if (!key) { setShowKeySetup(true); return; }

    const newMessages: Message[] = [...messages, { role: 'user', content: text }];
    setMessages(newMessages);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            ...newMessages.map((m) => ({ role: m.role, content: m.content })),
          ],
          max_tokens: 200,
          temperature: 0.7,
        }),
      });
      const data = await res.json();
      const reply = data.choices?.[0]?.message?.content ?? 'Mi dispiace, non ho capito. Riprova.';
      setMessages((prev) => [...prev, { role: 'assistant', content: reply }]);
    } catch {
      setMessages((prev) => [...prev, { role: 'assistant', content: 'Errore di connessione. Verifica la tua API key OpenAI.' }]);
    } finally {
      setLoading(false);
    }
  };

  const saveKey = () => {
    if (!keyInput.trim()) return;
    localStorage.setItem('learnai-openai-key', keyInput.trim());
    setShowKeySetup(false);
    setKeyInput('');
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3">
      {/* Chat window */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 16 }}
            transition={{ duration: 0.2 }}
            className="w-80 bg-white rounded-2xl border border-[#EBEBEB] shadow-[0_16px_48px_rgba(0,0,0,0.14)] overflow-hidden flex flex-col"
            style={{ height: 420 }}
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-[#1B3A6B] to-[#2D6BE4] px-4 py-3.5 flex items-center gap-3 shrink-0">
              <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div className="flex-1">
                <p className="text-white font-semibold text-sm">Assistente LearnAI</p>
                <p className="text-white/60 text-[11px]">Sempre disponibile</p>
              </div>
              <button onClick={() => setOpen(false)} className="text-white/60 hover:text-white transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Key setup */}
            {showKeySetup && (
              <div className="p-4 bg-amber-50 border-b border-amber-100 shrink-0">
                <p className="text-xs font-medium text-amber-800 mb-2">Inserisci API Key OpenAI per chattare</p>
                <div className="flex gap-2">
                  <input
                    type="password"
                    value={keyInput}
                    onChange={(e) => setKeyInput(e.target.value)}
                    placeholder="sk-..."
                    className="flex-1 text-xs border border-amber-200 rounded-lg px-2 py-1.5 font-mono focus:outline-none focus:ring-1 focus:ring-amber-300"
                    onKeyDown={(e) => e.key === 'Enter' && saveKey()}
                  />
                  <button onClick={saveKey} className="px-3 py-1.5 bg-[#2D6BE4] text-white text-xs font-medium rounded-lg">
                    Salva
                  </button>
                </div>
              </div>
            )}

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((m, i) => (
                <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  {m.role === 'assistant' && (
                    <div className="w-6 h-6 rounded-full bg-[#EEF3FC] flex items-center justify-center mr-2 shrink-0 mt-0.5">
                      <Bot className="w-3.5 h-3.5 text-[#2D6BE4]" />
                    </div>
                  )}
                  <div
                    className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-[#2D6BE4] text-white rounded-br-sm'
                        : 'bg-[#F4F4F4] text-[#1A1A1A] rounded-bl-sm'
                    }`}
                  >
                    {m.content}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-[#EEF3FC] flex items-center justify-center shrink-0">
                    <Bot className="w-3.5 h-3.5 text-[#2D6BE4]" />
                  </div>
                  <div className="bg-[#F4F4F4] rounded-2xl rounded-bl-sm px-3.5 py-2.5">
                    <Loader2 className="w-4 h-4 text-[#2D6BE4] animate-spin" />
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {/* Input */}
            <div className="border-t border-[#F0F0F0] px-3 py-3 flex gap-2 shrink-0">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
                placeholder="Scrivi un messaggio..."
                className="flex-1 text-sm border border-[#E8E8E8] rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#2D6BE4]/20 focus:border-[#2D6BE4] placeholder:text-[#CCC] transition-all"
                disabled={loading}
              />
              <button
                onClick={sendMessage}
                disabled={loading || !input.trim()}
                className="w-9 h-9 rounded-xl bg-[#2D6BE4] text-white flex items-center justify-center hover:bg-[#1A55C0] disabled:opacity-40 disabled:cursor-not-allowed transition-all"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* FAB button */}
      <motion.button
        onClick={() => setOpen((v) => !v)}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className="w-14 h-14 rounded-full bg-gradient-to-br from-[#2D6BE4] to-[#1B3A6B] text-white flex items-center justify-center shadow-[0_8px_24px_rgba(45,107,228,0.4)] hover:shadow-[0_12px_32px_rgba(45,107,228,0.5)] transition-shadow"
      >
        <AnimatePresence mode="wait">
          {open ? (
            <motion.div key="x" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.15 }}>
              <X className="w-5 h-5" />
            </motion.div>
          ) : (
            <motion.div key="chat" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }} transition={{ duration: 0.15 }}>
              <MessageCircle className="w-5 h-5" />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.button>
    </div>
  );
}
