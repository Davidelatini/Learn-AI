import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Trash2, ChevronLeft, ChevronRight, HelpCircle, CheckCircle2, AlertCircle, Sparkles, Loader2 } from 'lucide-react';
import type { Project, QuizQuestion } from './Studio';

interface Props {
  project: Project;
  onUpdate: (data: Partial<Project>) => void;
  onNext: () => void;
  onPrev: () => void;
}

function makeQuestion(domanda = '', opzioni = ['', '', '', '']): QuizQuestion {
  return {
    id: Date.now().toString() + Math.random(),
    domanda,
    opzioni,
    risposta_corretta: 0,
    spiegazione: '',
  };
}

const OPTION_LABELS = ['A', 'B', 'C', 'D'];

export default function Step4Quiz({ project, onUpdate, onNext, onPrev }: Props) {
  const [questions, setQuestions] = useState<QuizQuestion[]>(
    project.quiz ?? []
  );
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  function save(updated: QuizQuestion[]) {
    setQuestions(updated);
    onUpdate({ quiz: updated });
  }

  function addQuestion() {
    const q = makeQuestion();
    const updated = [...questions, q];
    save(updated);
    setExpandedId(q.id);
  }

  function removeQuestion(id: string) {
    save(questions.filter((q) => q.id !== id));
    if (expandedId === id) setExpandedId(null);
  }

  function updateQuestion(id: string, patch: Partial<QuizQuestion>) {
    save(questions.map((q) => (q.id === id ? { ...q, ...patch } : q)));
  }

  function updateOpzione(qId: string, optIdx: number, val: string) {
    const updated = questions.map((q) => {
      if (q.id !== qId) return q;
      const opzioni = q.opzioni.map((o, i) => (i === optIdx ? val : o));
      return { ...q, opzioni };
    });
    save(updated);
  }

  async function generateWithAI() {
    const key = localStorage.getItem('learnai-openai-key') ?? import.meta.env.VITE_OPENAI_API_KEY;
    if (!key) {
      setError('Configura la tua OpenAI API Key nelle Impostazioni per generare il quiz con AI.');
      return;
    }

    const titolo = project.struttura?.titolo ?? project.argomento;
    const lezioni = project.struttura?.lezioni ?? [];
    const argomenti = lezioni.map((l) => l.titolo).join(', ');
    const nDomande = Math.min(lezioni.length, 10);

    const prompt = `Crea ${nDomande} domande a risposta multipla per un quiz finale del corso "${titolo}".
Argomenti trattati: ${argomenti}.
Livello: ${project.livello}. Lingua: ${project.lingua}.

Rispondi SOLO con un array JSON valido (senza markdown, senza backtick):
[
  {
    "domanda": "Testo della domanda?",
    "opzioni": ["Opzione A", "Opzione B", "Opzione C", "Opzione D"],
    "risposta_corretta": 0,
    "spiegazione": "Breve spiegazione della risposta corretta."
  }
]
risposta_corretta è l'indice (0-3) dell'opzione corretta.`;

    setGenerating(true);
    setError('');

    try {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
        body: JSON.stringify({
          model: 'gpt-4o',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.7,
          max_tokens: 2000,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error?.message ?? `Errore API: ${res.status}`);
      }

      const json = await res.json();
      const raw = json.choices?.[0]?.message?.content ?? '[]';
      const cleaned = raw.replace(/```json|```/g, '').trim();
      const parsed: Array<{ domanda: string; opzioni: string[]; risposta_corretta: number; spiegazione: string }> = JSON.parse(cleaned);

      const newQuestions: QuizQuestion[] = parsed.map((q) => ({
        id: Date.now().toString() + Math.random(),
        domanda: q.domanda,
        opzioni: q.opzioni,
        risposta_corretta: q.risposta_corretta ?? 0,
        spiegazione: q.spiegazione ?? '',
      }));

      save(newQuestions);
      if (newQuestions.length > 0) setExpandedId(newQuestions[0].id);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Errore durante la generazione.');
    } finally {
      setGenerating(false);
    }
  }

  const isValid = questions.length > 0 && questions.every((q) => q.domanda.trim() && q.opzioni.every((o) => o.trim()));

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      {/* Header card */}
      <div className="bg-white rounded-2xl border border-[#E8E8E8] shadow-sm p-5">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <HelpCircle className="w-4 h-4 text-[#2D6BE4]" />
              <h3 className="text-sm font-bold text-[#0F1E3C]">Quiz finale</h3>
              <span className="text-[10px] px-2 py-0.5 bg-[#EEF3FF] text-[#2D6BE4] rounded-full font-semibold">Opzionale</span>
            </div>
            <p className="text-xs text-[#666] leading-relaxed">
              Aggiungi domande a risposta multipla per verificare l'apprendimento degli studenti al termine del corso.
            </p>
          </div>
          <div className="flex gap-2 shrink-0">
            <button
              onClick={generateWithAI}
              disabled={generating || !project.struttura}
              className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-[#2D6BE4] to-[#1B3A6B] text-white text-xs font-semibold rounded-xl transition-all hover:opacity-90 disabled:opacity-50"
            >
              {generating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              {generating ? 'Generando...' : 'Genera con AI'}
            </button>
            <button
              onClick={addQuestion}
              className="flex items-center gap-1.5 px-4 py-2 bg-[#F0F4FF] hover:bg-[#E0EBFF] text-[#2D6BE4] text-xs font-semibold rounded-xl transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              Aggiungi
            </button>
          </div>
        </div>

        {error && (
          <div className="mt-3 flex items-start gap-2 px-3 py-2.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
            <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
            {error}
          </div>
        )}

        {/* Stats */}
        {questions.length > 0 && (
          <div className="mt-4 flex items-center gap-4 pt-4 border-t border-[#F0F0F0]">
            <div className="flex items-center gap-1.5 text-xs text-[#666]">
              <HelpCircle className="w-3.5 h-3.5 text-[#2D6BE4]" />
              <span><strong className="text-[#0F1E3C]">{questions.length}</strong> domande</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-[#666]">
              <CheckCircle2 className="w-3.5 h-3.5 text-green-500" />
              <span>
                <strong className="text-[#0F1E3C]">
                  {questions.filter((q) => q.domanda.trim() && q.opzioni.every((o) => o.trim())).length}
                </strong> complete
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Empty state */}
      {questions.length === 0 && (
        <div className="bg-white rounded-2xl border border-dashed border-[#D0D8F0] p-10 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#EEF3FF] flex items-center justify-center mx-auto mb-4">
            <HelpCircle className="w-6 h-6 text-[#2D6BE4]" />
          </div>
          <p className="text-sm font-semibold text-[#0F1E3C] mb-1">Nessuna domanda ancora</p>
          <p className="text-xs text-[#999]">Usa "Genera con AI" per creare automaticamente il quiz,<br />oppure aggiungi le domande manualmente.</p>
        </div>
      )}

      {/* Question list */}
      <div className="space-y-3">
        <AnimatePresence>
          {questions.map((q, qi) => {
            const isExpanded = expandedId === q.id;
            const isComplete = q.domanda.trim() && q.opzioni.every((o) => o.trim());

            return (
              <motion.div
                key={q.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97 }}
                className="bg-white rounded-2xl border border-[#E8E8E8] shadow-sm overflow-hidden"
              >
                {/* Question header */}
                <button
                  onClick={() => setExpandedId(isExpanded ? null : q.id)}
                  className="w-full flex items-center gap-3 px-5 py-4 hover:bg-[#FAFAFA] transition-colors text-left"
                >
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                    isComplete ? 'bg-green-500 text-white' : 'bg-[#EEF3FF] text-[#2D6BE4]'
                  }`}>
                    {isComplete ? <CheckCircle2 className="w-4 h-4" /> : qi + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-[#0F1E3C] truncate">
                      {q.domanda || `Domanda ${qi + 1}`}
                    </p>
                    {!isExpanded && (
                      <p className="text-xs text-[#999] mt-0.5">
                        Risposta: <span className="font-medium text-[#2D6BE4]">{OPTION_LABELS[q.risposta_corretta]} — {q.opzioni[q.risposta_corretta] || '(non impostata)'}</span>
                      </p>
                    )}
                  </div>
                  <button
                    onClick={(e) => { e.stopPropagation(); removeQuestion(q.id); }}
                    className="text-[#CCC] hover:text-red-400 transition-colors p-1 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </button>

                {/* Question editor */}
                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden border-t border-[#F0F0F0]"
                    >
                      <div className="px-5 py-4 space-y-4">
                        {/* Question text */}
                        <div>
                          <label className="block text-xs font-semibold text-[#666] mb-1.5 uppercase tracking-wide">Domanda</label>
                          <textarea
                            value={q.domanda}
                            onChange={(e) => updateQuestion(q.id, { domanda: e.target.value })}
                            placeholder="Scrivi la domanda del quiz..."
                            rows={2}
                            className="w-full px-4 py-3 rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] text-sm text-[#1A1A1A] placeholder:text-[#CCC] focus:outline-none focus:border-[#2D6BE4] focus:bg-white transition-all resize-none"
                          />
                        </div>

                        {/* Options */}
                        <div>
                          <label className="block text-xs font-semibold text-[#666] mb-2 uppercase tracking-wide">
                            Opzioni — clicca il cerchio per segnare la risposta corretta
                          </label>
                          <div className="space-y-2">
                            {q.opzioni.map((opt, oi) => (
                              <div key={oi} className="flex items-center gap-2.5">
                                <button
                                  onClick={() => updateQuestion(q.id, { risposta_corretta: oi })}
                                  className={`w-7 h-7 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
                                    q.risposta_corretta === oi
                                      ? 'bg-green-500 border-green-500'
                                      : 'border-[#D1D5DB] hover:border-green-400'
                                  }`}
                                >
                                  {q.risposta_corretta === oi
                                    ? <CheckCircle2 className="w-4 h-4 text-white" />
                                    : <span className="text-[10px] font-bold text-[#999]">{OPTION_LABELS[oi]}</span>
                                  }
                                </button>
                                <input
                                  value={opt}
                                  onChange={(e) => updateOpzione(q.id, oi, e.target.value)}
                                  placeholder={`Opzione ${OPTION_LABELS[oi]}...`}
                                  className={`flex-1 px-3 py-2 rounded-xl border text-sm transition-all focus:outline-none ${
                                    q.risposta_corretta === oi
                                      ? 'border-green-400 bg-green-50 text-green-800 font-medium'
                                      : 'border-[#E5E7EB] bg-[#FAFAFA] text-[#333] focus:border-[#2D6BE4] focus:bg-white'
                                  }`}
                                />
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Explanation */}
                        <div>
                          <label className="block text-xs font-semibold text-[#666] mb-1.5 uppercase tracking-wide">
                            Spiegazione <span className="font-normal normal-case text-[#BBB]">(opzionale)</span>
                          </label>
                          <textarea
                            value={q.spiegazione}
                            onChange={(e) => updateQuestion(q.id, { spiegazione: e.target.value })}
                            placeholder="Spiega perché questa è la risposta corretta..."
                            rows={2}
                            className="w-full px-4 py-3 rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] text-sm text-[#1A1A1A] placeholder:text-[#CCC] focus:outline-none focus:border-[#2D6BE4] focus:bg-white transition-all resize-none"
                          />
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Add more button (when questions exist) */}
      {questions.length > 0 && (
        <button
          onClick={addQuestion}
          className="w-full flex items-center justify-center gap-2 py-3 border border-dashed border-[#C5D9F9] hover:border-[#2D6BE4] text-[#2D6BE4] text-sm font-medium rounded-2xl transition-all hover:bg-[#F0F4FF]"
        >
          <Plus className="w-4 h-4" />
          Aggiungi domanda
        </button>
      )}

      {/* Navigation */}
      <div className="flex items-center justify-between pt-1 pb-4">
        <button
          onClick={onPrev}
          className="flex items-center gap-2 px-5 py-2.5 bg-white border border-[#E8E8E8] hover:border-[#2D6BE4] text-[#444] hover:text-[#2D6BE4] text-sm font-semibold rounded-xl transition-all"
        >
          <ChevronLeft className="w-4 h-4" />
          Produzione
        </button>
        <button
          onClick={onNext}
          className={`flex items-center gap-2 px-6 py-2.5 text-white text-sm font-semibold rounded-xl transition-all shadow-md ${
            isValid || questions.length === 0
              ? 'bg-[#2D6BE4] hover:bg-[#3A78F0] shadow-blue-900/20'
              : 'bg-[#2D6BE4] hover:bg-[#3A78F0] shadow-blue-900/20'
          }`}
        >
          {questions.length === 0 ? 'Salta il Quiz' : 'Pubblica il Corso'}
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
