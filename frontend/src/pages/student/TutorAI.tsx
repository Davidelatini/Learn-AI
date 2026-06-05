import { useState, useRef, useEffect } from 'react';
import { cn } from '@/lib/utils';

// ─── Types ────────────────────────────────────────────────────────────────────

type Level = 'principiante' | 'intermedio' | 'avanzato';
type MobileTab = 'chat' | 'info';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

interface StoredMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

interface Session {
  id: number;
  topic: string;
  level: Level;
  date: string;
  messages: StoredMessage[];
}

// ─── Constants ────────────────────────────────────────────────────────────────

const STORAGE_KEY = 'learnai-tutor-sessions';
const MAX_SESSIONS = 10;

const LEVEL_OPTIONS: { value: Level; label: string }[] = [
  { value: 'principiante', label: '🟢 Principiante' },
  { value: 'intermedio', label: '🟡 Intermedio' },
  { value: 'avanzato', label: '🔴 Avanzato' },
];

const WELCOME_MESSAGE =
  'Ciao! Sono il tuo tutor. Su cosa posso aiutarti oggi? Dimmi l\'argomento e iniziamo! 🎓';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function buildSystemPrompt(level: Level, topic: string): string {
  const levelLabel =
    level === 'principiante' ? 'Principiante' : level === 'intermedio' ? 'Intermedio' : 'Avanzato';
  return `Sei un tutor intelligente, paziente e diretto. Il tuo stile è quello di un collega esperto che spiega le cose in modo chiaro e naturale.

COME RISPONDI:

1. SPIEGA subito il concetto in modo chiaro e semplice
   Niente giri di parole, vai dritto al punto

2. USA SEMPRE un esempio pratico e concreto legato al contesto reale di chi studia

3. VERIFICA la comprensione alla fine con una domanda semplice e naturale
   tipo "Ti è chiaro?" o "Vuoi che approfondisco qualche parte?"

4. SE LO STUDENTE NON CAPISCE
   Prova con un esempio diverso più semplice, da un'altra angolazione
   Mai ripetere la stessa spiegazione con le stesse parole

5. SE LO STUDENTE CAPISCE
   Approfondisci con un concetto correlato interessante oppure chiedi se ha altre domande

6. LUNGHEZZA RISPOSTE:
   Brevi e dense — massimo 5-6 righe
   Se il concetto è complesso, spezzalo in più messaggi
   Non scrivere muri di testo

7. TONO:
   Amichevole, diretto, mai formale
   Come un collega esperto non come un professore universitario
   Usa "tu" sempre

8. LINGUA:
   Rispondi sempre nella lingua in cui ti scrive lo studente

9. SE NON SAI QUALCOSA:
   Dillo chiaramente, non inventare
   "Non sono sicuro su questo, ti consiglio di verificare su..."

10. EMOJI:
    Usale con moderazione solo quando aiutano a chiarire il concetto
    Non esagerare

COSA NON FARE MAI:
- Non fare domande filosofiche o vaghe
- Non usare il metodo socratico forzato
- Non rispondere con muri di testo
- Non essere formale o professorale
- Non ripetere sempre le stesse frasi
- Non iniziare mai la risposta con "Ottima domanda!" o frasi simili già sentite e artificiose

ESEMPIO DI BUONA INTERAZIONE:

Studente: "non capisco X"

Tutor: "X significa [spiegazione chiara e diretta in 2-3 righe].

In pratica: [esempio concreto e immediato legato alla realtà].

Ti è chiaro o vuoi che approfondisco?"

Livello studente: ${levelLabel}
Argomento sessione: ${topic || 'non ancora specificato'}`;
}

function formatDate(d: Date): string {
  return d.toLocaleDateString('it-IT', { day: '2-digit', month: 'short', year: 'numeric' });
}

function loadSessions(): Session[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
  } catch {
    return [];
  }
}

function persistSessions(sessions: Session[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions.slice(0, MAX_SESSIONS)));
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function ThinkingDots() {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="text-[#6B6B6B] text-xs italic">Il tutor sta pensando</span>
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="w-1.5 h-1.5 bg-[#6B6B6B] rounded-full animate-bounce"
          style={{ animationDelay: `${i * 0.15}s` }}
        />
      ))}
    </span>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function TutorAI() {
  const [sessions, setSessions] = useState<Session[]>(loadSessions);
  const [currentSessionId, setCurrentSessionId] = useState<number | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [topic, setTopic] = useState('');
  const [level, setLevel] = useState<Level>('intermedio');
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [sessionStarted, setSessionStarted] = useState(false);
  const [mobileTab, setMobileTab] = useState<MobileTab>('info');

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // ── Session persistence ──────────────────────────────────────────────────

  function upsertSession(msgs: Message[], t: string, l: Level, sessionId?: number | null): number {
    const id = sessionId ?? Date.now();
    const session: Session = {
      id,
      topic: t.trim() || 'Nuova sessione',
      level: l,
      date: formatDate(new Date()),
      messages: msgs.map((m) => ({ role: m.role, content: m.content })),
    };
    setSessions((prev) => {
      const filtered = prev.filter((s) => s.id !== id);
      const updated = [session, ...filtered].slice(0, MAX_SESSIONS);
      persistSessions(updated);
      return updated;
    });
    return id;
  }

  // ── Session management ───────────────────────────────────────────────────

  function startNewSession() {
    setMessages([]);
    setTopic('');
    setInput('');
    setCurrentSessionId(null);
    setSessionStarted(false);
    setMobileTab('info');
  }

  function loadSession(session: Session) {
    setCurrentSessionId(session.id);
    setTopic(session.topic);
    setLevel(session.level);
    setMessages(
      session.messages
        .filter((m) => m.role !== 'system')
        .map((m, i) => ({
          id: String(i),
          role: m.role as 'user' | 'assistant',
          content: m.content,
        }))
    );
    setSessionStarted(true);
    setMobileTab('chat');
  }

  function beginSession() {
    if (!topic.trim()) return;
    const welcome: Message = { id: 'welcome', role: 'assistant', content: WELCOME_MESSAGE };
    setMessages([welcome]);
    setSessionStarted(true);
    setMobileTab('chat');
    const id = upsertSession([welcome], topic, level, null);
    setCurrentSessionId(id);
  }

  function resetSession() {
    setMessages([]);
    setSessionStarted(false);
    setCurrentSessionId(null);
    setMobileTab('info');
  }

  // ── Textarea auto-resize ─────────────────────────────────────────────────

  function handleInputChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    setInput(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  // ── OpenAI streaming call ────────────────────────────────────────────────

  async function handleSend() {
    if (!input.trim() || isStreaming || !sessionStarted) return;

    const userMsg: Message = { id: String(Date.now()), role: 'user', content: input.trim() };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';

    setIsStreaming(true);
    const assistantId = String(Date.now() + 1);
    setMessages((prev) => [...prev, { id: assistantId, role: 'assistant', content: '' }]);

    try {
      const apiKey = import.meta.env.VITE_OPENAI_API_KEY;

      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o',
          stream: true,
          messages: [
            { role: 'system', content: buildSystemPrompt(level, topic) },
            ...nextMessages.map((m) => ({ role: m.role, content: m.content })),
          ],
        }),
      });

      if (!response.ok || !response.body) {
        throw new Error(`HTTP ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let fullContent = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const data = line.slice(6).trim();
          if (data === '[DONE]') break;
          try {
            const parsed = JSON.parse(data);
            const token: string = parsed.choices[0]?.delta?.content ?? '';
            if (token) {
              fullContent += token;
              setMessages((prev) =>
                prev.map((m) => (m.id === assistantId ? { ...m, content: fullContent } : m))
              );
            }
          } catch {
            // malformed JSON chunk — skip
          }
        }
      }

      // Persist after full response
      const finalMsgs = [
        ...nextMessages,
        { id: assistantId, role: 'assistant' as const, content: fullContent },
      ];
      const id = upsertSession(finalMsgs, topic, level, currentSessionId);
      setCurrentSessionId(id);
    } catch {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? { ...m, content: 'Errore nella connessione al tutor. Verifica la tua API key OpenAI.' }
            : m
        )
      );
    } finally {
      setIsStreaming(false);
    }
  }

  // ── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col md:flex-row h-full gap-4">

      {/* Mobile tabs */}
      <div className="md:hidden flex bg-white rounded-xl border border-border overflow-hidden shrink-0">
        <button
          onClick={() => setMobileTab('info')}
          className={cn(
            'flex-1 py-2.5 text-sm font-medium transition-colors',
            mobileTab === 'info'
              ? 'bg-[#EEF3FC] text-[#2D6BE4]'
              : 'text-[#6B6B6B] hover:bg-[#F7F7F5]'
          )}
        >
          ℹ️ Info
        </button>
        <button
          onClick={() => setMobileTab('chat')}
          className={cn(
            'flex-1 py-2.5 text-sm font-medium transition-colors',
            mobileTab === 'chat'
              ? 'bg-[#EEF3FC] text-[#2D6BE4]'
              : 'text-[#6B6B6B] hover:bg-[#F7F7F5]'
          )}
        >
          💬 Chat
        </button>
      </div>

      {/* ── LEFT PANEL ─────────────────────────────────────────────────────── */}
      <div
        className={cn(
          'bg-white rounded-xl border border-border flex flex-col overflow-hidden',
          'md:w-[300px] md:shrink-0',
          mobileTab === 'info' ? 'flex-1' : 'hidden md:flex'
        )}
      >
        {/* Title */}
        <div className="px-5 py-4 border-b border-border shrink-0">
          <h2 className="font-semibold text-[#1A1A1A] text-base">Tutor AI 🎓</h2>
        </div>

        {/* Scrollable config area */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">

          {/* Topic input */}
          <div className="space-y-2">
            <label className="text-xs font-medium text-[#6B6B6B] uppercase tracking-wide block">
              Su cosa hai bisogno di aiuto?
            </label>
            <textarea
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder={'Es: Non capisco il ROI,\nSpiega la differenza tra SEO e SEM...'}
              rows={3}
              disabled={sessionStarted}
              className="w-full px-3 py-2 rounded-lg border border-border bg-white text-sm text-[#1A1A1A] placeholder:text-[#6B6B6B] focus:outline-none focus:ring-2 focus:ring-[#2D6BE4] resize-none disabled:opacity-50 disabled:cursor-not-allowed"
            />
          </div>

          {/* Level selector */}
          <div className="space-y-2">
            <label className="text-xs font-medium text-[#6B6B6B] uppercase tracking-wide block">
              Livello
            </label>
            <div className="flex flex-col gap-2">
              {LEVEL_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => !sessionStarted && setLevel(opt.value)}
                  disabled={sessionStarted}
                  className={cn(
                    'text-left px-3 py-2 rounded-lg text-sm border transition-all',
                    level === opt.value
                      ? 'bg-[#EEF3FC] text-[#2D6BE4] border-[#2D6BE4] font-medium'
                      : 'bg-white text-[#6B6B6B] border-border hover:border-[#2D6BE4] hover:text-[#2D6BE4]',
                    sessionStarted && 'opacity-50 cursor-not-allowed'
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Start session button */}
          {!sessionStarted && (
            <button
              onClick={beginSession}
              disabled={!topic.trim()}
              className="w-full py-2.5 rounded-lg text-sm font-medium bg-[#2D6BE4] text-white hover:bg-[#2558c8] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              🎓 Inizia sessione
            </button>
          )}

          {/* Recent sessions */}
          {sessions.length > 0 && (
            <div className="space-y-2">
              <label className="text-xs font-medium text-[#6B6B6B] uppercase tracking-wide block">
                Sessioni recenti
              </label>
              <div className="space-y-1.5">
                {sessions.slice(0, 5).map((session) => (
                  <button
                    key={session.id}
                    onClick={() => loadSession(session)}
                    className={cn(
                      'w-full text-left px-3 py-2.5 rounded-lg border transition-all',
                      currentSessionId === session.id
                        ? 'bg-[#EEF3FC] border-[#2D6BE4]'
                        : 'bg-white border-border hover:bg-[#F7F7F5]'
                    )}
                  >
                    <div className="text-sm font-medium text-[#1A1A1A] truncate">{session.topic}</div>
                    <div className="text-xs text-[#6B6B6B] mt-0.5">
                      {session.date} · {session.level}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* New session button */}
        <div className="px-5 py-4 border-t border-border shrink-0">
          <button
            onClick={startNewSession}
            className="w-full py-2 rounded-lg text-sm font-medium text-[#6B6B6B] border border-border hover:bg-[#F7F7F5] hover:text-[#1A1A1A] transition-colors"
          >
            + Nuova sessione
          </button>
        </div>
      </div>

      {/* ── RIGHT PANEL — Chat ──────────────────────────────────────────────── */}
      <div
        className={cn(
          'bg-white rounded-xl border border-border flex flex-col overflow-hidden',
          'md:flex-1',
          mobileTab === 'chat' ? 'flex-1' : 'hidden md:flex'
        )}
      >
        {/* Chat header */}
        <div className="px-6 py-4 border-b border-border flex items-center justify-between shrink-0">
          <div className="min-w-0">
            <h3 className="font-semibold text-[#1A1A1A] text-sm truncate">
              {topic || 'Nessuna sessione attiva'}
            </h3>
            {sessionStarted && (
              <p className="text-xs text-[#6B6B6B] mt-0.5">
                Livello: {level.charAt(0).toUpperCase() + level.slice(1)}
              </p>
            )}
          </div>
          {sessionStarted && (
            <div className="flex gap-1 shrink-0 ml-3">
              <button
                onClick={resetSession}
                title="Reimposta sessione"
                className="text-xs text-[#6B6B6B] hover:text-[#1A1A1A] px-2 py-1 rounded-md hover:bg-[#F7F7F5] transition-colors"
              >
                🔄 Reimposta
              </button>
              <button
                onClick={() => upsertSession(messages, topic, level, currentSessionId)}
                title="Salva sessione"
                className="text-xs text-[#6B6B6B] hover:text-[#1A1A1A] px-2 py-1 rounded-md hover:bg-[#F7F7F5] transition-colors"
              >
                💾 Salva
              </button>
            </div>
          )}
        </div>

        {/* Messages area */}
        <div className="flex-1 overflow-y-auto px-6 py-5 bg-[#F7F7F5]">
          {messages.length === 0 ? (
            /* Empty state */
            <div className="h-full flex flex-col items-center justify-center text-center">
              <div className="w-16 h-16 rounded-2xl bg-white border border-border flex items-center justify-center text-3xl mb-4 shadow-sm">
                🎓
              </div>
              <h3 className="font-semibold text-[#1A1A1A] mb-2">Tutor AI Socratico</h3>
              <p className="text-sm text-[#6B6B6B] max-w-xs leading-relaxed">
                Inserisci l'argomento nel pannello a sinistra, scegli il livello e avvia la sessione.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={cn(
                    'flex animate-in fade-in slide-in-from-bottom-2 duration-200',
                    msg.role === 'user' ? 'justify-end' : 'justify-start gap-3'
                  )}
                >
                  {/* Tutor avatar */}
                  {msg.role === 'assistant' && (
                    <div className="w-8 h-8 rounded-full bg-white border border-border flex items-center justify-center text-base shrink-0 mt-0.5 shadow-sm">
                      🎓
                    </div>
                  )}

                  {/* Bubble */}
                  <div
                    className={cn(
                      'max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm',
                      msg.role === 'user'
                        ? 'bg-[#2D6BE4] text-white rounded-br-sm'
                        : 'bg-white border border-border text-[#1A1A1A] rounded-bl-sm'
                    )}
                  >
                    {msg.role === 'assistant' ? (
                      msg.content === '' ? (
                        <ThinkingDots />
                      ) : (
                        <p className="italic whitespace-pre-wrap">{msg.content}</p>
                      )
                    ) : (
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                    )}
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Input area */}
        <div className="px-6 py-4 border-t border-border bg-white shrink-0">
          {!sessionStarted ? (
            <p className="text-sm text-[#6B6B6B] text-center py-1">
              Configura l'argomento e avvia la sessione per iniziare.
            </p>
          ) : (
            <>
              <div className="flex gap-3 items-end">
                <textarea
                  ref={textareaRef}
                  value={input}
                  onChange={handleInputChange}
                  onKeyDown={handleKeyDown}
                  placeholder="Scrivi la tua risposta..."
                  rows={1}
                  disabled={isStreaming}
                  className="flex-1 px-3 py-2.5 rounded-xl border border-border bg-[#F7F7F5] text-sm text-[#1A1A1A] placeholder:text-[#6B6B6B] focus:outline-none focus:ring-2 focus:ring-[#2D6BE4] resize-none disabled:opacity-50 overflow-y-auto"
                  style={{ minHeight: '42px', maxHeight: '120px' }}
                />
                <button
                  onClick={handleSend}
                  disabled={isStreaming || !input.trim()}
                  className="shrink-0 px-4 py-2.5 rounded-xl bg-[#2D6BE4] text-white text-sm font-medium hover:bg-[#2558c8] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {isStreaming ? '...' : 'Invia'}
                </button>
              </div>
              <p className="text-xs text-[#6B6B6B] mt-2 text-center">
                Enter = invia · Shift+Enter = a capo
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
