import { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Sparkles, Loader2, Paperclip, X, FileText, Image, File, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/auth.store';
import type { Project, StoryboardLesson, Attachment } from './Studio';

interface Props {
  project: Project;
  onUpdate: (data: Partial<Project>) => void;
  onNext: () => void;
  onPrev: () => void;
}

function initStoryboard(project: Project): StoryboardLesson[] {
  const lezioni = project.struttura?.lezioni ?? [];
  if (project.storyboard && project.storyboard.length === lezioni.length) return project.storyboard;
  return lezioni.map((l, i) => ({
    lessonIndex: i,
    script: l.script_intro ?? '',
    note: '',
    attachments: [],
  }));
}

function fileIcon(type: string) {
  if (type.startsWith('image/')) return <Image className="w-4 h-4 text-purple-500" />;
  if (type === 'application/pdf' || type.includes('text')) return <FileText className="w-4 h-4 text-red-500" />;
  return <File className="w-4 h-4 text-[#2D6BE4]" />;
}

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)}KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
}

const MAX_FILE_BYTES = 800 * 1024; // 800KB

export default function Step2Storyboard({ project, onUpdate, onNext, onPrev }: Props) {
  const [storyboard, setStoryboard] = useState<StoryboardLesson[]>(() => initStoryboard(project));
  const [activeLesson, setActiveLesson] = useState(0);
  const [generatingIdx, setGeneratingIdx] = useState<number | null>(null);
  const [generatingPart, setGeneratingPart] = useState<string>('');
  const [fileError, setFileError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);

  const lezioni = project.struttura?.lezioni ?? [];
  const current = storyboard[activeLesson];
  const apiKey = localStorage.getItem('learnai-openai-key') ?? import.meta.env.VITE_OPENAI_API_KEY ?? '';
  const settingsPath = user?.role === 'ADMIN' ? '/admin/settings' : user?.role === 'TEACHER' ? '/teacher/settings' : '/student/settings';

  function save(updated: StoryboardLesson[]) {
    setStoryboard(updated);
    onUpdate({ storyboard: updated });
  }

  function updateCurrent(patch: Partial<StoryboardLesson>) {
    save(storyboard.map((sb, i) => (i === activeLesson ? { ...sb, ...patch } : sb)));
  }

  // ── AI generation (multi-part for long lessons) ──────────────────────────

  async function callOpenAI(messages: { role: string; content: string }[]): Promise<string> {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ model: 'gpt-4o', messages, temperature: 0.75, max_tokens: 4096 }),
    });
    if (!res.ok) throw new Error(`Errore OpenAI: ${res.status}`);
    const json = await res.json();
    return json.choices?.[0]?.message?.content ?? '';
  }

  async function generateScript(lessonIdx: number) {
    if (!apiKey) return;
    const lezione = lezioni[lessonIdx];
    if (!lezione) return;

    const durata = lezione.durata_minuti ?? 15;
    const parole = Math.round(durata * 130);
    const corso = project.struttura;
    const punti = lezione.punti_chiave ?? [];
    const ctx = `CORSO: "${corso?.titolo ?? project.argomento}" — LIVELLO: ${project.livello} — LINGUA: ${project.lingua}\nLEZIONE ${lezione.numero}: "${lezione.titolo}" — DURATA: ${durata} minuti (~${parole} parole)\nPUNTI CHIAVE: ${punti.join(', ')}`;

    setGeneratingIdx(lessonIdx);
    try {
      let script = '';

      const baseInstruction = `Sei un docente esperto che sta registrando una video-lezione. Devi scrivere ESATTAMENTE le parole che il docente pronuncerà ad alta voce davanti alla telecamera, parola per parola, frase per frase.

REGOLE ASSOLUTE:
- Scrivi SOLO il testo parlato esatto, come se stessi trascrivendo l'audio della lezione
- NON usare titoli, sottotitoli, elenchi puntati, numerazioni, markdown, note o didascalie
- NON usare frasi come "In questa sezione vedremo..." come intestazione — scrivile come parte del discorso
- Il testo deve essere continuo, fluido, naturale da leggere ad alta voce
- Usa un tono professionale, caldo, diretto — come un professore appassionato che parla agli studenti
- Includi pause naturali, rhetorical questions, esclamazioni dove appropriato
- Ogni concetto deve essere spiegato con: definizione → spiegazione dettagliata → 2-3 esempi concreti e reali → analogia comprensibile → implicazioni pratiche
- Includi dati, statistiche, casi studio, storie reali quando pertinenti
- Intercala domande retoriche rivolte allo studente per mantenere l'attenzione
- Il docente usa il "voi" o "tu" per rivolgersi agli studenti

LINGUA: ${project.lingua}
LIVELLO STUDENTI: ${project.livello}`;

      if (parole <= 2600) {
        setGeneratingPart('Scrittura copione...');
        const prompt = `${baseInstruction}

LEZIONE DA REGISTRARE:
${ctx}

STRUTTURA DEL DISCORSO (tutto come testo parlato continuo, ~${parole} parole):

Il docente inizia con un'apertura coinvolgente: si presenta nel contesto della lezione, crea curiosità con una domanda o un fatto sorprendente, spiega perché questo argomento è fondamentale per lo studente nella vita reale.

Poi annuncia gli obiettivi parlando naturalmente ("Oggi scoprirete...", "Al termine di questa lezione saprete...").

Poi entra nel vivo della lezione trattando ogni punto chiave in profondità: spiega il concetto come se lo stesse spiegando a voce, usa esempi concreti del mondo reale, racconta casi studio o storie, fa analogie semplici, fa domande retoriche agli studenti. Ogni punto chiave deve occupare diversi paragrafi di testo.

Poi fa un riepilogo parlato di tutti i concetti trattati.

Infine chiude con una frase motivazionale e anticipa la prossima lezione.

SCRIVI ORA IL TESTO COMPLETO PARLATO (~${parole} parole):`;
        script = await callOpenAI([{ role: 'user', content: prompt }]);
      } else {
        // ── Multi-call: split in 2 parts for long lessons ──
        const metaPunti1 = punti.slice(0, Math.ceil(punti.length / 2)).join(', ') || lezione.titolo;
        const metaPunti2 = punti.slice(Math.ceil(punti.length / 2)).join(', ') || lezione.titolo;
        const parole1 = Math.round(parole * 0.55);
        const parole2 = Math.round(parole * 0.50);

        setGeneratingPart('Parte 1 di 2...');
        const prompt1 = `${baseInstruction}

LEZIONE DA REGISTRARE:
${ctx}

Stai scrivendo la PRIMA PARTE di questa lezione (~${parole1} parole). NON concludere la lezione — il testo si interromperà a metà e verrà completato in una seconda parte.

STRUTTURA PRIMA PARTE (tutto come testo parlato continuo):

Il docente apre la lezione con entusiasmo: saluta gli studenti, introduce l'argomento con una storia o un dato sorprendente, spiega perché questa lezione cambierà il loro modo di vedere le cose.

Enuncia gli obiettivi parlando in modo naturale e motivante.

Poi approfondisce in profondità questi argomenti: ${metaPunti1}
Per ognuno: spiega il concetto con parole semplici → entra nel dettaglio tecnico → porta 2-3 esempi reali e concreti → usa un'analogia efficace → mostra le implicazioni pratiche → fa una domanda retorica allo studente per farlo riflettere.

Termina l'ultima frase in modo aperto, come se stessi per continuare (NON concludere la lezione).

SCRIVI ORA LA PRIMA PARTE (~${parole1} parole):`;
        const part1 = await callOpenAI([{ role: 'user', content: prompt1 }]);

        setGeneratingPart('Parte 2 di 2...');
        const prompt2 = `${baseInstruction}

LEZIONE DA REGISTRARE:
${ctx}

Stai scrivendo la SECONDA E ULTIMA PARTE di questa lezione (~${parole2} parole). La prima parte ha già trattato: ${metaPunti1}. Ora continua direttamente dal punto successivo senza riepilogare ciò che è già stato detto.

STRUTTURA SECONDA PARTE (tutto come testo parlato continuo):

Continua la trattazione approfondita di: ${metaPunti2}
Per ognuno: spiega il concetto → entra nel dettaglio → porta 2-3 esempi reali → usa un'analogia → mostra le implicazioni pratiche → fa domande retoriche.

Poi propone un esercizio pratico concreto che lo studente può fare subito per applicare ciò che ha imparato — lo descrive come se stesse guidando lo studente passo passo.

Poi fa un riepilogo completo e parlato di TUTTI i concetti chiave dell'intera lezione ("Allora, ricapitoliamo insieme tutto ciò che abbiamo visto oggi...").

Infine chiude con una frase di incoraggiamento, ringrazia gli studenti per l'attenzione e anticipa entusiasticamente il contenuto della prossima lezione.

SCRIVI ORA LA SECONDA PARTE (~${parole2} parole):`;
        const part2 = await callOpenAI([{ role: 'user', content: prompt2 }]);
        script = part1 + '\n\n' + part2;
      }

      save(storyboard.map((sb, i) => i === lessonIdx ? { ...sb, script: script.trim() } : sb));
    } catch {
      // silently fail — user can retry
    } finally {
      setGeneratingIdx(null);
      setGeneratingPart('');
    }
  }

  // ── File attachments ─────────────────────────────────────────────────────

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    setFileError('');
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;

    const oversized = files.find((f) => f.size > MAX_FILE_BYTES);
    if (oversized) {
      setFileError(`File troppo grande: ${oversized.name} (max 800KB)`);
      return;
    }

    let pending = files.length;
    const newAttachments: Attachment[] = [];

    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        newAttachments.push({
          id: Date.now().toString() + Math.random(),
          name: file.name,
          type: file.type,
          size: file.size,
          dataUrl: reader.result as string,
        });
        pending--;
        if (pending === 0) {
          updateCurrent({ attachments: [...(current.attachments ?? []), ...newAttachments] });
        }
      };
      reader.readAsDataURL(file);
    });

    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  function removeAttachment(id: string) {
    updateCurrent({ attachments: (current.attachments ?? []).filter((a) => a.id !== id) });
  }

  // ── Computed stats ───────────────────────────────────────────────────────

  const wordCount = current?.script.trim().split(/\s+/).filter(Boolean).length ?? 0;
  const estimatedMinutes = Math.round(wordCount / 130);
  const targetMinutes = lezioni[activeLesson]?.durata_minuti ?? 0;
  const completedCount = storyboard.filter((sb) => sb.script.length > 100).length;

  return (
    <div className="-mx-6 -mt-6 flex h-[calc(100vh-180px)] overflow-hidden">
      {/* ── Left: lesson tabs ────────────────────────────────────────── */}
      <div className="w-52 shrink-0 bg-white border-r border-[#E8E8E8] flex flex-col overflow-hidden">
        <div className="px-4 py-3 border-b border-[#F0F0F0]">
          <p className="text-[10px] font-bold text-[#999] uppercase tracking-widest">Lezioni</p>
          <p className="text-xs text-[#BBB] mt-0.5">{completedCount}/{lezioni.length} completate</p>
        </div>
        <div className="flex-1 overflow-y-auto py-2 space-y-0.5 px-2">
          {lezioni.map((l, i) => {
            const sb = storyboard[i];
            const isDone = sb?.script?.length > 100;
            return (
              <button
                key={i}
                onClick={() => setActiveLesson(i)}
                className={`w-full text-left px-3 py-2.5 rounded-xl border transition-all ${
                  activeLesson === i ? 'bg-[#0F1E3C] border-[#0F1E3C] text-white' : 'bg-white border-[#E8E8E8] text-[#444] hover:border-[#2D6BE4]'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className={`text-[10px] font-bold ${activeLesson === i ? 'text-[#93BBFF]' : 'text-[#999]'}`}>{i + 1}</span>
                  <span className="text-xs font-medium line-clamp-2 flex-1">{l.titolo}</span>
                  {isDone && <CheckCircle2 className={`w-3 h-3 shrink-0 ${activeLesson === i ? 'text-green-400' : 'text-green-500'}`} />}
                </div>
                <p className={`text-[10px] mt-1 ${activeLesson === i ? 'text-white/40' : 'text-[#CCC]'}`}>
                  {l.durata_minuti}min · {sb?.attachments?.length ?? 0} allegati
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Right: editor ─────────────────────────────────────────────── */}
      {current ? (
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Lesson info bar */}
          <div className="px-6 py-3 bg-white border-b border-[#E8E8E8] flex items-center gap-4">
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-[#0F1E3C] text-sm truncate">
                Lezione {activeLesson + 1}: {lezioni[activeLesson]?.titolo}
              </h3>
              <p className="text-[11px] text-[#999]">{lezioni[activeLesson]?.descrizione}</p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              {/* Word/duration counter */}
              <div className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg ${
                estimatedMinutes >= targetMinutes * 0.85
                  ? 'bg-green-50 text-green-700 border border-green-200'
                  : 'bg-[#FFF8F0] text-amber-600 border border-amber-200'
              }`}>
                {wordCount} parole · ~{estimatedMinutes}min / {targetMinutes}min target
              </div>
              {/* AI generate button */}
              {apiKey ? (
                <button
                  onClick={() => generateScript(activeLesson)}
                  disabled={generatingIdx !== null}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-[#2D6BE4] to-[#1B3A6B] text-white text-xs font-semibold rounded-lg transition-all hover:opacity-90 disabled:opacity-50"
                >
                  {generatingIdx === activeLesson ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  {generatingIdx === activeLesson ? (generatingPart || 'Generando...') : 'Genera con AI'}
                </button>
              ) : (
                <button onClick={() => navigate(settingsPath)} className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-100 text-amber-700 text-xs font-semibold rounded-lg hover:bg-amber-200 transition-all">
                  <AlertCircle className="w-3.5 h-3.5" /> Configura API Key
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {/* Script textarea */}
            <div className="bg-white rounded-2xl border border-[#E8E8E8] shadow-sm overflow-hidden">
              <div className="px-4 py-2.5 bg-[#F8F9FC] border-b border-[#E8E8E8] flex items-center gap-2">
                <FileText className="w-3.5 h-3.5 text-[#2D6BE4]" />
                <span className="text-xs font-bold text-[#0F1E3C] uppercase tracking-wide">Storyboard / Copione</span>
              </div>
              <textarea
                value={current.script}
                onChange={(e) => updateCurrent({ script: e.target.value })}
                placeholder={`Scrivi il copione completo per questa lezione (obiettivo: ~${Math.round((lezioni[activeLesson]?.durata_minuti ?? 15) * 130)} parole per ${lezioni[activeLesson]?.durata_minuti ?? 15} minuti).\n\nPuoi scrivere manualmente oppure usare il pulsante "Genera con AI" per creare automaticamente il testo.`}
                className="w-full px-5 py-4 text-sm text-[#1A1A1A] placeholder:text-[#CCC] focus:outline-none resize-none leading-relaxed"
                style={{ minHeight: '320px' }}
              />
            </div>

            {/* Note */}
            <div className="bg-white rounded-2xl border border-[#E8E8E8] shadow-sm p-4">
              <label className="block text-xs font-bold text-[#666] mb-2 uppercase tracking-wide">Note di produzione</label>
              <textarea
                value={current.note}
                onChange={(e) => updateCurrent({ note: e.target.value })}
                placeholder="Tono, pause, effetti sonori, istruzioni per il regista..."
                rows={2}
                className="w-full text-sm text-[#444] placeholder:text-[#CCC] focus:outline-none bg-[#FFFBF0] rounded-xl px-3 py-2.5 resize-none border border-[#F0E8C8]"
              />
            </div>

            {/* Attachments */}
            <div className="bg-white rounded-2xl border border-[#E8E8E8] shadow-sm p-4">
              <div className="flex items-center justify-between mb-3">
                <label className="text-xs font-bold text-[#666] uppercase tracking-wide">
                  Allegati ({current.attachments?.length ?? 0})
                </label>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-[#EEF3FF] hover:bg-[#2D6BE4] text-[#2D6BE4] hover:text-white text-xs font-semibold rounded-lg transition-all"
                >
                  <Paperclip className="w-3.5 h-3.5" /> Aggiungi file
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/*,application/pdf,.doc,.docx,.txt,.ppt,.pptx"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>

              {fileError && (
                <div className="flex items-center gap-2 px-3 py-2 bg-red-50 border border-red-200 rounded-lg text-xs text-red-600 mb-3">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />{fileError}
                </div>
              )}

              {(current.attachments ?? []).length === 0 ? (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-[#E0E8FF] rounded-xl p-6 text-center cursor-pointer hover:border-[#2D6BE4] hover:bg-[#F8FBFF] transition-all"
                >
                  <Paperclip className="w-6 h-6 text-[#CCC] mx-auto mb-2" />
                  <p className="text-xs text-[#BBB]">Trascina file o clicca per allegare</p>
                  <p className="text-[10px] text-[#CCC] mt-0.5">PDF, immagini, documenti · max 800KB</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {current.attachments!.map((att) => (
                    <motion.div
                      key={att.id}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex items-center gap-3 px-3 py-2.5 bg-[#F8F9FC] rounded-xl border border-[#E8E8E8]"
                    >
                      {att.type.startsWith('image/') ? (
                        <img src={att.dataUrl} alt={att.name} className="w-10 h-10 rounded-lg object-cover shrink-0 border border-[#E8E8E8]" />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-white border border-[#E8E8E8] flex items-center justify-center shrink-0">
                          {fileIcon(att.type)}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-[#0F1E3C] truncate">{att.name}</p>
                        <p className="text-[10px] text-[#999]">{formatSize(att.size)}</p>
                      </div>
                      <button onClick={() => removeAttachment(att.id)} className="text-[#CCC] hover:text-red-400 transition-colors p-1 shrink-0">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </motion.div>
                  ))}
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full flex items-center justify-center gap-1.5 py-2 text-[11px] text-[#2D6BE4] hover:bg-[#F0F4FF] rounded-xl transition-all border border-dashed border-[#C5D9F9]"
                  >
                    <Paperclip className="w-3 h-3" /> Aggiungi altro
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Footer nav */}
          <div className="px-6 py-3 bg-white border-t border-[#E8E8E8] flex items-center justify-between">
            <button onClick={onPrev} className="flex items-center gap-2 px-5 py-2.5 bg-white border border-[#E8E8E8] hover:border-[#2D6BE4] text-[#444] hover:text-[#2D6BE4] text-sm font-semibold rounded-xl transition-all">
              <ChevronLeft className="w-4 h-4" /> Torna all'Idea
            </button>
            <div className="flex items-center gap-2">
              {activeLesson > 0 && (
                <button onClick={() => setActiveLesson(activeLesson - 1)} className="px-3 py-2 text-xs text-[#666] hover:text-[#2D6BE4] border border-[#E8E8E8] rounded-lg transition-all">
                  ← L{activeLesson}
                </button>
              )}
              {activeLesson < lezioni.length - 1 && (
                <button onClick={() => setActiveLesson(activeLesson + 1)} className="px-3 py-2 text-xs text-[#666] hover:text-[#2D6BE4] border border-[#E8E8E8] rounded-lg transition-all">
                  L{activeLesson + 2} →
                </button>
              )}
              {activeLesson < lezioni.length - 1 && (
                <button onClick={onNext} className="flex items-center gap-2 px-4 py-2 bg-white border border-[#E8E8E8] hover:border-[#2D6BE4] text-[#666] hover:text-[#2D6BE4] text-xs font-semibold rounded-xl transition-all">
                  Salta <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
              <button onClick={onNext} className="flex items-center gap-2 px-5 py-2.5 bg-[#2D6BE4] hover:bg-[#3A78F0] text-white text-sm font-semibold rounded-xl transition-all shadow-md shadow-blue-900/20">
                Produzione <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center text-[#999] text-sm">
          Seleziona una lezione.
        </div>
      )}
    </div>
  );
}
