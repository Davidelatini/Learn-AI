import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, Download, Share2, BookOpen, Package, Video, Link2, CheckCircle2, Sparkles, X, Mic, Music, Clock, Globe, Target, HelpCircle, FileText } from 'lucide-react';
import type { Project } from './Studio';

interface Props {
  project: Project;
  onUpdate: (data: Partial<Project>) => void;
  onPrev: () => void;
}

const MUSIC_LABELS: Record<string, { label: string; emoji: string }> = {
  lofi: { label: 'Lo-fi Study', emoji: '🎵' },
  corporate: { label: 'Corporate', emoji: '💼' },
  nature: { label: 'Nature', emoji: '🌿' },
  cinematic: { label: 'Cinematic', emoji: '🎬' },
  jazz: { label: 'Jazz', emoji: '🎷' },
  none: { label: 'Nessuna', emoji: '🔇' },
};

// ── Confetti ───────────────────────────────────────────────────────────────

function Confetti({ active }: { active: boolean }) {
  if (!active) return null;
  const pieces = Array.from({ length: 40 }).map((_, i) => ({
    id: i,
    x: Math.random() * 100,
    delay: Math.random() * 0.8,
    color: ['#2D6BE4', '#1B3A6B', '#93BBFF', '#FFB347', '#4CAF50', '#FF6B6B'][Math.floor(Math.random() * 6)],
    size: Math.random() * 8 + 4,
    duration: Math.random() * 1.5 + 1.5,
  }));
  return (
    <div className="fixed inset-0 pointer-events-none z-40 overflow-hidden">
      {pieces.map((p) => (
        <motion.div key={p.id} initial={{ y: -20, x: `${p.x}vw`, opacity: 1, rotate: 0 }}
          animate={{ y: '110vh', opacity: [1, 1, 0], rotate: Math.random() * 720 - 360 }}
          transition={{ duration: p.duration, delay: p.delay, ease: 'easeIn' }}
          className="absolute top-0 rounded-sm" style={{ width: p.size, height: p.size, backgroundColor: p.color }} />
      ))}
    </div>
  );
}

// ── Toast ──────────────────────────────────────────────────────────────────

function Toast({ msg, onClose }: { msg: string; onClose: () => void }) {
  return (
    <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }}
      className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-5 py-3.5 bg-[#0F1E3C] text-white rounded-2xl shadow-2xl text-sm font-semibold">
      <Sparkles className="w-4 h-4 text-[#93BBFF]" />{msg}
      <button onClick={onClose} className="text-white/40 hover:text-white ml-1"><X className="w-3.5 h-3.5" /></button>
    </motion.div>
  );
}

// ── Publish Modal ──────────────────────────────────────────────────────────

function PublishModal({ project, onClose, onPublish }: { project: Project; onClose: () => void; onPublish: () => void }) {
  const [publishing, setPublishing] = useState(false);
  const [done, setDone] = useState(false);

  async function handlePublish() {
    setPublishing(true);
    await new Promise((r) => setTimeout(r, 2000));
    setPublishing(false); setDone(true); onPublish();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-4">
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden">
        <div className="bg-gradient-to-br from-[#0F1E3C] to-[#2D6BE4] px-6 py-8 text-center">
          <div className="w-16 h-16 rounded-2xl bg-white/10 flex items-center justify-center mx-auto mb-4">
            {done ? <CheckCircle2 className="w-8 h-8 text-green-400" /> : <BookOpen className="w-8 h-8 text-white" />}
          </div>
          <h2 className="text-xl font-bold text-white">{done ? 'Corso pubblicato!' : 'Pubblica su LearnAI'}</h2>
          <p className="text-white/60 text-sm mt-2">{done ? 'Il tuo corso è ora disponibile nella sezione Corsi.' : `Stai per pubblicare "${project.struttura?.titolo ?? project.titolo}" nella piattaforma.`}</p>
        </div>
        {!done && (
          <div className="px-6 py-5 space-y-4">
            <div className="space-y-2 text-sm">
              {[
                { label: 'Lezioni', value: `${project.struttura?.lezioni?.length ?? 0}` },
                { label: 'Domande Quiz', value: `${project.quiz?.length ?? 0}` },
                { label: 'Livello', value: project.livello },
                { label: 'Durata', value: project.struttura?.durata_totale ?? '—' },
              ].map((r) => (
                <div key={r.label} className="flex justify-between py-1.5 border-b border-[#F0F0F0]">
                  <span className="text-[#666]">{r.label}</span>
                  <span className="font-semibold text-[#0F1E3C]">{r.value}</span>
                </div>
              ))}
            </div>
            <div className="flex gap-3">
              <button onClick={onClose} className="flex-1 px-4 py-2.5 border border-[#E5E7EB] text-[#666] text-sm font-semibold rounded-xl hover:border-[#999] transition-all">Annulla</button>
              <button onClick={handlePublish} disabled={publishing} className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#2D6BE4] to-[#1B3A6B] text-white text-sm font-semibold rounded-xl hover:opacity-90 transition-all disabled:opacity-60">
                {publishing ? <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }} className="w-4 h-4 border-2 border-white border-t-transparent rounded-full" /> : <Sparkles className="w-4 h-4" />}
                {publishing ? 'Pubblicando...' : 'Pubblica ora'}
              </button>
            </div>
          </div>
        )}
        {done && (
          <div className="px-6 py-5">
            <button onClick={onClose} className="w-full px-4 py-2.5 bg-[#2D6BE4] text-white text-sm font-semibold rounded-xl hover:bg-[#3A78F0] transition-all">Perfetto!</button>
          </div>
        )}
      </motion.div>
    </div>
  );
}

// ── Export options ─────────────────────────────────────────────────────────

const EXPORT_OPTIONS = [
  { id: 'zip', icon: Package, label: 'Scarica ZIP', desc: 'Script, storyboard e audio compressi', color: 'text-[#2D6BE4]', bg: 'bg-[#EEF3FF]' },
  { id: 'scorm', icon: BookOpen, label: 'Esporta SCORM', desc: 'Per Moodle, TalentLMS e altri LMS', color: 'text-green-600', bg: 'bg-[#F0FFF4]' },
  { id: 'video', icon: Video, label: 'Esporta Video', desc: 'MP4 con avatar e musica per lezione', color: 'text-purple-600', bg: 'bg-[#F5F0FF]' },
  { id: 'link', icon: Link2, label: 'Condividi Link', desc: 'Link pubblico per accesso online', color: 'text-amber-600', bg: 'bg-[#FFFBF0]' },
];

// ── Main ───────────────────────────────────────────────────────────────────

export default function Step4Pubblica({ project, onUpdate, onPrev }: Props) {
  const [showConfetti, setShowConfetti] = useState(true);
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [toast, setToast] = useState('');
  const [published, setPublished] = useState(project.stato === 'completato');

  const struttura = project.struttura;
  const lezioni = struttura?.lezioni ?? [];
  const completedLessons = project.produzione?.filter((p) => p.audioUrl || p.videoUrl) ?? [];

  function showToast(msg: string) { setToast(msg); setTimeout(() => setToast(''), 3500); }

  function handleExport(id: string) {
    if (id === 'link') {
      const url = `${window.location.origin}/corsi/${project.id}`;
      navigator.clipboard.writeText(url).then(() => showToast('Link copiato!')).catch(() => showToast('Link: ' + url));
      return;
    }
    showToast(`Export ${id.toUpperCase()} — funzione disponibile nel piano Pro.`);
  }

  function handlePublished() {
    setPublished(true);
    onUpdate({ stato: 'completato' });
    setShowConfetti(true);
    setTimeout(() => setShowConfetti(false), 3000);
  }

  return (
    <>
      <Confetti active={showConfetti && !published} />
      <AnimatePresence>{toast && <Toast msg={toast} onClose={() => setToast('')} />}</AnimatePresence>
      {showPublishModal && <PublishModal project={project} onClose={() => setShowPublishModal(false)} onPublish={() => { setShowPublishModal(false); handlePublished(); }} />}

      <div className="-mx-6 -mt-6 flex h-[calc(100vh-180px)] overflow-hidden">

        {/* ── LEFT: Full course overview ─────────────────────────────── */}
        <div className="flex-1 flex flex-col overflow-hidden border-r border-[#E8E8E8]">
          {/* Course header */}
          <div className="bg-gradient-to-r from-[#0F1E3C] to-[#1B3A6B] px-6 py-5 shrink-0">
            <div className="flex items-start gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  {published ? <CheckCircle2 className="w-4 h-4 text-green-400" /> : <Sparkles className="w-4 h-4 text-amber-300" />}
                  <span className="text-xs font-bold text-[#93BBFF] uppercase tracking-widest">{published ? 'Corso Pubblicato' : 'Anteprima Corso'}</span>
                </div>
                <h2 className="text-xl font-bold text-white">{struttura?.titolo ?? project.titolo}</h2>
                <p className="text-sm text-white/60 mt-1 leading-relaxed line-clamp-2">{struttura?.descrizione}</p>
              </div>
            </div>
            {/* Stats row */}
            <div className="flex items-center gap-5 mt-4 flex-wrap">
              {[
                { icon: BookOpen, label: `${lezioni.length} lezioni` },
                { icon: Clock, label: struttura?.durata_totale ?? '—' },
                { icon: Globe, label: project.lingua },
                { icon: Target, label: project.livello },
                { icon: HelpCircle, label: `${project.quiz?.length ?? 0} quiz` },
                { icon: Mic, label: `${completedLessons.length} audio` },
              ].map((s) => (
                <div key={s.label} className="flex items-center gap-1.5 text-white/60 text-xs">
                  <s.icon className="w-3.5 h-3.5" />{s.label}
                </div>
              ))}
            </div>
          </div>

          {/* Lessons list */}
          <div className="flex-1 overflow-y-auto bg-[#FAFAFA]">
            {/* Objectives */}
            {struttura?.obiettivi && struttura.obiettivi.length > 0 && (
              <div className="px-6 py-4 bg-white border-b border-[#F0F0F0]">
                <p className="text-xs font-bold text-[#999] uppercase tracking-widest mb-2.5">Obiettivi di apprendimento</p>
                <div className="flex flex-wrap gap-2">
                  {struttura.obiettivi.map((obj, i) => (
                    <div key={i} className="flex items-center gap-1.5 px-3 py-1.5 bg-[#EEF3FF] rounded-full text-xs text-[#2D6BE4] font-medium">
                      <CheckCircle2 className="w-3 h-3" />{obj}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Each lesson */}
            {lezioni.map((lezione, i) => {
              const prod = project.produzione?.[i];
              const sb = project.storyboard?.[i];
              const music = prod ? MUSIC_LABELS[prod.selectedMusicId] : null;
              const wordCount = sb?.script?.trim().split(/\s+/).filter(Boolean).length ?? 0;

              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04 }}
                  className="border-b border-[#F0F0F0] bg-white"
                >
                  <div className="px-6 py-4">
                    <div className="flex items-start gap-3">
                      {/* Number */}
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 ${prod?.audioUrl ? 'bg-green-500 text-white' : 'bg-[#EEF3FF] text-[#2D6BE4]'}`}>
                        {prod?.audioUrl ? <CheckCircle2 className="w-4 h-4" /> : lezione.numero}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-[#0F1E3C]">{lezione.titolo}</p>
                        <p className="text-xs text-[#666] mt-0.5 leading-snug">{lezione.descrizione}</p>

                        {/* Production tags */}
                        <div className="flex flex-wrap gap-2 mt-2.5">
                          {/* Duration */}
                          <span className="flex items-center gap-1 text-[10px] px-2 py-0.5 bg-[#F0F4FF] text-[#2D6BE4] rounded-full font-medium">
                            <Clock className="w-2.5 h-2.5" />{lezione.durata_minuti}min
                          </span>
                          {/* Storyboard */}
                          {wordCount > 0 && (
                            <span className="flex items-center gap-1 text-[10px] px-2 py-0.5 bg-[#F0FFF4] text-green-700 rounded-full font-medium">
                              <FileText className="w-2.5 h-2.5" />{wordCount} parole
                            </span>
                          )}
                          {/* Voice */}
                          {prod?.audioUrl && (
                            <span className="flex items-center gap-1 text-[10px] px-2 py-0.5 bg-[#EEF3FF] text-[#2D6BE4] rounded-full font-medium">
                              <Mic className="w-2.5 h-2.5" /> Audio ✓
                            </span>
                          )}
                          {/* Avatar */}
                          {prod?.videoUrl && (
                            <span className="flex items-center gap-1 text-[10px] px-2 py-0.5 bg-[#F5F0FF] text-purple-600 rounded-full font-medium">
                              <Video className="w-2.5 h-2.5" /> Video ✓
                            </span>
                          )}
                          {/* Music */}
                          {music && (
                            <span className="flex items-center gap-1 text-[10px] px-2 py-0.5 bg-[#FFF8F0] text-amber-600 rounded-full font-medium">
                              <Music className="w-2.5 h-2.5" />{music.emoji} {music.label}
                            </span>
                          )}
                          {/* Allegati */}
                          {(sb?.attachments?.length ?? 0) > 0 && (
                            <span className="text-[10px] px-2 py-0.5 bg-[#F0F0F0] text-[#666] rounded-full font-medium">
                              📎 {sb!.attachments!.length} allegati
                            </span>
                          )}
                        </div>

                        {/* Key points */}
                        {lezione.punti_chiave?.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {lezione.punti_chiave.map((p, j) => (
                              <span key={j} className="text-[10px] px-2 py-0.5 bg-[#F8F9FC] border border-[#E8E8E8] text-[#666] rounded-full">{p}</span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}

            {/* Quiz summary */}
            {(project.quiz?.length ?? 0) > 0 && (
              <div className="px-6 py-4 bg-white border-b border-[#F0F0F0]">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#EEF3FF] flex items-center justify-center shrink-0">
                    <HelpCircle className="w-4 h-4 text-[#2D6BE4]" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#0F1E3C]">Quiz Finale</p>
                    <p className="text-xs text-[#666] mt-0.5">{project.quiz!.length} domande a risposta multipla</p>
                  </div>
                  <span className="ml-auto text-[10px] px-2 py-0.5 bg-[#EEF3FF] text-[#2D6BE4] rounded-full font-semibold">Incluso</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── RIGHT: Export + Publish ────────────────────────────────── */}
        <div className="w-72 shrink-0 flex flex-col overflow-hidden bg-white">
          {/* Publish CTA */}
          <div className="p-5 border-b border-[#F0F0F0]">
            <div className={`rounded-2xl p-4 mb-3 ${published ? 'bg-green-50 border border-green-200' : 'bg-gradient-to-br from-[#0F1E3C] to-[#2D6BE4]'}`}>
              <p className={`font-bold text-base mb-1 ${published ? 'text-green-800' : 'text-white'}`}>
                {published ? '✅ Corso Pubblicato' : '🚀 Pronto per il lancio!'}
              </p>
              <p className={`text-xs mb-3 leading-relaxed ${published ? 'text-green-700' : 'text-white/70'}`}>
                {published ? 'Il corso è visibile agli studenti.' : 'Rendi il corso accessibile agli studenti della piattaforma.'}
              </p>
              <button
                onClick={() => !published && setShowPublishModal(true)}
                className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-semibold text-sm transition-all ${
                  published ? 'bg-green-100 text-green-800 cursor-default' : 'bg-white text-[#0F1E3C] hover:bg-[#F0F4FF]'
                }`}
              >
                {published ? <><CheckCircle2 className="w-4 h-4" /> Pubblicato</> : <><Share2 className="w-4 h-4" /> Pubblica ora</>}
              </button>
            </div>
          </div>

          {/* Export options */}
          <div className="flex-1 overflow-y-auto p-5">
            <div className="flex items-center gap-2 mb-3">
              <Download className="w-4 h-4 text-[#2D6BE4]" />
              <h3 className="text-sm font-bold text-[#0F1E3C]">Esporta il corso</h3>
            </div>
            <div className="space-y-2">
              {EXPORT_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                return (
                  <button
                    key={opt.id}
                    onClick={() => handleExport(opt.id)}
                    className="group w-full flex items-center gap-3 p-3.5 rounded-xl border border-[#E8E8E8] hover:border-[#2D6BE4] hover:shadow-sm transition-all text-left"
                  >
                    <div className={`w-9 h-9 rounded-xl ${opt.bg} flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform`}>
                      <Icon className={`w-4 h-4 ${opt.color}`} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#0F1E3C]">{opt.label}</p>
                      <p className="text-[10px] text-[#999] leading-snug">{opt.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Back button */}
          <div className="p-5 border-t border-[#F0F0F0]">
            <button onClick={onPrev} className="w-full flex items-center justify-center gap-2 px-5 py-2.5 bg-white border border-[#E8E8E8] hover:border-[#2D6BE4] text-[#444] hover:text-[#2D6BE4] text-sm font-semibold rounded-xl transition-all">
              <ChevronLeft className="w-4 h-4" /> Torna al Quiz
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
