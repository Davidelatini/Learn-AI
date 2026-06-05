import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, RefreshCw, ChevronRight, BookOpen, Target, Clock, Globe, AlertCircle, Settings, Check } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/auth.store';
import type { Project, GeneratedCourse, CourseLesson } from './Studio';

interface Props {
  project: Project;
  onUpdate: (data: Partial<Project>) => void;
  onNext: () => void;
}

const LIVELLI = ['Base', 'Intermedio', 'Avanzato'];
const LINGUE = ['Italiano', 'Inglese', 'Spagnolo', 'Francese', 'Tedesco'];
const N_LEZIONI = [3, 5, 7, 10, 12];

const LOADING_MSGS = [
  '✨ Analizzando il tema...',
  '🧠 Strutturando i contenuti con AI...',
  '📚 Creando le lezioni...',
  '🎯 Definendo gli obiettivi...',
  '✅ Quasi pronto...',
];

function LoadingOverlay({ visible }: { visible: boolean }) {
  const [msgIdx, setMsgIdx] = useState(0);
  if (!visible) return null;
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="fixed inset-0 z-50 flex items-center justify-center bg-white/80 backdrop-blur-sm">
      <div className="text-center max-w-xs">
        <div className="relative w-20 h-20 mx-auto mb-6">
          <motion.div animate={{ rotate: 360 }} transition={{ duration: 1.2, repeat: Infinity, ease: 'linear' }} className="w-20 h-20 rounded-full border-4 border-[#E8EFFF] border-t-[#2D6BE4]" />
          <div className="absolute inset-0 flex items-center justify-center"><Sparkles className="w-7 h-7 text-[#2D6BE4]" /></div>
        </div>
        <AnimatePresence mode="wait">
          <motion.p key={msgIdx} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="text-sm font-medium text-[#0F1E3C]"
            onAnimationComplete={() => setTimeout(() => setMsgIdx((i) => (i + 1) % LOADING_MSGS.length), 1200)}>
            {LOADING_MSGS[msgIdx]}
          </motion.p>
        </AnimatePresence>
        <p className="text-xs text-[#999] mt-2">Generazione in corso con OpenAI...</p>
      </div>
    </motion.div>
  );
}

export default function Step1Idea({ project, onUpdate, onNext }: Props) {
  const [argomento, setArgomento] = useState(project.argomento);
  const [livello, setLivello] = useState(project.livello);
  const [nLezioni, setNLezioni] = useState(project.nLezioni);
  const [lingua, setLingua] = useState(project.lingua);
  const [durataCorso, setDurataCorso] = useState(project.struttura?.durata_totale ?? '4 ore');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState<GeneratedCourse | null>(project.struttura ?? null);
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);

  const apiKey = localStorage.getItem('learnai-openai-key') ?? import.meta.env.VITE_OPENAI_API_KEY ?? '';
  const settingsPath = user?.role === 'ADMIN' ? '/admin/settings' : user?.role === 'TEACHER' ? '/teacher/settings' : '/student/settings';

  function patchDraft(patch: Partial<GeneratedCourse>) {
    const updated = { ...draft!, ...patch };
    setDraft(updated);
    onUpdate({ struttura: updated, titolo: updated.titolo });
  }

  function patchLesson(idx: number, patch: Partial<CourseLesson>) {
    const lezioni = draft!.lezioni.map((l, i) => i === idx ? { ...l, ...patch } : l);
    patchDraft({ lezioni });
  }

  async function handleGenerate() {
    if (!argomento.trim()) { setError('Inserisci un argomento per il corso.'); return; }
    if (!apiKey) return;
    setError('');
    setLoading(true);

    const durata = durataCorso.trim() || '4 ore';
    const prompt = `Sei un esperto di instructional design. Crea una struttura dettagliata per un corso online in ${lingua} su: "${argomento}".
Livello: ${livello}. Numero di lezioni: ${nLezioni}. Durata totale corso: ${durata}.

Calcola la durata_minuti di ogni lezione in modo che la somma corrisponda alla durata totale indicata.

Rispondi SOLO con un JSON valido nel seguente formato (senza markdown):
{
  "titolo": "Titolo del corso",
  "descrizione": "Descrizione breve (2-3 frasi)",
  "obiettivi": ["obiettivo1", "obiettivo2", "obiettivo3"],
  "durata_totale": "${durata}",
  "lezioni": [
    {
      "numero": 1,
      "titolo": "Titolo lezione",
      "descrizione": "Breve descrizione (1-2 frasi)",
      "durata_minuti": 20,
      "punti_chiave": ["punto1", "punto2", "punto3"],
      "script_intro": "Introduzione parlata di 2-3 frasi per questa lezione"
    }
  ]
}`;

    try {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({ model: 'gpt-4o', messages: [{ role: 'user', content: prompt }], temperature: 0.7, max_tokens: 3000 }),
      });
      if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e?.error?.message ?? `Errore: ${res.status}`); }
      const json = await res.json();
      const corso: GeneratedCourse = JSON.parse(json.choices?.[0]?.message?.content?.replace(/```json|```/g, '').trim() ?? '{}');
      setDraft(corso);
      setDurataCorso(corso.durata_totale);
      onUpdate({ argomento, livello, nLezioni, lingua, titolo: corso.titolo, struttura: corso, stato: 'bozza' });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Errore durante la generazione. Riprova.');
    } finally {
      setLoading(false);
    }
  }

  const totalMinutes = draft?.lezioni?.reduce((s, l) => s + (l.durata_minuti ?? 0), 0) ?? 0;

  return (
    <>
      <LoadingOverlay visible={loading} />
      <div className="space-y-5">

        {/* ── API key warning ───────────────────────────────────────── */}
        {!apiKey && (
          <div className="flex items-center gap-3 px-4 py-3 bg-amber-50 border border-amber-200 rounded-2xl max-w-2xl mx-auto">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <p className="text-sm text-amber-800 flex-1"><strong>OpenAI API Key non configurata.</strong> Vai nelle Impostazioni.</p>
            <button onClick={() => navigate(settingsPath)} className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-lg transition-all shrink-0">
              <Settings className="w-3.5 h-3.5" /> Impostazioni
            </button>
          </div>
        )}

        {/* ── Compact config card ───────────────────────────────────── */}
        <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-[#E8E8E8] shadow-sm p-4 space-y-3">
          {/* Row 1: Topic + Duration */}
          <div className="flex gap-3">
            <textarea
              value={argomento}
              onChange={(e) => setArgomento(e.target.value)}
              placeholder="Argomento del corso (es: Machine Learning per principianti, Marketing digitale, Chitarra avanzata...)"
              rows={2}
              className="flex-1 px-3 py-2.5 rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] text-sm text-[#1A1A1A] placeholder:text-[#BBB] focus:outline-none focus:border-[#2D6BE4] focus:bg-white transition-all resize-none"
            />
            <div className="shrink-0 w-36">
              <label className="block text-[10px] font-bold text-[#999] uppercase tracking-wide mb-1">
                <Clock className="w-3 h-3 inline mr-1" />Durata
              </label>
              <input
                value={durataCorso}
                onChange={(e) => setDurataCorso(e.target.value)}
                placeholder="es: 4 ore"
                className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] text-sm text-[#1A1A1A] placeholder:text-[#BBB] focus:outline-none focus:border-[#2D6BE4] focus:bg-white transition-all"
              />
              <p className="text-[10px] text-[#BBB] mt-0.5">Lo storyboard si calibra sulla durata</p>
            </div>
          </div>

          {/* Row 2: Level + Lessons + Language (all horizontal) */}
          <div className="flex items-center gap-4 flex-wrap border-t border-[#F0F0F0] pt-3">
            {/* Livello */}
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-bold text-[#888] uppercase tracking-wide shrink-0">Livello</span>
              {LIVELLI.map((l) => (
                <button key={l} onClick={() => setLivello(l)} className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all ${livello === l ? 'bg-[#2D6BE4] border-[#2D6BE4] text-white' : 'bg-white border-[#E5E7EB] text-[#555] hover:border-[#2D6BE4]'}`}>{l}</button>
              ))}
            </div>
            <div className="h-4 w-px bg-[#E8E8E8]" />
            {/* Lezioni */}
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-bold text-[#888] uppercase tracking-wide shrink-0">Lezioni</span>
              {N_LEZIONI.map((n) => (
                <button key={n} onClick={() => setNLezioni(n)} className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all ${nLezioni === n ? 'bg-[#2D6BE4] border-[#2D6BE4] text-white' : 'bg-white border-[#E5E7EB] text-[#555] hover:border-[#2D6BE4]'}`}>{n}</button>
              ))}
            </div>
            <div className="h-4 w-px bg-[#E8E8E8]" />
            {/* Lingua */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-bold text-[#888] uppercase tracking-wide shrink-0">Lingua</span>
              {LINGUE.map((l) => (
                <button key={l} onClick={() => setLingua(l)} className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all ${lingua === l ? 'bg-[#2D6BE4] border-[#2D6BE4] text-white' : 'bg-white border-[#E5E7EB] text-[#555] hover:border-[#2D6BE4]'}`}>{l}</button>
              ))}
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="flex items-start gap-2 px-3 py-2.5 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />{error}
            </div>
          )}

          {/* Generate */}
          <button
            onClick={handleGenerate}
            disabled={loading || !apiKey}
            className="w-full flex items-center justify-center gap-2 px-5 py-3 bg-gradient-to-r from-[#2D6BE4] to-[#1B3A6B] hover:opacity-90 text-white font-bold rounded-xl transition-all shadow-lg shadow-blue-900/20 disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4" />
            {!apiKey ? 'Configura API Key per generare' : 'Genera Struttura con AI'}
            {apiKey && <ChevronRight className="w-4 h-4" />}
          </button>
        </div>

        {/* ── Course structure (WIDE) ──────────────────────────────── */}
        <AnimatePresence>
          {draft && (
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-2xl border border-[#E8E8E8] shadow-sm overflow-hidden">
              {/* Header */}
              <div className="bg-gradient-to-r from-[#0F1E3C] to-[#1B3A6B] px-6 py-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <p className="text-[10px] font-bold text-[#93BBFF] uppercase tracking-widest mb-2">Struttura generata · clicca i campi per modificarli</p>
                    {/* Editable title */}
                    <input
                      value={draft.titolo}
                      onChange={(e) => patchDraft({ titolo: e.target.value })}
                      className="text-xl font-bold text-white bg-transparent border-b border-transparent hover:border-white/30 focus:border-white/60 focus:outline-none w-full transition-colors pb-0.5"
                      placeholder="Titolo corso..."
                    />
                    {/* Editable description */}
                    <textarea
                      value={draft.descrizione}
                      onChange={(e) => patchDraft({ descrizione: e.target.value })}
                      rows={2}
                      className="text-sm text-white/60 bg-transparent border-b border-transparent hover:border-white/20 focus:border-white/40 focus:outline-none w-full transition-colors resize-none mt-1 leading-relaxed"
                      placeholder="Descrizione..."
                    />
                  </div>
                  <button onClick={handleGenerate} className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white/80 text-xs font-semibold rounded-lg transition-all">
                    <RefreshCw className="w-3.5 h-3.5" /> Rigenera
                  </button>
                </div>
                <div className="flex items-center gap-5 mt-3 flex-wrap">
                  <div className="flex items-center gap-1.5 text-white/60 text-xs"><Target className="w-3.5 h-3.5" />{draft.obiettivi?.length ?? 0} obiettivi</div>
                  <div className="flex items-center gap-1.5 text-white/60 text-xs">
                    <Clock className="w-3.5 h-3.5" />
                    <input value={draft.durata_totale} onChange={(e) => { patchDraft({ durata_totale: e.target.value }); setDurataCorso(e.target.value); }}
                      className="bg-transparent text-white/60 text-xs border-b border-transparent hover:border-white/30 focus:border-white/60 focus:outline-none w-20 transition-colors" />
                  </div>
                  <div className="flex items-center gap-1.5 text-white/60 text-xs"><BookOpen className="w-3.5 h-3.5" />{draft.lezioni?.length ?? 0} lezioni</div>
                  <div className="flex items-center gap-1.5 text-white/60 text-xs"><Globe className="w-3.5 h-3.5" />{lingua}</div>
                  {totalMinutes > 0 && <div className="flex items-center gap-1 text-white/40 text-xs"><Check className="w-3 h-3" />{totalMinutes}min totali</div>}
                </div>
              </div>

              {/* Lessons grid — 2 columns for wide layout */}
              <div className="grid grid-cols-2 divide-y-0 gap-0">
                {draft.lezioni?.map((lezione, i) => (
                  <div key={i} className={`flex items-start gap-3 px-5 py-4 border-b border-r border-[#F0F0F0] ${i % 2 === 1 ? 'border-r-0' : ''}`}>
                    <div className="w-7 h-7 rounded-full bg-[#EEF3FF] flex items-center justify-center shrink-0 mt-0.5">
                      <span className="text-xs font-bold text-[#2D6BE4]">{lezione.numero}</span>
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <input
                        value={lezione.titolo}
                        onChange={(e) => patchLesson(i, { titolo: e.target.value })}
                        className="w-full text-sm font-semibold text-[#0F1E3C] bg-transparent border-b border-transparent hover:border-[#E0EBFF] focus:border-[#2D6BE4] focus:outline-none transition-colors pb-0.5"
                        placeholder="Titolo lezione..."
                      />
                      <textarea
                        value={lezione.descrizione}
                        onChange={(e) => patchLesson(i, { descrizione: e.target.value })}
                        rows={1}
                        className="w-full text-xs text-[#666] bg-transparent border-b border-transparent hover:border-[#E0EBFF] focus:border-[#2D6BE4] focus:outline-none transition-colors resize-none leading-relaxed pb-0.5"
                        placeholder="Descrizione..."
                      />
                      {lezione.punti_chiave?.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-0.5">
                          {lezione.punti_chiave.map((p, j) => (
                            <span key={j} className="text-[9px] px-1.5 py-0.5 bg-[#F0F4FF] text-[#2D6BE4] rounded-full font-medium">{p}</span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0 mt-0.5">
                      <input
                        type="number" min={1} max={240} value={lezione.durata_minuti}
                        onChange={(e) => patchLesson(i, { durata_minuti: Number(e.target.value) })}
                        className="w-9 text-xs text-[#999] text-right bg-transparent border-b border-transparent hover:border-[#CCC] focus:border-[#2D6BE4] focus:outline-none transition-colors"
                      />
                      <span className="text-[10px] text-[#BBB]">m</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Objectives */}
              {draft.obiettivi?.length > 0 && (
                <div className="px-6 py-4 bg-[#F8F9FC] border-t border-[#F0F0F0]">
                  <p className="text-[10px] font-bold text-[#999] uppercase tracking-widest mb-2">Obiettivi di apprendimento</p>
                  <div className="flex flex-wrap gap-2">
                    {draft.obiettivi.map((obj, i) => (
                      <div key={i} className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#E0EBFF] rounded-full text-xs text-[#2D6BE4] font-medium">
                        <Check className="w-3 h-3" />{obj}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* CTA */}
              <div className="px-6 py-4 bg-white border-t border-[#F0F0F0]">
                <button onClick={onNext} className="w-full flex items-center justify-center gap-2 px-6 py-3.5 bg-[#2D6BE4] hover:bg-[#3A78F0] text-white font-semibold rounded-xl transition-all">
                  Continua con lo Storyboard <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
