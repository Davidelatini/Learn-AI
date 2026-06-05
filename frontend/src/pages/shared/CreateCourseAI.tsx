import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import api from '@/api/axios';
import { useAuthStore } from '@/store/auth.store';

// ─── Types ───────────────────────────────────────────────────────────────────

interface Quiz {
  question: string;
  options: string[];
  answer: string;
  explanation: string;
}

interface Lesson {
  number: number;
  title: string;
  content: string;
  quizzes: Quiz[];
}

interface GeneratedCourse {
  title: string;
  description: string;
  duration: string;
  level: string;
  objectives: string[];
  lessons: Lesson[];
}

// ─── Loading messages ─────────────────────────────────────────────────────────

const LOADING_MESSAGES = [
  'Analizzando l\'argomento...',
  'Strutturando il corso...',
  'Creando le lezioni...',
  'Generando i quiz...',
  'Quasi pronto...',
];

// ─── Selettore stilizzato ─────────────────────────────────────────────────────

function Select({
  label, value, onChange, options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm font-medium text-[#1A1A1A]">{label}</Label>
      <div className="flex gap-2 flex-wrap">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            className={`px-4 py-2 rounded-lg text-sm font-medium border transition-all ${
              value === o.value
                ? 'bg-[#2D6BE4] text-white border-[#2D6BE4]'
                : 'bg-white text-[#6B6B6B] border-border hover:border-[#2D6BE4] hover:text-[#2D6BE4]'
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── Lesson accordion ────────────────────────────────────────────────────────

function LessonCard({ lesson, index }: { lesson: Lesson; index: number }) {
  const [open, setOpen] = useState(index === 0);
  const [showQuiz, setShowQuiz] = useState(false);

  return (
    <Card className="overflow-hidden border border-border">
      <button
        className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-[#F7F7F5] transition-colors"
        onClick={() => setOpen((o) => !o)}
      >
        <div className="flex items-center gap-3">
          <span className="w-7 h-7 rounded-full bg-[#EEF3FC] text-[#2D6BE4] text-xs font-bold flex items-center justify-center shrink-0">
            {lesson.number}
          </span>
          <span className="font-medium text-[#1A1A1A] text-sm">{lesson.title}</span>
          <span className="text-xs bg-[#EEF3FC] text-[#2D6BE4] px-2 py-0.5 rounded-full font-medium">
            Quiz incluso
          </span>
        </div>
        <span className="text-[#6B6B6B] text-lg">{open ? '−' : '+'}</span>
      </button>

      {open && (
        <div className="px-5 pb-5 border-t border-border">
          {/* Contenuto */}
          <div className="mt-4 space-y-3">
            {lesson.content.split('\n\n').filter(Boolean).map((para, i) => (
              <p key={i} className="text-sm text-[#1A1A1A] leading-relaxed">{para}</p>
            ))}
          </div>

          {/* Toggle quiz */}
          <button
            className="mt-5 text-sm font-medium text-[#2D6BE4] hover:underline flex items-center gap-1"
            onClick={() => setShowQuiz((v) => !v)}
          >
            {showQuiz ? '▲ Nascondi quiz' : '▼ Mostra quiz'} ({lesson.quizzes?.length ?? 0} domande)
          </button>

          {showQuiz && (
            <div className="mt-3 space-y-4">
              {(lesson.quizzes ?? []).map((q, qi) => (
                <div key={qi} className="bg-[#F7F7F5] rounded-lg p-4">
                  <p className="text-sm font-medium text-[#1A1A1A] mb-2">
                    {qi + 1}. {q.question}
                  </p>
                  <ul className="space-y-1 mb-2">
                    {q.options.map((opt, oi) => (
                      <li key={oi} className={`text-xs px-3 py-1.5 rounded-md ${
                        opt.startsWith(q.answer + ')')
                          ? 'bg-green-50 text-green-700 font-medium'
                          : 'text-[#6B6B6B]'
                      }`}>
                        {opt}
                      </li>
                    ))}
                  </ul>
                  <p className="text-xs text-[#6B6B6B] italic">💡 {q.explanation}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function CreateCourseAI() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const [step, setStep] = useState<'form' | 'loading' | 'result'>('form');
  const [topic, setTopic] = useState('');
  const [level, setLevel] = useState('Intermedio');
  const [lessonCount, setLessonCount] = useState('5');
  const [language, setLanguage] = useState('Italiano');
  const [loadingMsg, setLoadingMsg] = useState(0);
  const [course, setCourse] = useState<GeneratedCourse | null>(null);
  const [error, setError] = useState('');
  const [editMode, setEditMode] = useState(false);
  const [editedCourse, setEditedCourse] = useState<GeneratedCourse | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Cicla i messaggi durante il loading
  useEffect(() => {
    if (step === 'loading') {
      setLoadingMsg(0);
      intervalRef.current = setInterval(() => {
        setLoadingMsg((m) => (m + 1) % LOADING_MESSAGES.length);
      }, 2500);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [step]);

  async function handleGenerate() {
    if (!topic.trim()) { setError('Inserisci un argomento'); return; }
    setError('');
    setStep('loading');

    try {
      const { data } = await api.post('/api/ai/generate-course', {
        topic: topic.trim(),
        level,
        lessonCount: parseInt(lessonCount),
        language,
      });
      setCourse(data.data);
      setEditedCourse(data.data);
      setStep('result');
    } catch (e: unknown) {
      const err = e as { response?: { data?: { error?: string } } };
      setError(err.response?.data?.error ?? 'Errore durante la generazione');
      setStep('form');
    }
  }

  function handleSave() {
    const saved = JSON.parse(localStorage.getItem('learnai-saved-courses') ?? '[]');
    const toSave = editMode ? editedCourse : course;
    saved.unshift({ ...toSave, id: Date.now().toString(), savedAt: new Date().toISOString() });
    localStorage.setItem('learnai-saved-courses', JSON.stringify(saved));
    const prefix = user?.role === 'ADMIN' ? '/admin' : user?.role === 'TEACHER' ? '/teacher' : '/student';
    navigate(`${prefix}/courses`);
  }

  function handleCopy() {
    navigator.clipboard.writeText(JSON.stringify(editMode ? editedCourse : course, null, 2));
    alert('JSON copiato!');
  }

  const displayCourse = editMode ? editedCourse : course;

  // ── FORM ──────────────────────────────────────────────────────────────────
  if (step === 'form') {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-semibold text-[#1A1A1A]">Crea Corso con AI ✨</h1>
          <p className="text-[#6B6B6B] mt-1 text-sm">
            Descrivi l'argomento e l'AI genererà un corso completo in pochi secondi
          </p>
        </div>

        <Card className="p-6 space-y-6">
          {/* Topic */}
          <div className="space-y-1.5">
            <Label className="text-sm font-medium text-[#1A1A1A]">Argomento del corso</Label>
            <textarea
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Es: Sicurezza sul lavoro per operai, Marketing digitale per PMI, Gestione del tempo..."
              rows={3}
              className="w-full px-3 py-2 rounded-lg border border-border bg-white text-sm text-[#1A1A1A] placeholder:text-[#6B6B6B] focus:outline-none focus:ring-2 focus:ring-[#2D6BE4] resize-none"
            />
            {error && <p className="text-red-500 text-xs">{error}</p>}
          </div>

          {/* Level */}
          <Select
            label="Livello"
            value={level}
            onChange={setLevel}
            options={[
              { value: 'Base', label: 'Base' },
              { value: 'Intermedio', label: 'Intermedio' },
              { value: 'Avanzato', label: 'Avanzato' },
            ]}
          />

          {/* Lesson count */}
          <Select
            label="Numero di lezioni"
            value={lessonCount}
            onChange={setLessonCount}
            options={[
              { value: '3', label: '3 lezioni' },
              { value: '5', label: '5 lezioni' },
              { value: '8', label: '8 lezioni' },
              { value: '10', label: '10 lezioni' },
            ]}
          />

          {/* Language */}
          <Select
            label="Lingua"
            value={language}
            onChange={setLanguage}
            options={[
              { value: 'Italiano', label: '🇮🇹 Italiano' },
              { value: 'Inglese', label: '🇬🇧 English' },
            ]}
          />

          <Button size="lg" className="w-full text-base" onClick={handleGenerate}>
            ✨ Genera Corso
          </Button>
        </Card>
      </div>
    );
  }

  // ── LOADING ───────────────────────────────────────────────────────────────
  if (step === 'loading') {
    return (
      <div className="max-w-2xl mx-auto flex flex-col items-center justify-center py-32">
        <div className="w-16 h-16 rounded-2xl bg-[#EEF3FC] flex items-center justify-center mb-6 animate-pulse">
          <span className="text-3xl">✨</span>
        </div>
        <h2 className="text-lg font-semibold text-[#1A1A1A] mb-2">Generazione in corso</h2>
        <p className="text-[#2D6BE4] font-medium text-sm animate-pulse">
          {LOADING_MESSAGES[loadingMsg]}
        </p>
        <div className="mt-8 flex gap-1">
          {LOADING_MESSAGES.map((_, i) => (
            <div
              key={i}
              className={`h-1.5 rounded-full transition-all duration-500 ${
                i === loadingMsg ? 'w-6 bg-[#2D6BE4]' : 'w-1.5 bg-[#D1D5DB]'
              }`}
            />
          ))}
        </div>
      </div>
    );
  }

  // ── RESULT ────────────────────────────────────────────────────────────────
  if (!displayCourse) return null;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#1A1A1A]">Crea Corso con AI ✨</h1>
          <p className="text-[#6B6B6B] mt-1 text-sm">Corso generato con successo</p>
        </div>
        <button
          onClick={() => { setStep('form'); setCourse(null); setEditMode(false); }}
          className="text-sm text-[#6B6B6B] hover:text-[#1A1A1A] underline shrink-0"
        >
          ← Nuovo corso
        </button>
      </div>

      {/* Action buttons */}
      <div className="flex gap-2 flex-wrap">
        <Button variant="outline" size="sm" onClick={handleCopy}>📋 Copia JSON</Button>
        <Button variant="outline" size="sm" onClick={() => setEditMode((v) => !v)}>
          ✏️ {editMode ? 'Visualizza' : 'Modifica'}
        </Button>
        <Button variant="outline" size="sm" onClick={handleSave}>💾 Salva corso</Button>
        <Button size="sm" onClick={() => { setStep('form'); }}>🔄 Rigenera</Button>
      </div>

      {/* Course header card */}
      <Card className="p-6 space-y-4">
        {editMode ? (
          <Input
            value={editedCourse!.title}
            onChange={(e) => setEditedCourse({ ...editedCourse!, title: e.target.value })}
            className="text-xl font-semibold"
          />
        ) : (
          <h2 className="text-xl font-semibold text-[#1A1A1A]">{displayCourse.title}</h2>
        )}

        <div className="flex gap-3 flex-wrap">
          <span className="text-xs bg-[#EEF3FC] text-[#2D6BE4] px-3 py-1 rounded-full font-medium">
            {displayCourse.level}
          </span>
          <span className="text-xs bg-[#F7F7F5] text-[#6B6B6B] px-3 py-1 rounded-full">
            🕐 {displayCourse.duration}
          </span>
          <span className="text-xs bg-[#F7F7F5] text-[#6B6B6B] px-3 py-1 rounded-full">
            📚 {displayCourse.lessons?.length ?? 0} lezioni
          </span>
        </div>

        {editMode ? (
          <textarea
            value={editedCourse!.description}
            onChange={(e) => setEditedCourse({ ...editedCourse!, description: e.target.value })}
            rows={3}
            className="w-full px-3 py-2 rounded-lg border border-border text-sm text-[#1A1A1A] focus:outline-none focus:ring-2 focus:ring-[#2D6BE4] resize-none"
          />
        ) : (
          <p className="text-sm text-[#6B6B6B] leading-relaxed">{displayCourse.description}</p>
        )}

        {/* Obiettivi */}
        {displayCourse.objectives?.length > 0 && (
          <div>
            <p className="text-sm font-medium text-[#1A1A1A] mb-2">Obiettivi di apprendimento</p>
            <ul className="space-y-1.5">
              {displayCourse.objectives.map((obj, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-[#1A1A1A]">
                  <span className="text-green-500 mt-0.5 shrink-0">✓</span>
                  {editMode ? (
                    <Input
                      value={editedCourse!.objectives[i]}
                      onChange={(e) => {
                        const objs = [...editedCourse!.objectives];
                        objs[i] = e.target.value;
                        setEditedCourse({ ...editedCourse!, objectives: objs });
                      }}
                      className="h-7 text-sm py-0"
                    />
                  ) : (
                    <span>{obj}</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </Card>

      {/* Lessons */}
      <div>
        <h3 className="text-sm font-semibold text-[#1A1A1A] mb-3 uppercase tracking-wide">
          Lezioni
        </h3>
        <div className="space-y-2">
          {displayCourse.lessons?.map((lesson, i) => (
            <LessonCard key={i} lesson={lesson} index={i} />
          ))}
        </div>
      </div>
    </div>
  );
}
