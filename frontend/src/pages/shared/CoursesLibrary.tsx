import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { BookOpen, Search, Clock, Layers, ChevronDown, ChevronUp, Sparkles, Globe } from 'lucide-react';
import { useAuthStore } from '@/store/auth.store';

// ── Memphis tokens ──────────────────────────────────────────────────────────
const TEAL   = '#0BBFA3';
const PINK   = '#FF3B5C';
const YELLOW = '#F5C431';
const BLUE   = '#2D4EFF';
const BLACK  = '#0D0D0D';
const SG     = { fontFamily: "'Space Grotesk', system-ui, sans-serif" };
const SM     = { fontFamily: "'Space Mono', monospace" };
const shadow = (c = BLACK, s = 4) => `${s}px ${s}px 0 ${c}`;

interface Quiz    { question: string; options: string[]; answer: string; explanation: string; }
interface Lesson  { number: number; title: string; content: string; quizzes: Quiz[]; }
interface SavedCourse {
  id?: string; title: string; description: string; duration: string;
  level: string; language?: string; objectives: string[]; lessons: Lesson[]; savedAt?: string;
}

const LEVEL_ACCENT: Record<string, string> = {
  Base: TEAL, Intermedio: YELLOW, Avanzato: PINK,
};
const LEVELS = ['Tutti', 'Base', 'Intermedio', 'Avanzato'];

// ── Course Card ─────────────────────────────────────────────────────────────
function CourseCard({ course, index }: { course: SavedCourse; index: number }) {
  const [open, setOpen]           = useState(false);
  const [openLesson, setOpenLesson] = useState<number | null>(null);
  const accent = LEVEL_ACCENT[course.level] ?? TEAL;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
      className="bg-white border-2 border-[#0D0D0D] overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
      style={{ boxShadow: shadow(accent, 5) }}
    >
      {/* Top accent bar */}
      <div className="h-1.5 w-full" style={{ background: accent }} />

      <div className="p-5 flex flex-col gap-3 flex-1">
        {/* Title + level badge */}
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-black text-[#0D0D0D] text-[15px] leading-snug line-clamp-2 flex-1" style={SG}>
            {course.title}
          </h3>
          <span className="text-[10px] font-black px-2 py-0.5 border border-[#0D0D0D] shrink-0 whitespace-nowrap"
            style={{ background: accent, color: '#fff', ...SM }}>
            {course.level}
          </span>
        </div>

        {/* Description */}
        <p className="text-[13px] text-[#555] line-clamp-2 leading-relaxed">{course.description}</p>

        {/* Meta pills */}
        <div className="flex flex-wrap gap-2">
          <span className="flex items-center gap-1 text-[11px] font-bold border border-[#E0E0E0] px-2 py-0.5 text-[#666]" style={SM}>
            <Layers className="w-3 h-3" />{course.lessons.length} lezioni
          </span>
          <span className="flex items-center gap-1 text-[11px] font-bold border border-[#E0E0E0] px-2 py-0.5 text-[#666]" style={SM}>
            <Clock className="w-3 h-3" />{course.duration}
          </span>
          {course.language && (
            <span className="flex items-center gap-1 text-[11px] font-bold border border-[#E0E0E0] px-2 py-0.5 text-[#666]" style={SM}>
              <Globe className="w-3 h-3" />{course.language}
            </span>
          )}
        </div>

        {/* Objectives */}
        {course.objectives?.slice(0, 2).map((obj, i) => (
          <div key={i} className="flex items-start gap-1.5 text-[12px] text-[#444]">
            <span className="mt-0.5 shrink-0 font-black" style={{ color: accent }}>→</span>
            <span className="line-clamp-1">{obj}</span>
          </div>
        ))}

        {/* Footer */}
        <div className="mt-auto pt-3 border-t-2 border-[#F0F0F0] flex items-center justify-between">
          <span className="text-[10px] text-[#CCC]" style={SM}>
            {course.savedAt
              ? new Date(course.savedAt).toLocaleDateString('it-IT', { day: '2-digit', month: 'short', year: 'numeric' })
              : ''}
          </span>
          <button
            onClick={() => setOpen((v) => !v)}
            className="flex items-center gap-1 text-[12px] font-black border-2 border-[#0D0D0D] px-3 py-1 transition-all hover:opacity-80"
            style={{ background: open ? BLACK : accent, color: '#fff', ...SG }}
          >
            {open ? 'Chiudi' : 'Apri Corso'}
            {open ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
        </div>
      </div>

      {/* Lessons drawer */}
      {open && (
        <div className="border-t-2 border-[#0D0D0D] px-5 py-4 space-y-2" style={{ background: '#F8F8F6' }}>
          <p className="text-[9px] font-black text-[#999] uppercase tracking-[0.2em] mb-3" style={SM}>
            Lezioni del corso
          </p>
          {course.lessons.map((lesson) => (
            <div key={lesson.number} className="border-2 border-[#0D0D0D] bg-white overflow-hidden"
              style={{ boxShadow: shadow(accent, 2) }}>
              <button
                onClick={() => setOpenLesson(openLesson === lesson.number ? null : lesson.number)}
                className="w-full flex items-center justify-between px-4 py-2.5 text-left hover:bg-[#FAFAF8] transition-colors"
              >
                <div className="flex items-center gap-2.5 text-[13px]">
                  <span className="w-5 h-5 border border-[#0D0D0D] flex items-center justify-center text-[9px] font-black shrink-0"
                    style={{ background: accent, color: '#fff', ...SM }}>
                    {lesson.number}
                  </span>
                  <span className="font-bold text-[#0D0D0D] line-clamp-1" style={SG}>{lesson.title}</span>
                </div>
                {(lesson.quizzes?.length ?? 0) > 0 && (
                  <span className="text-[10px] font-black text-[#999] shrink-0 ml-2" style={SM}>
                    {lesson.quizzes.length} quiz
                  </span>
                )}
              </button>
              {openLesson === lesson.number && (
                <div className="px-4 pb-4 border-t-2 border-[#E8E8E8] pt-3">
                  <p className="text-[13px] text-[#555] leading-relaxed whitespace-pre-line">{lesson.content}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
}

// ── Main ────────────────────────────────────────────────────────────────────
export default function CoursesLibrary() {
  const user   = useAuthStore((s) => s.user);
  const role   = user?.role ?? 'STUDENT';
  const prefix = role === 'ADMIN' ? '/admin' : role === 'TEACHER' ? '/teacher' : '/student';

  const [search, setSearch] = useState('');
  const [level, setLevel]   = useState('Tutti');

  const all: SavedCourse[] = useMemo(() => {
    try { return JSON.parse(localStorage.getItem('learnai-saved-courses') ?? '[]'); } catch { return []; }
  }, []);

  const filtered = useMemo(() => all.filter((c) => {
    const q = search.toLowerCase();
    return (!q || c.title.toLowerCase().includes(q) || c.description?.toLowerCase().includes(q))
      && (level === 'Tutti' || c.level === level);
  }), [all, search, level]);

  return (
    <div className="max-w-6xl mx-auto">

      {/* ── Page header ───────────────────────────────────────────── */}
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <div className="flex items-end justify-between flex-wrap gap-4">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#999] mb-2" style={SM}>
              Libreria
            </p>
            <h1 className="text-3xl font-black text-[#0D0D0D] tracking-tight leading-none" style={SG}>
              I MIEI CORSI
            </h1>
            <p className="text-[13px] text-[#888] mt-2">
              {all.length > 0
                ? `${all.length} cors${all.length === 1 ? 'o' : 'i'} nella libreria`
                : "Nessun corso ancora — creane uno con l'AI"}
            </p>
          </div>

          {/* Count badge */}
          {all.length > 0 && (
            <div className="border-2 border-[#0D0D0D] px-4 py-2 text-center"
              style={{ background: TEAL, boxShadow: shadow(BLACK, 3) }}>
              <p className="text-2xl font-black text-white leading-none" style={SG}>{all.length}</p>
              <p className="text-[10px] font-black text-white/70 uppercase tracking-wide" style={SM}>corsi</p>
            </div>
          )}
        </div>

        {/* Divider with dots */}
        <div className="mt-5 flex items-center gap-3">
          <div className="flex-1 border-t-2 border-[#0D0D0D]" />
          {[TEAL, PINK, YELLOW, BLUE].map((c) => (
            <div key={c} className="w-2 h-2 border border-[#0D0D0D]" style={{ background: c }} />
          ))}
          <div className="flex-1 border-t-2 border-[#0D0D0D]" />
        </div>
      </motion.div>

      {/* ── Filters ───────────────────────────────────────────────── */}
      {all.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}
          className="flex flex-col sm:flex-row gap-3 mb-6"
        >
          {/* Search */}
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#BBB]" />
            <input
              type="text"
              placeholder="Cerca corso..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 text-[13px] border-2 border-[#0D0D0D] bg-white focus:outline-none font-medium text-[#0D0D0D] placeholder:text-[#CCC] transition-all"
              style={{ boxShadow: search ? shadow(TEAL, 3) : 'none', ...SG }}
            />
          </div>

          {/* Level filters */}
          <div className="flex gap-1.5 flex-wrap">
            {LEVELS.map((l) => (
              <button
                key={l}
                onClick={() => setLevel(l)}
                className="px-3 py-2 text-[12px] font-black border-2 border-[#0D0D0D] transition-all"
                style={{
                  background: level === l ? BLACK : '#fff',
                  color: level === l ? '#fff' : BLACK,
                  boxShadow: level === l ? shadow(TEAL, 3) : 'none',
                  ...SG,
                }}
              >
                {l}
              </button>
            ))}
          </div>
        </motion.div>
      )}

      {/* ── Grid ──────────────────────────────────────────────────── */}
      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((c, i) => <CourseCard key={c.id ?? i} course={c} index={i} />)}
        </div>
      ) : all.length > 0 ? (
        /* No results */
        <div className="flex flex-col items-center py-20 border-2 border-dashed border-[#D0D0D0]">
          <Search className="w-10 h-10 text-[#DDD] mb-3" />
          <p className="text-[#999] font-bold text-sm" style={SG}>Nessun corso trovato</p>
          <button
            onClick={() => { setSearch(''); setLevel('Tutti'); }}
            className="mt-4 text-[12px] font-black border-2 border-[#0D0D0D] px-4 py-2 transition-all hover:opacity-80"
            style={{ background: TEAL, color: '#fff', ...SG }}
          >
            Rimuovi filtri
          </button>
        </div>
      ) : (
        /* Empty state */
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center py-24 text-center"
        >
          {/* Icon card with offset */}
          <div className="relative mx-auto mb-8 w-24 h-24">
            <div className="absolute inset-0 translate-x-2 translate-y-2 border-2 border-[#0D0D0D]" style={{ background: YELLOW }} />
            <div className="relative w-24 h-24 border-2 border-[#0D0D0D] flex items-center justify-center" style={{ background: TEAL }}>
              <BookOpen className="w-10 h-10 text-white" />
            </div>
          </div>

          <h2 className="text-2xl font-black text-[#0D0D0D] mb-3" style={SG}>NESSUN CORSO ANCORA</h2>
          <p className="text-[#666] text-[14px] max-w-xs mb-8 leading-relaxed">
            Genera il tuo primo corso con l'AI e salvalo per vederlo apparire qui.
          </p>

          <Link
            to={`${prefix}/create-ai`}
            className="inline-flex items-center gap-2 px-6 py-3.5 border-2 border-[#0D0D0D] font-black text-[14px] text-[#0D0D0D] transition-all hover:opacity-90"
            style={{ background: TEAL, boxShadow: shadow(BLACK, 4), ...SG }}
          >
            <Sparkles className="w-4 h-4" />
            Crea Corso AI
          </Link>

          {/* Decoration */}
          <div className="flex justify-center gap-2 mt-8 opacity-30">
            {[TEAL, PINK, YELLOW, BLUE].map((c) => (
              <div key={c} className="w-2.5 h-2.5 border border-[#0D0D0D]" style={{ background: c }} />
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}
