import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Clapperboard, Clock, CheckCircle2, Circle, FileEdit, Trash2, ChevronRight } from 'lucide-react';
import Step1Idea from './Step1Idea';
import Step2Storyboard from './Step2Storyboard';
import Step3Produci from './Step3Produci';
import Step4Quiz from './Step4Quiz';
import Step4Pubblica from './Step4Pubblica';

// ─── Shared Types ────────────────────────────────────────────────────────────

export interface CourseLesson {
  numero: number;
  titolo: string;
  descrizione: string;
  durata_minuti: number;
  punti_chiave: string[];
  script_intro: string;
}

export interface GeneratedCourse {
  titolo: string;
  descrizione: string;
  obiettivi: string[];
  durata_totale: string;
  lezioni: CourseLesson[];
}

export interface Attachment {
  id: string;
  name: string;
  type: string;
  size: number;
  dataUrl: string;
}

export interface StoryboardLesson {
  lessonIndex: number;
  script: string;
  note: string;
  attachments?: Attachment[];
}

export interface ProductionLesson {
  lessonIndex: number;
  selectedVoiceId: string;
  audioUrl: string;
  selectedAvatarId: string;
  videoUrl: string;
  selectedMusicId: string;
  musicUrl: string;
  musicVolume: number;
  stato: 'non_iniziata' | 'in_produzione' | 'completata';
}

export interface QuizQuestion {
  id: string;
  domanda: string;
  opzioni: string[];
  risposta_corretta: number;
  spiegazione: string;
}

export interface Project {
  id: string;
  titolo: string;
  stepCorrente: number;
  dataModifica: string;
  stato: 'bozza' | 'in_produzione' | 'completato';
  argomento: string;
  livello: string;
  nLezioni: number;
  lingua: string;
  struttura?: GeneratedCourse;
  storyboard?: StoryboardLesson[];
  produzione?: ProductionLesson[];
  quiz?: QuizQuestion[];
}

// ─── Storage ─────────────────────────────────────────────────────────────────

const STORAGE_KEY = 'learnai-studio-projects';

function loadProjects(): Project[] {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]'); } catch { return []; }
}

function saveProjects(projects: Project[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
}

function newProject(): Project {
  return {
    id: Date.now().toString(),
    titolo: 'Nuovo Progetto',
    stepCorrente: 1,
    dataModifica: new Date().toISOString(),
    stato: 'bozza',
    argomento: '',
    livello: 'Base',
    nLezioni: 5,
    lingua: 'Italiano',
  };
}

// ─── Step Progress Bar ───────────────────────────────────────────────────────

const STEPS = [
  { n: 1, label: 'Idea' },
  { n: 2, label: 'Storyboard' },
  { n: 3, label: 'Produci' },
  { n: 4, label: 'Quiz' },
  { n: 5, label: 'Pubblica' },
];

const TEAL   = '#0BBFA3';
const YELLOW = '#F5C431';
const BLACK  = '#0D0D0D';
const SG     = { fontFamily: "'Space Grotesk', system-ui, sans-serif" };
const SM     = { fontFamily: "'Space Mono', monospace" };

function StepProgress({ current }: { current: number }) {
  return (
    <div className="flex items-center gap-0 px-5 py-3.5 border-b-2 border-[#0D0D0D] bg-white shrink-0">
      {STEPS.map((s, i) => (
        <div key={s.n} className="flex items-center">
          <div className="flex items-center gap-2">
            {/* Circle */}
            <div className={`w-7 h-7 border-2 border-[#0D0D0D] flex items-center justify-center text-xs font-black transition-all`}
              style={{
                background: current > s.n ? TEAL : current === s.n ? BLACK : '#fff',
                color: current > s.n ? '#fff' : current === s.n ? '#fff' : '#BBB',
                boxShadow: current === s.n ? `2px 2px 0 ${TEAL}` : 'none',
                ...SG,
              }}>
              {current > s.n ? <CheckCircle2 className="w-3.5 h-3.5" /> : s.n}
            </div>
            {/* Label */}
            <span className="text-[12px] font-bold hidden sm:block uppercase tracking-wide"
              style={{
                color: current === s.n ? BLACK : current > s.n ? TEAL : '#CCC',
                ...SM,
              }}>
              {s.label}
            </span>
          </div>
          {i < STEPS.length - 1 && (
            <div className="h-0.5 w-5 sm:w-8 mx-2 border-t-2 transition-all"
              style={{ borderStyle: current > s.n ? 'solid' : 'dashed', borderColor: current > s.n ? TEAL : '#D1D5DB' }} />
          )}
        </div>
      ))}
    </div>
  );
}

// ─── Main Studio Component ───────────────────────────────────────────────────

export default function Studio() {
  const [projects, setProjects] = useState<Project[]>(loadProjects);
  const [activeId, setActiveId] = useState<string | null>(() => {
    const saved = loadProjects();
    return saved.length > 0 ? saved[0].id : null;
  });

  const activeProject = projects.find((p) => p.id === activeId) ?? null;

  const persist = useCallback((updated: Project[]) => {
    setProjects(updated);
    saveProjects(updated);
  }, []);

  const updateProject = useCallback((id: string, data: Partial<Project>) => {
    setProjects((prev) => {
      const updated = prev.map((p) =>
        p.id === id ? { ...p, ...data, dataModifica: new Date().toISOString() } : p
      );
      saveProjects(updated);
      return updated;
    });
  }, []);

  const handleNewProject = () => {
    const p = newProject();
    const updated = [p, ...projects];
    persist(updated);
    setActiveId(p.id);
  };

  const handleDelete = (id: string) => {
    const updated = projects.filter((p) => p.id !== id);
    persist(updated);
    if (activeId === id) setActiveId(updated[0]?.id ?? null);
  };

  const goTo = (step: number) => {
    if (!activeProject) return;
    updateProject(activeProject.id, { stepCorrente: step });
  };

  const statoIcon = (s: Project['stato']) => {
    if (s === 'completato') return <CheckCircle2 className="w-3 h-3 text-green-500" />;
    if (s === 'in_produzione') return <Circle className="w-3 h-3 text-amber-400 fill-amber-400" />;
    return <Circle className="w-3 h-3 text-[#CCC]" />;
  };

  return (
    <div className="-m-6 flex h-[calc(100vh-64px)] overflow-hidden">

      {/* ── Sidebar ─────────────────────────────────────────────────── */}
      <aside className="w-60 shrink-0 flex flex-col overflow-hidden border-r-2 border-[#0D0D0D]" style={{ background: BLACK }}>

        {/* Header */}
        <div className="px-4 py-4 border-b-2 border-white/10 flex items-center gap-2.5">
          <div className="w-7 h-7 border-2 border-white/20 flex items-center justify-center shrink-0" style={{ background: TEAL }}>
            <Clapperboard className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="font-black text-white text-[15px]" style={SG}>Studio</span>
          <span className="ml-auto text-[9px] font-black px-1.5 py-0.5 border border-[#0D0D0D]"
            style={{ background: YELLOW, color: BLACK, ...SM }}>AI</span>
        </div>

        {/* New project button */}
        <div className="px-3 py-3 border-b-2 border-white/10">
          <button
            onClick={handleNewProject}
            className="w-full flex items-center gap-2 px-3 py-2.5 border-2 border-[#0D0D0D] font-black text-[13px] text-[#0D0D0D] transition-all hover:opacity-90 active:translate-x-px active:translate-y-px"
            style={{ background: TEAL, boxShadow: '3px 3px 0 rgba(255,255,255,0.15)', ...SG }}
          >
            <Plus className="w-4 h-4" />
            Nuovo Progetto
          </button>
        </div>

        {/* Projects list */}
        <div className="flex-1 overflow-y-auto py-3">
          {projects.length > 0 && (
            <>
              <p className="text-[9px] font-black text-white/25 uppercase tracking-[0.2em] px-4 mb-2" style={SM}>
                I TUOI PROGETTI
              </p>
              <div className="space-y-px px-2">
                {projects.slice(0, 8).map((p) => (
                  <div
                    key={p.id}
                    onClick={() => setActiveId(p.id)}
                    className="group flex items-start gap-2 px-3 py-2.5 cursor-pointer transition-all relative border-2"
                    style={{
                      borderColor: activeId === p.id ? TEAL : 'transparent',
                      background: activeId === p.id ? 'rgba(11,191,163,0.12)' : 'transparent',
                    }}
                  >
                    {/* Active bar */}
                    {activeId === p.id && (
                      <div className="absolute left-0 top-0 bottom-0 w-0.5" style={{ background: TEAL }} />
                    )}
                    <div className="mt-0.5 shrink-0">{statoIcon(p.stato)}</div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-bold line-clamp-1"
                        style={{ color: activeId === p.id ? '#fff' : 'rgba(255,255,255,0.5)', ...SG }}>
                        {p.titolo}
                      </p>
                      <p className="text-[10px] text-white/25 mt-0.5 flex items-center gap-1" style={SM}>
                        <Clock className="w-2.5 h-2.5" />
                        {new Date(p.dataModifica).toLocaleDateString('it-IT', { day: '2-digit', month: 'short' })}
                      </p>
                    </div>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleDelete(p.id); }}
                      className="opacity-0 group-hover:opacity-100 text-white/20 hover:text-[#FF3B5C] transition-all p-0.5 shrink-0"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* Tools */}
          <div className="mt-5 px-3">
            <p className="text-[9px] font-black text-white/25 uppercase tracking-[0.2em] px-1 mb-2" style={SM}>STRUMENTI</p>
            <div className="space-y-px">
              {[
                { icon: '📋', label: 'Storyboard',     step: 2 },
                { icon: '🎙️', label: 'Voice Studio',   step: 3 },
                { icon: '🎬', label: 'Avatar Creator',  step: 3 },
                { icon: '🎵', label: 'Music Studio',    step: 3 },
                { icon: '❓', label: 'Quiz Finale',     step: 4 },
              ].map((t) => (
                <button
                  key={t.label}
                  onClick={() => activeProject && goTo(t.step)}
                  className="w-full flex items-center gap-2.5 px-3 py-2 border-2 border-transparent text-white/35 hover:text-white hover:border-white/10 hover:bg-white/5 transition-all text-[12px] font-bold"
                  style={SG}
                >
                  <span className="text-sm">{t.icon}</span>
                  {t.label}
                  {activeProject && <ChevronRight className="w-3 h-3 ml-auto opacity-40" />}
                </button>
              ))}
            </div>
          </div>

          {/* Bottom Memphis decoration */}
          <div className="px-4 mt-6 opacity-10">
            <svg width="100%" height="8" viewBox="0 0 200 8">
              {Array.from({ length: 11 }, (_, i) => (
                <circle key={i} cx={10 + i * 18} cy={4} r={3} fill="#fff" />
              ))}
            </svg>
          </div>
        </div>
      </aside>

      {/* ── Main area ───────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col overflow-hidden" style={{ background: '#FAFAF8' }}>
        {activeProject ? (
          <>
            <StepProgress current={activeProject.stepCorrente} />
            <div className="flex-1 overflow-y-auto p-6 graph-paper">
              {/* Step title */}
              <motion.div
                key={`title-${activeProject.stepCorrente}`}
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-6"
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] px-2 py-0.5 border border-[#0D0D0D]"
                    style={{ background: TEAL, color: '#fff', ...SM }}>
                    Step {activeProject.stepCorrente} di 5
                  </span>
                  <FileEdit className="w-3.5 h-3.5 text-[#999]" />
                </div>
                <h1 className="text-2xl font-black text-[#0D0D0D] tracking-tight" style={SG}>
                  {activeProject.stepCorrente === 1 && 'DI COSA PARLA IL TUO CORSO?'}
                  {activeProject.stepCorrente === 2 && `STORYBOARD — ${(activeProject.struttura?.titolo ?? activeProject.titolo).toUpperCase()}`}
                  {activeProject.stepCorrente === 3 && 'PRODUCI I TUOI CONTENUTI'}
                  {activeProject.stepCorrente === 4 && 'QUIZ FINALE DEL CORSO'}
                  {activeProject.stepCorrente === 5 && 'IL TUO CORSO È PRONTO'}
                </h1>
              </motion.div>

              {/* Step content */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={`step-${activeProject.id}-${activeProject.stepCorrente}`}
                  initial={{ opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -16 }}
                  transition={{ duration: 0.25 }}
                >
                  {activeProject.stepCorrente === 1 && (
                    <Step1Idea
                      project={activeProject}
                      onUpdate={(data) => updateProject(activeProject.id, data)}
                      onNext={() => goTo(2)}
                    />
                  )}
                  {activeProject.stepCorrente === 2 && (
                    <Step2Storyboard
                      project={activeProject}
                      onUpdate={(data) => updateProject(activeProject.id, data)}
                      onNext={() => goTo(3)}
                      onPrev={() => goTo(1)}
                    />
                  )}
                  {activeProject.stepCorrente === 3 && (
                    <Step3Produci
                      project={activeProject}
                      onUpdate={(data) => updateProject(activeProject.id, data)}
                      onNext={() => goTo(4)}
                      onPrev={() => goTo(2)}
                    />
                  )}
                  {activeProject.stepCorrente === 4 && (
                    <Step4Quiz
                      project={activeProject}
                      onUpdate={(data) => updateProject(activeProject.id, data)}
                      onNext={() => goTo(5)}
                      onPrev={() => goTo(3)}
                    />
                  )}
                  {activeProject.stepCorrente === 5 && (
                    <Step4Pubblica
                      project={activeProject}
                      onUpdate={(data) => updateProject(activeProject.id, data)}
                      onPrev={() => goTo(4)}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </>
        ) : (
          /* Empty state */
          <div className="flex-1 flex flex-col items-center justify-center graph-paper px-6">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center max-w-sm"
            >
              {/* Icon card */}
              <div className="relative mx-auto mb-8 w-24 h-24">
                <div className="absolute inset-0 translate-x-2 translate-y-2 border-2 border-[#0D0D0D]" style={{ background: YELLOW }} />
                <div className="relative w-24 h-24 border-2 border-[#0D0D0D] flex items-center justify-center" style={{ background: TEAL }}>
                  <Clapperboard className="w-10 h-10 text-white" />
                </div>
              </div>

              <h2 className="text-2xl font-black text-[#0D0D0D] mb-3 tracking-tight" style={SG}>
                BENVENUTO NELLO STUDIO
              </h2>
              <p className="text-[#666] text-[14px] leading-relaxed mb-8">
                Crea corsi professionali con AI, avatar, voce e musica.<br />
                Inizia creando il tuo primo progetto.
              </p>

              <button
                onClick={handleNewProject}
                className="inline-flex items-center gap-2 px-6 py-3.5 border-2 border-[#0D0D0D] font-black text-[14px] text-[#0D0D0D] transition-all hover:opacity-90 active:translate-x-px active:translate-y-px"
                style={{ background: TEAL, boxShadow: '4px 4px 0 #0D0D0D', ...SG }}
              >
                <Plus className="w-4 h-4" />
                Crea il tuo primo progetto
              </button>

              {/* Decoration dots */}
              <div className="flex justify-center gap-2 mt-8 opacity-30">
                {[TEAL, '#FF3B5C', YELLOW, '#2D4EFF'].map((c) => (
                  <div key={c} className="w-2.5 h-2.5 border border-[#0D0D0D]" style={{ background: c }} />
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </div>
    </div>
  );
}
