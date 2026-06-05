import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Mic, Video, Music, Play, Pause, Volume2, Loader2, CheckCircle2, Circle, Download, AlertCircle, Settings, FileText, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/auth.store';
import type { Project, ProductionLesson } from './Studio';

interface Props {
  project: Project;
  onUpdate: (data: Partial<Project>) => void;
  onNext: () => void;
  onPrev: () => void;
}

interface ELVoice { voice_id: string; name: string; labels?: Record<string, string>; }
interface HeyGenAvatar { avatar_id: string; avatar_name: string; preview_image_url: string; gender?: string; }
interface HeyGenVoice { voice_id: string; name: string; language: string; gender: string; }

const MUSIC_TRACKS = [
  { id: 'lofi', label: 'Lo-fi Study', emoji: '🎵', desc: 'Rilassante' },
  { id: 'corporate', label: 'Corporate', emoji: '💼', desc: 'Professionale' },
  { id: 'nature', label: 'Nature', emoji: '🌿', desc: 'Calmo' },
  { id: 'cinematic', label: 'Cinematic', emoji: '🎬', desc: 'Epico' },
  { id: 'jazz', label: 'Jazz', emoji: '🎷', desc: 'Creativo' },
  { id: 'none', label: 'Nessuna', emoji: '🔇', desc: 'Solo voce' },
];

function initProduzione(project: Project): ProductionLesson[] {
  const lezioni = project.struttura?.lezioni ?? [];
  const defaults = (i: number, old?: Partial<ProductionLesson>): ProductionLesson => ({
    lessonIndex: i,
    selectedVoiceId: old?.selectedVoiceId ?? '',
    audioUrl: old?.audioUrl ?? '',
    selectedAvatarId: old?.selectedAvatarId ?? '',
    videoUrl: old?.videoUrl ?? '',
    selectedMusicId: old?.selectedMusicId ?? 'lofi',
    musicUrl: old?.musicUrl ?? '',
    musicVolume: old?.musicVolume ?? 30,
    stato: old?.stato ?? 'non_iniziata',
  });
  if (project.produzione && project.produzione.length === lezioni.length) {
    return project.produzione.map((p, i) => defaults(i, p));
  }
  return lezioni.map((_, i) => defaults(i));
}

export default function Step3Produci({ project, onUpdate, onNext, onPrev }: Props) {
  const [produzione, setProduzione] = useState<ProductionLesson[]>(() => initProduzione(project));
  const [activeLesson, setActiveLesson] = useState(0);
  const [activeTool, setActiveTool] = useState<'voice' | 'avatar' | 'music'>('voice');
  const [voices, setVoices] = useState<ELVoice[]>([]);
  const [loadingVoices, setLoadingVoices] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const [playing, setPlaying] = useState(false);
  const [generatingMusic, setGeneratingMusic] = useState(false);
  const [musicError, setMusicError] = useState('');
  const [playingMusic, setPlayingMusic] = useState(false);
  const musicAudioRef = useRef<HTMLAudioElement | null>(null);
  // HeyGen state
  const [avatars, setAvatars] = useState<HeyGenAvatar[]>([]);
  const [loadingAvatars, setLoadingAvatars] = useState(false);
  const [heygenVoices, setHeygenVoices] = useState<HeyGenVoice[]>([]);
  const [selectedHeygenVoiceId, setSelectedHeygenVoiceId] = useState('');
  const [generatingVideo, setGeneratingVideo] = useState(false);
  const [videoStatus, setVideoStatus] = useState<'idle' | 'processing' | 'done' | 'error'>('idle');
  const [avatarError, setAvatarError] = useState('');
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);

  const elKey = localStorage.getItem('learnai-elevenlabs-key') ?? import.meta.env.VITE_ELEVENLABS_API_KEY ?? '';
  const heygenKey = localStorage.getItem('learnai-heygen-key') ?? import.meta.env.VITE_HEYGEN_API_KEY ?? '';
  const settingsPath = user?.role === 'ADMIN' ? '/admin/settings' : user?.role === 'TEACHER' ? '/teacher/settings' : '/student/settings';

  useEffect(() => {
    return () => { if (pollingRef.current) clearInterval(pollingRef.current); };
  }, []);
  const lezioni = project.struttura?.lezioni ?? [];
  const prod = produzione[activeLesson];
  const storyboardScript = project.storyboard?.[activeLesson]?.script ?? lezioni[activeLesson]?.script_intro ?? '';

  function updateProd(i: number, patch: Partial<ProductionLesson>) {
    const updated = produzione.map((p, idx) => idx === i ? { ...p, ...patch } : p);
    setProduzione(updated);
    onUpdate({ produzione: updated });
  }

  async function loadVoices() {
    if (!elKey) return;
    setLoadingVoices(true); setVoiceError('');
    try {
      const res = await fetch('https://api.elevenlabs.io/v1/voices', { headers: { 'xi-api-key': elKey } });
      const data = await res.json();
      setVoices(data.voices ?? []);
    } catch { setVoiceError('Impossibile caricare le voci.'); }
    finally { setLoadingVoices(false); }
  }

  async function generateAudio() {
    if (!prod.selectedVoiceId) { setVoiceError('Seleziona una voce.'); return; }
    if (!storyboardScript.trim()) { setVoiceError('Lo storyboard è vuoto. Vai allo Storyboard e scrivi il testo.'); return; }
    setGenerating(true); setVoiceError('');
    try {
      const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${prod.selectedVoiceId}`, {
        method: 'POST',
        headers: { 'xi-api-key': elKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: storyboardScript, model_id: 'eleven_multilingual_v2', voice_settings: { stability: 0.5, similarity_boost: 0.75 } }),
      });
      if (!res.ok) throw new Error(`Errore ElevenLabs: ${res.status}`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      updateProd(activeLesson, { audioUrl: url, stato: prod.videoUrl ? 'completata' : 'in_produzione' });
      if (audioRef.current) { audioRef.current.src = url; }
    } catch (e: unknown) { setVoiceError(e instanceof Error ? e.message : 'Errore generazione audio.'); }
    finally { setGenerating(false); }
  }

  function togglePlay() {
    if (!audioRef.current) return;
    if (playing) { audioRef.current.pause(); setPlaying(false); }
    else { audioRef.current.play(); setPlaying(true); }
  }

  function toggleMusic() {
    if (!musicAudioRef.current) return;
    if (playingMusic) { musicAudioRef.current.pause(); setPlayingMusic(false); }
    else { musicAudioRef.current.loop = true; musicAudioRef.current.play(); setPlayingMusic(true); }
  }

  // ── ElevenLabs Music Generation ──────────────────────────────────────────

  const MUSIC_PROMPTS: Record<string, string> = {
    lofi: 'soft lofi hip hop instrumental background music for studying, calm chill beat, no vocals',
    corporate: 'upbeat corporate background music, professional motivating instrumental, modern business',
    nature: 'peaceful nature ambient sounds, birds chirping, gentle stream, soft forest breeze',
    cinematic: 'epic cinematic instrumental background music, inspiring orchestral, powerful crescendo',
    jazz: 'smooth jazz instrumental background music, creative relaxed piano and saxophone, cafe atmosphere',
  };

  async function generateMusic() {
    const mood = prod.selectedMusicId;
    if (!mood || mood === 'none') return;
    const prompt = MUSIC_PROMPTS[mood];
    if (!prompt) return;
    if (!elKey) { setMusicError('ElevenLabs API Key mancante.'); return; }

    setGeneratingMusic(true); setMusicError('');
    try {
      const res = await fetch('https://api.elevenlabs.io/v1/sound-generation', {
        method: 'POST',
        headers: { 'xi-api-key': elKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: prompt, duration_seconds: 22, prompt_influence: 0.4 }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.detail?.message ?? err?.detail ?? `ElevenLabs ${res.status}`);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      updateProd(activeLesson, { musicUrl: url });
      if (musicAudioRef.current) { musicAudioRef.current.src = url; }
    } catch (e) { setMusicError(e instanceof Error ? e.message : 'Errore generazione musica.'); }
    finally { setGeneratingMusic(false); }
  }

  // ── HeyGen ───────────────────────────────────────────────────────────────

  const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';
  const token = useAuthStore((s) => s.token) ?? '';
  function apiHeaders() { return { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }; }

  async function loadAvatars() {
    setLoadingAvatars(true); setAvatarError('');
    try {
      const [aRes, vRes] = await Promise.all([
        fetch(`${API_BASE}/api/heygen/avatars`, { headers: apiHeaders() }),
        fetch(`${API_BASE}/api/heygen/voices`, { headers: apiHeaders() }),
      ]);

      if (!aRes.ok) {
        const errBody = await aRes.json().catch(() => ({}));
        const msg = errBody?.message ?? errBody?.error ?? JSON.stringify(errBody);
        throw new Error(`HeyGen ${aRes.status}: ${msg}`);
      }

      const aData = await aRes.json();
      setAvatars(aData.data?.avatars ?? []);

      if (vRes.ok) {
        const vData = await vRes.json();
        const allVoices = vData.data?.voices ?? [];
        const itVoices = allVoices.filter((v: HeyGenVoice) =>
          v.language?.toLowerCase().includes('italian') || v.language?.toLowerCase().includes('italiano')
        );
        setHeygenVoices(itVoices.length > 0 ? itVoices : allVoices.slice(0, 20));
      }
    } catch (e) { setAvatarError(e instanceof Error ? e.message : 'Errore caricamento avatar.'); }
    finally { setLoadingAvatars(false); }
  }

  async function generateVideo() {
    if (!prod.selectedAvatarId) { setAvatarError('Seleziona un avatar prima di generare.'); return; }
    const text = storyboardScript.trim().slice(0, 2500);
    if (!text) { setAvatarError('Lo storyboard è vuoto. Scrivi il copione nello Step Storyboard.'); return; }

    setGeneratingVideo(true); setVideoStatus('processing'); setAvatarError('');
    if (pollingRef.current) clearInterval(pollingRef.current);

    try {
      const voicePayload = selectedHeygenVoiceId
        ? { type: 'text', input_text: text, voice_id: selectedHeygenVoiceId }
        : { type: 'text', input_text: text, voice_id: 'en-US-JennyNeural' };

      const res = await fetch(`${API_BASE}/api/heygen/video/generate`, {
        method: 'POST',
        headers: apiHeaders(),
        body: JSON.stringify({
          video_inputs: [{ character: { type: 'avatar', avatar_id: prod.selectedAvatarId, avatar_style: 'normal' }, voice: voicePayload }],
          dimension: { width: 1280, height: 720 },
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message ?? `HeyGen errore ${res.status}`);
      }

      const data = await res.json();
      const videoId = data.data?.video_id;
      if (!videoId) throw new Error('Nessun video_id nella risposta HeyGen.');

      pollingRef.current = setInterval(async () => {
        try {
          const sRes = await fetch(`${API_BASE}/api/heygen/video/status/${videoId}`, { headers: apiHeaders() });
          const sData = await sRes.json();
          const status = sData.data?.status;
          if (status === 'completed') {
            clearInterval(pollingRef.current!); pollingRef.current = null;
            updateProd(activeLesson, { videoUrl: sData.data.video_url, stato: 'completata' });
            setVideoStatus('done'); setGeneratingVideo(false);
          } else if (status === 'failed') {
            clearInterval(pollingRef.current!); pollingRef.current = null;
            setAvatarError('Generazione video fallita su HeyGen.'); setVideoStatus('error'); setGeneratingVideo(false);
          }
        } catch { /* ignore transient polling errors */ }
      }, 10000);

    } catch (e) {
      setAvatarError(e instanceof Error ? e.message : 'Errore generazione video.');
      setVideoStatus('error'); setGeneratingVideo(false);
    }
  }

  const completedCount = produzione.filter((p) => p.audioUrl || p.videoUrl).length;
  const progress = lezioni.length > 0 ? Math.round((completedCount / lezioni.length) * 100) : 0;

  // Guard: no struttura generated yet
  if (!prod || lezioni.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <div className="w-16 h-16 border-2 border-[#0D0D0D] flex items-center justify-center mb-5" style={{ background: '#F5C431', boxShadow: '4px 4px 0 #0D0D0D' }}>
          <span className="text-3xl">🎬</span>
        </div>
        <h3 className="text-lg font-black text-[#0D0D0D] mb-2">Struttura non ancora generata</h3>
        <p className="text-sm text-[#666] max-w-xs mb-6">
          Prima genera la struttura del corso nel <strong>Step 1 — Idea</strong>, poi potrai produrre voce, avatar e musica.
        </p>
        <button onClick={onPrev} className="flex items-center gap-2 px-5 py-2.5 border-2 border-[#0D0D0D] font-black text-sm text-white transition-all hover:opacity-90" style={{ background: '#0BBFA3', boxShadow: '3px 3px 0 #0D0D0D' }}>
          <ChevronLeft className="w-4 h-4" /> Torna al Step 1
        </button>
      </div>
    );
  }

  return (
    <div className="-mx-6 -mt-6 flex flex-col h-[calc(100vh-180px)] overflow-hidden">

      {/* ── Top bar: lesson tabs + progress ───────────────────────────── */}
      <div className="bg-white border-b border-[#E8E8E8] px-6 py-3 flex items-center gap-4 shrink-0">
        <div className="flex items-center gap-1.5 overflow-x-auto flex-1 scrollbar-none">
          {lezioni.map((_l, i) => {
            const p = produzione[i];
            const done = p.audioUrl || p.videoUrl;
            return (
              <button
                key={i}
                onClick={() => { setActiveLesson(i); setPlaying(false); }}
                className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                  activeLesson === i ? 'bg-[#0F1E3C] border-[#0F1E3C] text-white' : 'bg-white border-[#E5E7EB] text-[#555] hover:border-[#2D6BE4]'
                }`}
              >
                {done ? <CheckCircle2 className="w-3 h-3 text-green-400" /> : <Circle className="w-3 h-3 opacity-40" />}
                L{i + 1}
              </button>
            );
          })}
        </div>
        <div className="shrink-0 flex items-center gap-2">
          <div className="w-32 h-1.5 bg-[#F0F0F0] rounded-full overflow-hidden">
            <motion.div className="h-full bg-gradient-to-r from-[#2D6BE4] to-green-500 rounded-full" animate={{ width: `${progress}%` }} />
          </div>
          <span className="text-xs text-[#999] font-semibold">{completedCount}/{lezioni.length}</span>
        </div>
      </div>

      {/* ── Main two-column area ───────────────────────────────────────── */}
      <div className="flex-1 flex overflow-hidden">

        {/* LEFT: Storyboard panel */}
        <div className="w-[42%] shrink-0 flex flex-col border-r border-[#E8E8E8] overflow-hidden bg-[#FAFAFA]">
          <div className="px-5 py-3 bg-white border-b border-[#E8E8E8] flex items-center gap-2">
            <FileText className="w-3.5 h-3.5 text-[#2D6BE4]" />
            <span className="text-xs font-bold text-[#0F1E3C] uppercase tracking-wide">Storyboard</span>
            <span className="ml-auto text-[10px] text-[#999]">Lezione {activeLesson + 1}</span>
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-4">
            {storyboardScript ? (
              <p className="text-sm text-[#333] leading-relaxed whitespace-pre-wrap">{storyboardScript}</p>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center py-12">
                <FileText className="w-8 h-8 text-[#DDD] mb-3" />
                <p className="text-sm text-[#999] font-medium">Storyboard non ancora scritto</p>
                <p className="text-xs text-[#CCC] mt-1">Vai allo Step Storyboard per aggiungere il testo</p>
              </div>
            )}
          </div>
          {/* Attachments */}
          {(project.storyboard?.[activeLesson]?.attachments?.length ?? 0) > 0 && (
            <div className="px-5 py-3 border-t border-[#E8E8E8] bg-white">
              <p className="text-[10px] font-bold text-[#999] uppercase tracking-wide mb-2">Allegati</p>
              <div className="flex flex-wrap gap-2">
                {project.storyboard![activeLesson].attachments!.map((att) => (
                  att.type.startsWith('image/') ? (
                    <img key={att.id} src={att.dataUrl} alt={att.name} className="w-12 h-12 rounded-lg object-cover border border-[#E8E8E8]" title={att.name} />
                  ) : (
                    <div key={att.id} className="flex items-center gap-1.5 px-2 py-1 bg-[#F0F4FF] rounded-lg border border-[#D6E4FF]">
                      <FileText className="w-3 h-3 text-[#2D6BE4]" />
                      <span className="text-[10px] text-[#2D6BE4] font-medium max-w-[80px] truncate">{att.name}</span>
                    </div>
                  )
                ))}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT: Tools panel */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Tool tabs */}
          <div className="bg-white border-b border-[#E8E8E8] px-5 flex items-center gap-0">
            {([
              { id: 'voice', label: 'Voce AI', icon: '🎙️', done: !!prod.audioUrl },
              { id: 'avatar', label: 'Avatar Video', icon: '🎬', done: !!prod.videoUrl },
              { id: 'music', label: 'Musica', icon: '🎵', done: prod.selectedMusicId !== 'none' },
            ] as const).map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTool(t.id)}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition-all ${
                  activeTool === t.id ? 'border-[#2D6BE4] text-[#2D6BE4]' : 'border-transparent text-[#999] hover:text-[#555]'
                }`}
              >
                <span>{t.icon}</span>
                {t.label}
                {t.done && <CheckCircle2 className="w-3.5 h-3.5 text-green-500" />}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4">

            {/* ── VOICE tab ── */}
            <AnimatePresence mode="wait">
              {activeTool === 'voice' && (
                <motion.div key="voice" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }} className="space-y-4">
                  {!elKey ? (
                    <div className="flex items-center gap-3 px-4 py-3.5 bg-amber-50 border border-amber-200 rounded-2xl">
                      <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                      <p className="text-sm text-amber-800 flex-1"><strong>ElevenLabs API Key mancante.</strong> Configurala nelle Impostazioni.</p>
                      <button onClick={() => navigate(settingsPath)} className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-600 text-white text-xs font-semibold rounded-lg transition-all shrink-0">
                        <Settings className="w-3.5 h-3.5" /> Impostazioni
                      </button>
                    </div>
                  ) : (
                    <>
                      {/* Load voices */}
                      {voices.length === 0 ? (
                        <button onClick={loadVoices} disabled={loadingVoices} className="flex items-center gap-2 px-4 py-2.5 bg-[#EEF3FF] hover:bg-[#2D6BE4] text-[#2D6BE4] hover:text-white text-sm font-semibold rounded-xl transition-all disabled:opacity-50">
                          {loadingVoices ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mic className="w-4 h-4" />}
                          {loadingVoices ? 'Caricamento...' : 'Carica voci disponibili'}
                        </button>
                      ) : (
                        <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                          {voices.slice(0, 20).map((v) => (
                            <button
                              key={v.voice_id}
                              onClick={() => updateProd(activeLesson, { selectedVoiceId: v.voice_id })}
                              className={`px-3 py-2 rounded-xl border text-left text-xs transition-all ${prod.selectedVoiceId === v.voice_id ? 'bg-[#2D6BE4] border-[#2D6BE4] text-white' : 'bg-white border-[#E5E7EB] text-[#444] hover:border-[#2D6BE4]'}`}
                            >
                              <p className="font-semibold truncate">{v.name}</p>
                              {v.labels?.language && <p className={`text-[10px] ${prod.selectedVoiceId === v.voice_id ? 'text-white/60' : 'text-[#999]'}`}>{v.labels.language}</p>}
                            </button>
                          ))}
                        </div>
                      )}

                      {voiceError && (
                        <div className="flex items-center gap-2 px-3 py-2.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />{voiceError}
                        </div>
                      )}

                      <button
                        onClick={generateAudio}
                        disabled={generating || !prod.selectedVoiceId}
                        className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-[#2D6BE4] to-[#1B3A6B] text-white text-sm font-semibold rounded-xl transition-all shadow-md disabled:opacity-50"
                      >
                        {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mic className="w-4 h-4" />}
                        {generating ? 'Generando audio...' : 'Genera Audio dalla Voce'}
                      </button>
                    </>
                  )}

                  {/* Audio player */}
                  {prod.audioUrl && (
                    <div className="bg-gradient-to-br from-[#0F1E3C] to-[#1B3A6B] rounded-2xl p-4 flex items-center gap-4">
                      <button onClick={togglePlay} className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center shrink-0 transition-all">
                        {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                      </button>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-white mb-1.5">Audio generato — Lezione {activeLesson + 1}</p>
                        <div className="flex gap-0.5 items-end h-5">
                          {Array.from({ length: 32 }).map((_, i) => (
                            <motion.div
                              key={i}
                              className="w-0.5 bg-[#93BBFF] rounded-full"
                              animate={playing ? { height: [4, Math.random() * 18 + 3, 4] } : { height: 4 }}
                              transition={{ duration: 0.5 + Math.random() * 0.5, repeat: Infinity, delay: i * 0.04 }}
                            />
                          ))}
                        </div>
                      </div>
                      <a href={prod.audioUrl} download={`lezione-${activeLesson + 1}.mp3`} className="text-white/60 hover:text-white transition-colors">
                        <Download className="w-4 h-4" />
                      </a>
                      <audio ref={audioRef} src={prod.audioUrl} onEnded={() => setPlaying(false)} />
                    </div>
                  )}
                </motion.div>
              )}

              {/* ── AVATAR tab ── */}
              {activeTool === 'avatar' && (
                <motion.div key="avatar" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }} className="space-y-4">
                  {!heygenKey ? (
                    <div className="flex items-start gap-3 px-4 py-4 bg-amber-50 border border-amber-200 rounded-2xl">
                      <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <p className="text-sm font-bold text-amber-800">HeyGen API Key mancante</p>
                        <p className="text-xs text-amber-700 mt-0.5">Configura la key nelle Impostazioni per generare video con avatar AI.</p>
                      </div>
                      <button onClick={() => navigate(settingsPath)} className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-600 text-white text-xs font-semibold rounded-lg shrink-0">
                        <Settings className="w-3.5 h-3.5" /> Impostazioni
                      </button>
                    </div>
                  ) : (
                    <>
                      {/* Step 1: Load & select avatar */}
                      <div className="bg-white rounded-2xl border border-[#E8E8E8] p-4">
                        <div className="flex items-center justify-between mb-3">
                          <p className="text-xs font-bold text-[#0F1E3C] uppercase tracking-wide">1. Scegli Avatar</p>
                          <button
                            onClick={loadAvatars}
                            disabled={loadingAvatars}
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#EEF3FF] hover:bg-[#2D6BE4] text-[#2D6BE4] hover:text-white text-xs font-semibold rounded-lg transition-all disabled:opacity-50"
                          >
                            {loadingAvatars ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                            {loadingAvatars ? 'Caricamento...' : avatars.length > 0 ? 'Ricarica' : 'Carica Avatar'}
                          </button>
                        </div>
                        {avatars.length > 0 ? (
                          <div className="grid grid-cols-3 gap-2 max-h-52 overflow-y-auto pr-1">
                            {avatars.slice(0, 18).map((av) => (
                              <button
                                key={av.avatar_id}
                                onClick={() => updateProd(activeLesson, { selectedAvatarId: av.avatar_id })}
                                className={`relative rounded-xl overflow-hidden border-2 transition-all ${prod.selectedAvatarId === av.avatar_id ? 'border-[#2D6BE4] shadow-md' : 'border-transparent hover:border-[#D0DEFF]'}`}
                              >
                                <img src={av.preview_image_url} alt={av.avatar_name} className="w-full aspect-square object-cover" />
                                {prod.selectedAvatarId === av.avatar_id && (
                                  <div className="absolute inset-0 bg-[#2D6BE4]/20 flex items-center justify-center">
                                    <CheckCircle2 className="w-5 h-5 text-white drop-shadow" />
                                  </div>
                                )}
                                <p className="absolute bottom-0 left-0 right-0 text-[9px] font-semibold text-white bg-black/50 px-1 py-0.5 truncate">{av.avatar_name}</p>
                              </button>
                            ))}
                          </div>
                        ) : (
                          <div className="flex flex-col items-center py-6 text-center">
                            <Video className="w-8 h-8 text-[#DDD] mb-2" />
                            <p className="text-xs text-[#BBB]">Clicca "Carica Avatar" per vedere gli avatar disponibili</p>
                          </div>
                        )}
                      </div>

                      {/* Step 2: Select voice */}
                      {heygenVoices.length > 0 && (
                        <div className="bg-white rounded-2xl border border-[#E8E8E8] p-4">
                          <p className="text-xs font-bold text-[#0F1E3C] uppercase tracking-wide mb-2">2. Voce del Video</p>
                          <select
                            value={selectedHeygenVoiceId}
                            onChange={(e) => setSelectedHeygenVoiceId(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] text-sm text-[#333] focus:outline-none focus:border-[#2D6BE4] transition-all"
                          >
                            <option value="">— Voce predefinita —</option>
                            {heygenVoices.map((v) => (
                              <option key={v.voice_id} value={v.voice_id}>{v.name} ({v.language} · {v.gender})</option>
                            ))}
                          </select>
                        </div>
                      )}

                      {/* Error */}
                      {avatarError && (
                        <div className="flex items-start gap-2 px-3 py-2.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />{avatarError}
                        </div>
                      )}

                      {/* Step 3: Generate */}
                      <button
                        onClick={generateVideo}
                        disabled={generatingVideo || !prod.selectedAvatarId}
                        className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-[#E8532B] to-[#C23A15] text-white text-sm font-semibold rounded-xl transition-all shadow-md disabled:opacity-50 w-full justify-center"
                      >
                        {generatingVideo ? <Loader2 className="w-4 h-4 animate-spin" /> : <Video className="w-4 h-4" />}
                        {generatingVideo ? 'Generazione in corso (polling ogni 10s)...' : 'Genera Video con Avatar'}
                      </button>

                      {videoStatus === 'processing' && (
                        <div className="flex items-center gap-3 px-4 py-3 bg-[#FFF8F0] border border-amber-200 rounded-xl">
                          <Loader2 className="w-4 h-4 text-amber-500 animate-spin shrink-0" />
                          <div>
                            <p className="text-xs font-semibold text-amber-800">Video in elaborazione su HeyGen...</p>
                            <p className="text-[10px] text-amber-600 mt-0.5">Il video sarà pronto in 1-5 minuti. Questa pagina si aggiornerà automaticamente.</p>
                          </div>
                        </div>
                      )}

                      {/* Video player */}
                      {prod.videoUrl && videoStatus === 'done' && (
                        <div className="bg-black rounded-2xl overflow-hidden border border-[#333]">
                          <video src={prod.videoUrl} controls className="w-full" style={{ maxHeight: '260px' }} />
                          <div className="flex items-center justify-between px-4 py-2">
                            <p className="text-xs text-white/60">Lezione {activeLesson + 1} — Video pronto</p>
                            <a href={prod.videoUrl} download className="text-xs text-[#93BBFF] hover:text-white flex items-center gap-1 transition-colors">
                              <Download className="w-3.5 h-3.5" /> Scarica
                            </a>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </motion.div>
              )}

              {/* ── MUSIC tab ── */}
              {activeTool === 'music' && (
                <motion.div key="music" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }} className="space-y-4">

                  {/* Mood selector */}
                  <div className="bg-white rounded-2xl border border-[#E8E8E8] p-4">
                    <p className="text-xs font-bold text-[#0F1E3C] uppercase tracking-wide mb-3">1. Scegli stile musicale</p>
                    <div className="grid grid-cols-2 gap-2">
                      {MUSIC_TRACKS.map((t) => (
                        <button
                          key={t.id}
                          onClick={() => { updateProd(activeLesson, { selectedMusicId: t.id, musicUrl: '' }); setMusicError(''); setPlayingMusic(false); }}
                          className={`flex items-center gap-3 px-3 py-2.5 rounded-xl border text-left transition-all ${
                            prod.selectedMusicId === t.id ? 'bg-[#0F1E3C] border-[#0F1E3C] text-white' : 'bg-white border-[#E5E7EB] text-[#444] hover:border-[#0F1E3C]'
                          }`}
                        >
                          <span className="text-xl">{t.emoji}</span>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold">{t.label}</p>
                            <p className={`text-[10px] ${prod.selectedMusicId === t.id ? 'text-white/50' : 'text-[#999]'}`}>{t.desc}</p>
                          </div>
                          {prod.selectedMusicId === t.id && <CheckCircle2 className="w-3.5 h-3.5 text-green-400 shrink-0" />}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Generate button */}
                  {prod.selectedMusicId !== 'none' && (
                    <>
                      {musicError && (
                        <div className="flex items-start gap-2 px-3 py-2.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />{musicError}
                        </div>
                      )}
                      {!elKey ? (
                        <div className="flex items-center gap-3 px-4 py-3 bg-amber-50 border border-amber-200 rounded-xl">
                          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                          <p className="text-xs text-amber-800 flex-1"><strong>ElevenLabs API Key mancante.</strong></p>
                          <button onClick={() => navigate(settingsPath)} className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-600 text-white text-xs font-semibold rounded-lg shrink-0">
                            <Settings className="w-3.5 h-3.5" /> Impostazioni
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={generateMusic}
                          disabled={generatingMusic}
                          className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-[#0F1E3C] to-[#1B3A6B] text-white text-sm font-semibold rounded-xl transition-all shadow-md disabled:opacity-50 w-full justify-center"
                        >
                          {generatingMusic ? <Loader2 className="w-4 h-4 animate-spin" /> : <Music className="w-4 h-4" />}
                          {generatingMusic ? 'Generando musica AI...' : prod.musicUrl ? 'Rigenera Musica' : 'Genera Musica con AI'}
                        </button>
                      )}

                      {/* Music player */}
                      {prod.musicUrl && (
                        <div className="bg-gradient-to-br from-[#0F1E3C] to-[#1B3A6B] rounded-2xl p-4">
                          <div className="flex items-center gap-4 mb-3">
                            <button onClick={toggleMusic} className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center shrink-0 transition-all">
                              {playingMusic ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                            </button>
                            <div className="flex-1">
                              <p className="text-xs font-semibold text-white mb-1">
                                {MUSIC_TRACKS.find(t => t.id === prod.selectedMusicId)?.emoji} Musica generata — {MUSIC_TRACKS.find(t => t.id === prod.selectedMusicId)?.label}
                              </p>
                              <div className="flex gap-0.5 items-end h-4">
                                {Array.from({ length: 28 }).map((_, i) => (
                                  <motion.div
                                    key={i}
                                    className="w-0.5 bg-[#93BBFF] rounded-full"
                                    animate={playingMusic ? { height: [3, Math.random() * 14 + 2, 3] } : { height: 3 }}
                                    transition={{ duration: 0.6 + Math.random() * 0.4, repeat: Infinity, delay: i * 0.05 }}
                                  />
                                ))}
                              </div>
                            </div>
                            <a href={prod.musicUrl} download={`musica-${prod.selectedMusicId}-lezione${activeLesson + 1}.mp3`} className="text-white/60 hover:text-white transition-colors">
                              <Download className="w-4 h-4" />
                            </a>
                          </div>
                          {/* Volume */}
                          <div className="flex items-center gap-2">
                            <Volume2 className="w-3.5 h-3.5 text-white/40 shrink-0" />
                            <input
                              type="range" min={0} max={100} value={prod.musicVolume}
                              onChange={(e) => {
                                updateProd(activeLesson, { musicVolume: Number(e.target.value) });
                                if (musicAudioRef.current) musicAudioRef.current.volume = Number(e.target.value) / 100;
                              }}
                              className="flex-1 accent-[#93BBFF]"
                            />
                            <span className="text-[10px] font-bold text-white/40 w-7 text-right">{prod.musicVolume}%</span>
                          </div>
                          <audio ref={musicAudioRef} src={prod.musicUrl} onEnded={() => setPlayingMusic(false)} />
                        </div>
                      )}
                    </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Footer nav */}
          <div className="px-5 py-3 bg-white border-t border-[#E8E8E8] flex items-center justify-between">
            <button onClick={onPrev} className="flex items-center gap-2 px-5 py-2.5 bg-white border border-[#E8E8E8] hover:border-[#2D6BE4] text-[#444] hover:text-[#2D6BE4] text-sm font-semibold rounded-xl transition-all">
              <ChevronLeft className="w-4 h-4" /> Storyboard
            </button>
            <button onClick={onNext} className="flex items-center gap-2 px-6 py-2.5 bg-[#2D6BE4] hover:bg-[#3A78F0] text-white text-sm font-semibold rounded-xl transition-all shadow-md shadow-blue-900/20">
              Quiz Finale <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
