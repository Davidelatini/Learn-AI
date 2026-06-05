import { useState, useEffect, useRef, useCallback } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Check, ChevronRight, ChevronLeft, Volume2, Play, Download, RotateCcw, Save, X } from 'lucide-react';
import vrGif from '@/assets/memphis-modern-vr-technolgy-with-headset.gif';

// ─── Env ─────────────────────────────────────────────────────────────────────

const HEYGEN_API_KEY = import.meta.env.VITE_HEYGEN_API_KEY as string;

const heygenHeaders = {
  'X-Api-Key': HEYGEN_API_KEY,
  'Content-Type': 'application/json',
};

// ─── Types ───────────────────────────────────────────────────────────────────

interface HeyGenAvatar {
  avatar_id: string;
  avatar_name: string;
  preview_image_url: string;
  preview_video_url?: string;
  gender?: string;
  style?: string;
}

interface HeyGenVoice {
  voice_id: string;
  name: string;
  language: string;
  gender?: string;
  preview_audio?: string;
}

interface SavedVideo {
  id: string;
  videoUrl: string;
  thumbnailUrl?: string;
  avatarName: string;
  scriptPreview: string;
  createdAt: string;
  dimension: string;
}

type Step = 1 | 2 | 3;

const VIDEO_DIMENSIONS = [
  { label: '16:9 Landscape (1280×720)', sublabel: 'Consigliato', width: 1280, height: 720, ratio: '16:9' },
  { label: '9:16 Portrait (720×1280)', sublabel: 'Mobile', width: 720, height: 1280, ratio: '9:16' },
  { label: '1:1 Square (720×720)', sublabel: 'Social', width: 720, height: 720, ratio: '1:1' },
];

const LOADING_MESSAGES = [
  'Inizializzando l\'avatar...',
  'Sincronizzando la voce...',
  'Rendering del video...',
  'Quasi pronto...',
];

// ─── Step Indicator ───────────────────────────────────────────────────────────

function StepIndicator({ current }: { current: Step }) {
  const steps = [
    { n: 1, label: 'Scegli Avatar' },
    { n: 2, label: 'Scrivi Script' },
    { n: 3, label: 'Genera Video' },
  ];
  return (
    <div className="flex items-center gap-0 mb-8">
      {steps.map((s, i) => (
        <div key={s.n} className="flex items-center">
          <div className="flex flex-col items-center">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold border-2 transition-all ${
                current > s.n
                  ? 'bg-[#2D6BE4] border-[#2D6BE4] text-white'
                  : current === s.n
                  ? 'bg-[#2D6BE4] border-[#2D6BE4] text-white'
                  : 'bg-white border-[#D1D5DB] text-[#6B6B6B]'
              }`}
            >
              {current > s.n ? <Check className="w-4 h-4" /> : s.n}
            </div>
            <span
              className={`mt-1.5 text-xs font-medium whitespace-nowrap ${
                current === s.n ? 'text-[#2D6BE4]' : current > s.n ? 'text-[#1A1A1A]' : 'text-[#6B6B6B]'
              }`}
            >
              {s.label}
            </span>
          </div>
          {i < steps.length - 1 && (
            <div
              className={`h-0.5 w-16 sm:w-24 mx-2 mb-5 transition-all ${
                current > s.n ? 'bg-[#2D6BE4]' : 'bg-[#D1D5DB]'
              }`}
            />
          )}
        </div>
      ))}
    </div>
  );
}

// ─── Avatar Skeleton ──────────────────────────────────────────────────────────

function AvatarSkeleton() {
  return (
    <>
      {Array.from({ length: 9 }).map((_, i) => (
        <div key={i} className="rounded-xl border border-border bg-white overflow-hidden animate-pulse">
          <div className="aspect-square bg-[#F0F0EE]" />
          <div className="p-3 space-y-2">
            <div className="h-3 bg-[#F0F0EE] rounded w-3/4" />
            <div className="h-3 bg-[#F0F0EE] rounded w-1/2" />
          </div>
        </div>
      ))}
    </>
  );
}

// ─── Video Modal ──────────────────────────────────────────────────────────────

function VideoModal({ url, onClose }: { url: string; onClose: () => void }) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div className="relative bg-black rounded-2xl overflow-hidden max-w-3xl w-full" onClick={(e) => e.stopPropagation()}>
        <button
          onClick={onClose}
          className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
        <video src={url} controls autoPlay className="w-full max-h-[80vh]" />
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function AvatarCreator() {
  const [step, setStep] = useState<Step>(1);

  // Step 1
  const [avatars, setAvatars] = useState<HeyGenAvatar[]>([]);
  const [avatarsLoading, setAvatarsLoading] = useState(true);
  const [avatarError, setAvatarError] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState<HeyGenAvatar | null>(null);

  // Step 2
  const [script, setScript] = useState('');
  const [voices, setVoices] = useState<HeyGenVoice[]>([]);
  const [voicesLoading, setVoicesLoading] = useState(false);
  const [selectedVoice, setSelectedVoice] = useState<HeyGenVoice | null>(null);
  const [selectedDimension, setSelectedDimension] = useState(VIDEO_DIMENSIONS[0]);
  const [scriptError, setScriptError] = useState('');

  // Step 3
  const [_generating, setGenerating] = useState(false);
  const [videoId, setVideoId] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [genError, setGenError] = useState('');
  const [loadingMsgIdx, setLoadingMsgIdx] = useState(0);
  const [pollStatus, setPollStatus] = useState<'idle' | 'polling' | 'completed' | 'failed'>('idle');
  const [modalOpen, setModalOpen] = useState(false);

  // History
  const [history, setHistory] = useState<SavedVideo[]>([]);
  const [historyModal, setHistoryModal] = useState<string | null>(null);

  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const msgIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Load history on mount
  useEffect(() => {
    const saved = localStorage.getItem('learnai-avatar-videos');
    if (saved) setHistory(JSON.parse(saved));
  }, []);

  // Fetch avatars
  useEffect(() => {
    async function fetchAvatars() {
      if (!HEYGEN_API_KEY) {
        setAvatarError('VITE_HEYGEN_API_KEY non configurata nel file .env');
        setAvatarsLoading(false);
        return;
      }
      try {
        const res = await fetch('https://api.heygen.com/v2/avatars', {
          headers: { 'X-Api-Key': HEYGEN_API_KEY },
        });
        const json = await res.json();
        const list: HeyGenAvatar[] = json?.data?.avatars ?? json?.avatars ?? [];
        setAvatars(list.slice(0, 18));
      } catch {
        setAvatarError('Servizio temporaneamente non disponibile, riprova tra poco');
      } finally {
        setAvatarsLoading(false);
      }
    }
    fetchAvatars();
  }, []);

  // Fetch voices when entering step 2
  useEffect(() => {
    if (step !== 2 || voices.length > 0) return;
    async function fetchVoices() {
      setVoicesLoading(true);
      try {
        const res = await fetch('https://api.heygen.com/v2/voices', {
          headers: { 'X-Api-Key': HEYGEN_API_KEY },
        });
        const json = await res.json();
        const list: HeyGenVoice[] = json?.data?.voices ?? json?.voices ?? [];
        const italian = list.filter((v) => v.language?.toLowerCase().startsWith('it'));
        const toShow = italian.length > 0 ? italian : list.slice(0, 6);
        setVoices(toShow);
        if (toShow.length > 0) setSelectedVoice(toShow[0]);
      } catch {
        // non bloccante
      } finally {
        setVoicesLoading(false);
      }
    }
    fetchVoices();
  }, [step, voices.length]);

  // Loading messages cycle
  useEffect(() => {
    if (pollStatus === 'polling') {
      setLoadingMsgIdx(0);
      msgIntervalRef.current = setInterval(() => {
        setLoadingMsgIdx((i) => (i + 1) % LOADING_MESSAGES.length);
      }, 3000);
    } else {
      if (msgIntervalRef.current) clearInterval(msgIntervalRef.current);
    }
    return () => { if (msgIntervalRef.current) clearInterval(msgIntervalRef.current); };
  }, [pollStatus]);

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, []);

  const pollVideoStatus = useCallback((vid: string) => {
    pollingRef.current = setInterval(async () => {
      try {
        const res = await fetch(
          `https://api.heygen.com/v1/video_status.get?video_id=${vid}`,
          { headers: { 'X-Api-Key': HEYGEN_API_KEY } }
        );
        const json = await res.json();
        const status = json?.data?.status ?? json?.status;
        if (status === 'completed') {
          const url = json?.data?.video_url ?? json?.video_url ?? '';
          clearInterval(pollingRef.current!);
          setVideoUrl(url);
          setPollStatus('completed');
          setGenerating(false);
        } else if (status === 'failed') {
          clearInterval(pollingRef.current!);
          setPollStatus('failed');
          setGenError('Generazione fallita. Riprova.');
          setGenerating(false);
        }
      } catch {
        // retry silently
      }
    }, 5000);
  }, []);

  async function handleGenerate() {
    if (!selectedAvatar) { setGenError('Nessun avatar selezionato'); return; }
    if (!selectedVoice) { setGenError('Nessuna voce selezionata'); return; }
    if (script.trim().length < 50) { setGenError('Scrivi almeno 50 caratteri'); return; }
    setGenError('');
    setGenerating(true);
    setPollStatus('polling');
    setVideoUrl('');

    try {
      const res = await fetch('https://api.heygen.com/v2/video/generate', {
        method: 'POST',
        headers: heygenHeaders,
        body: JSON.stringify({
          video_inputs: [{
            character: {
              type: 'avatar',
              avatar_id: selectedAvatar.avatar_id,
              avatar_style: 'normal',
            },
            voice: {
              type: 'text',
              input_text: script.trim(),
              voice_id: selectedVoice.voice_id,
            },
          }],
          dimension: {
            width: selectedDimension.width,
            height: selectedDimension.height,
          },
          test: true,
        }),
      });

      const json = await res.json();
      const vid = json?.data?.video_id ?? json?.video_id ?? '';

      if (!vid) {
        const msg = json?.message ?? json?.error ?? '';
        if (msg.toLowerCase().includes('credit')) {
          setGenError('Crediti HeyGen esauriti. Ricarica il tuo account su heygen.com');
        } else {
          setGenError(msg || 'Errore durante la generazione del video');
        }
        setGenerating(false);
        setPollStatus('failed');
        return;
      }

      setVideoId(vid);
      pollVideoStatus(vid);
    } catch {
      setGenError('Servizio temporaneamente non disponibile, riprova tra poco');
      setGenerating(false);
      setPollStatus('failed');
    }
  }

  function saveToHistory() {
    const entry: SavedVideo = {
      id: videoId,
      videoUrl,
      avatarName: selectedAvatar?.avatar_name ?? '',
      scriptPreview: script.trim().slice(0, 50),
      createdAt: new Date().toISOString(),
      dimension: selectedDimension.ratio,
    };
    const updated = [entry, ...history];
    setHistory(updated);
    localStorage.setItem('learnai-avatar-videos', JSON.stringify(updated));
  }

  function handleReset() {
    setStep(1);
    setSelectedAvatar(null);
    setScript('');
    setSelectedVoice(voices[0] ?? null);
    setSelectedDimension(VIDEO_DIMENSIONS[0]);
    setVideoId('');
    setVideoUrl('');
    setGenError('');
    setGenerating(false);
    setPollStatus('idle');
    if (pollingRef.current) clearInterval(pollingRef.current);
  }

  function goToStep2() {
    if (!selectedAvatar) return;
    setStep(2);
  }

  function goToStep3() {
    if (script.trim().length < 50) {
      setScriptError('Scrivi almeno 50 caratteri');
      return;
    }
    if (script.trim().length > 1500) {
      setScriptError('Massimo 1500 caratteri');
      return;
    }
    setScriptError('');
    setStep(3);
    handleGenerate();
  }

  // ── STEP 1 ────────────────────────────────────────────────────────────────

  if (step === 1) {
    return (
      <div className="max-w-4xl mx-auto">
        <StepIndicator current={1} />

        {/* Hero with Lottie */}
        <div className="mb-8 flex items-center gap-6 bg-white rounded-xl border border-[#EBEBEB] p-6 shadow-[0_1px_3px_rgba(0,0,0,0.05)]">
          <div className="flex-1">
            <h1 className="text-2xl font-semibold text-[#1A1A1A] tracking-tight">Scegli l'Avatar per la tua lezione</h1>
            <p className="text-[#6B6B6B] mt-1.5 text-sm leading-relaxed">
              Seleziona il presentatore AI del tuo corso. L'avatar darà vita ai tuoi contenuti con voce e movimenti naturali.
            </p>
          </div>
          <div className="w-32 h-32 shrink-0 overflow-hidden rounded-xl border border-[#EBEBEB]">
            <img src={vrGif} alt="" className="w-full h-full object-cover" />
          </div>
        </div>

        {avatarError ? (
          <Card className="p-8 text-center">
            <p className="text-red-500 text-sm">{avatarError}</p>
            <p className="text-[#6B6B6B] text-xs mt-2">
              Aggiungi <code className="bg-[#F7F7F5] px-1 rounded">VITE_HEYGEN_API_KEY</code> al file{' '}
              <code className="bg-[#F7F7F5] px-1 rounded">frontend/.env</code>
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {avatarsLoading ? (
              <AvatarSkeleton />
            ) : avatars.length === 0 ? (
              <div className="col-span-3 text-center py-12 text-[#6B6B6B] text-sm">
                Nessun avatar disponibile
              </div>
            ) : (
              avatars.map((avatar) => {
                const isSelected = selectedAvatar?.avatar_id === avatar.avatar_id;
                return (
                  <button
                    key={avatar.avatar_id}
                    onClick={() => setSelectedAvatar(avatar)}
                    className={`rounded-xl border-2 bg-white overflow-hidden text-left transition-all hover:shadow-md ${
                      isSelected ? 'border-[#2D6BE4] shadow-md' : 'border-border hover:border-[#2D6BE4]/40'
                    }`}
                  >
                    <div className="aspect-square relative overflow-hidden bg-[#F7F7F5]">
                      {avatar.preview_image_url ? (
                        <img
                          src={avatar.preview_image_url}
                          alt={avatar.avatar_name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-4xl">👤</div>
                      )}
                      {isSelected && (
                        <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[#2D6BE4] flex items-center justify-center">
                          <Check className="w-3.5 h-3.5 text-white" />
                        </div>
                      )}
                    </div>
                    <div className="p-3">
                      <p className="text-sm font-medium text-[#1A1A1A] truncate">{avatar.avatar_name}</p>
                      <span className="inline-block mt-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#EEF3FC] text-[#2D6BE4]">
                        {avatar.style ?? 'Professionale'}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        )}

        <div className="mt-6 flex justify-end">
          <Button
            disabled={!selectedAvatar}
            onClick={goToStep2}
            className="gap-2"
          >
            Avanti <ChevronRight className="w-4 h-4" />
          </Button>
        </div>

        <HistorySection history={history} onPlay={setHistoryModal} />
        {historyModal && <VideoModal url={historyModal} onClose={() => setHistoryModal(null)} />}
      </div>
    );
  }

  // ── STEP 2 ────────────────────────────────────────────────────────────────

  if (step === 2) {
    const charCount = script.length;
    const charOk = charCount >= 50 && charCount <= 1500;

    return (
      <div className="max-w-4xl mx-auto">
        <StepIndicator current={2} />

        <div className="mb-6">
          <h1 className="text-2xl font-semibold text-[#1A1A1A]">Scrivi il testo della lezione</h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: form */}
          <div className="lg:col-span-2 space-y-6">
            {/* Script textarea */}
            <Card className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-[#1A1A1A]">Testo dello script</p>
                <span className={`text-xs font-medium ${charOk ? 'text-green-600' : charCount > 1500 ? 'text-red-500' : 'text-[#6B6B6B]'}`}>
                  {charCount} / 1500
                </span>
              </div>
              <textarea
                value={script}
                onChange={(e) => { setScript(e.target.value); setScriptError(''); }}
                rows={8}
                placeholder={"Scrivi qui il testo che il tuo avatar leggerà...\nEs: Benvenuti a questa lezione sulla sicurezza sul lavoro. Oggi impareremo..."}
                className="w-full px-3 py-2 rounded-lg border border-border bg-white text-sm text-[#1A1A1A] placeholder:text-[#6B6B6B] focus:outline-none focus:ring-2 focus:ring-[#2D6BE4] resize-none"
              />
              {scriptError && <p className="text-red-500 text-xs">{scriptError}</p>}
              <div className="h-1.5 bg-[#F0F0EE] rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${charCount > 1500 ? 'bg-red-500' : charOk ? 'bg-green-500' : 'bg-[#2D6BE4]'}`}
                  style={{ width: `${Math.min((charCount / 1500) * 100, 100)}%` }}
                />
              </div>
              <p className="text-xs text-[#6B6B6B]">Min 50 caratteri · Max 1500 caratteri</p>
            </Card>

            {/* Voice selector */}
            <Card className="p-5 space-y-3">
              <p className="text-sm font-medium text-[#1A1A1A]">Seleziona la voce</p>
              {voicesLoading ? (
                <div className="space-y-2">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="h-10 bg-[#F7F7F5] rounded-lg animate-pulse" />
                  ))}
                </div>
              ) : voices.length === 0 ? (
                <p className="text-xs text-[#6B6B6B]">Nessuna voce disponibile</p>
              ) : (
                <div className="space-y-2">
                  {voices.map((voice) => (
                    <label
                      key={voice.voice_id}
                      className={`flex items-center gap-3 px-4 py-3 rounded-lg border cursor-pointer transition-all ${
                        selectedVoice?.voice_id === voice.voice_id
                          ? 'border-[#2D6BE4] bg-[#EEF3FC]'
                          : 'border-border bg-white hover:border-[#2D6BE4]/40'
                      }`}
                    >
                      <input
                        type="radio"
                        name="voice"
                        className="accent-[#2D6BE4]"
                        checked={selectedVoice?.voice_id === voice.voice_id}
                        onChange={() => setSelectedVoice(voice)}
                      />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-[#1A1A1A]">{voice.name}</p>
                        <p className="text-xs text-[#6B6B6B]">{voice.language}</p>
                      </div>
                      {voice.gender && (
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          voice.gender.toLowerCase() === 'female' || voice.gender.toLowerCase() === 'f'
                            ? 'bg-pink-100 text-pink-600'
                            : 'bg-blue-100 text-blue-600'
                        }`}>
                          {voice.gender.toLowerCase() === 'female' || voice.gender.toLowerCase() === 'f' ? 'F' : 'M'}
                        </span>
                      )}
                      {voice.preview_audio && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            new Audio(voice.preview_audio).play().catch(() => null);
                          }}
                          className="p-1.5 rounded-md hover:bg-white transition-colors text-[#6B6B6B] hover:text-[#2D6BE4]"
                          title="Anteprima voce"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </label>
                  ))}
                </div>
              )}
            </Card>

            {/* Dimension selector */}
            <Card className="p-5 space-y-3">
              <p className="text-sm font-medium text-[#1A1A1A]">Dimensione video</p>
              <div className="space-y-2">
                {VIDEO_DIMENSIONS.map((dim) => (
                  <label
                    key={dim.ratio}
                    className={`flex items-center gap-3 px-4 py-3 rounded-lg border cursor-pointer transition-all ${
                      selectedDimension.ratio === dim.ratio
                        ? 'border-[#2D6BE4] bg-[#EEF3FC]'
                        : 'border-border bg-white hover:border-[#2D6BE4]/40'
                    }`}
                  >
                    <input
                      type="radio"
                      name="dimension"
                      className="accent-[#2D6BE4]"
                      checked={selectedDimension.ratio === dim.ratio}
                      onChange={() => setSelectedDimension(dim)}
                    />
                    <div className="flex-1">
                      <span className="text-sm font-medium text-[#1A1A1A]">{dim.label}</span>
                    </div>
                    <span className="text-xs text-[#6B6B6B] bg-[#F7F7F5] px-2 py-0.5 rounded-full">
                      {dim.sublabel}
                    </span>
                  </label>
                ))}
              </div>
            </Card>
          </div>

          {/* Right: avatar preview */}
          <div className="lg:col-span-1">
            <div className="sticky top-4">
              <p className="text-xs font-medium text-[#6B6B6B] uppercase tracking-wide mb-2">Avatar selezionato</p>
              {selectedAvatar && (
                <Card className="overflow-hidden">
                  <div className="aspect-square bg-[#F7F7F5]">
                    {selectedAvatar.preview_image_url ? (
                      <img
                        src={selectedAvatar.preview_image_url}
                        alt={selectedAvatar.avatar_name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-5xl">👤</div>
                    )}
                  </div>
                  <div className="p-3">
                    <p className="text-sm font-medium text-[#1A1A1A]">{selectedAvatar.avatar_name}</p>
                  </div>
                </Card>
              )}
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-between">
          <Button variant="outline" onClick={() => setStep(1)} className="gap-2">
            <ChevronLeft className="w-4 h-4" /> Indietro
          </Button>
          <Button onClick={goToStep3} className="gap-2">
            Genera Video <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    );
  }

  // ── STEP 3 ────────────────────────────────────────────────────────────────

  return (
    <div className="max-w-3xl mx-auto">
      <StepIndicator current={3} />

      {/* Generating / polling */}
      {pollStatus === 'polling' && (
        <div className="flex flex-col items-center py-16 text-center">
          {selectedAvatar?.preview_image_url && (
            <div className="w-28 h-28 rounded-2xl overflow-hidden mb-6 ring-4 ring-[#EEF3FC]">
              <img src={selectedAvatar.preview_image_url} alt={selectedAvatar.avatar_name} className="w-full h-full object-cover" />
            </div>
          )}
          <h2 className="text-lg font-semibold text-[#1A1A1A] mb-2">Generazione video in corso</h2>
          <p className="text-[#2D6BE4] font-medium text-sm animate-pulse mb-1">
            {LOADING_MESSAGES[loadingMsgIdx]}
          </p>
          <p className="text-xs text-[#6B6B6B] mb-6">Tempo stimato: ~2-3 minuti</p>

          {/* Progress bar */}
          <div className="w-64 h-1.5 bg-[#F0F0EE] rounded-full overflow-hidden">
            <div className="h-full bg-[#2D6BE4] rounded-full animate-[progress_4s_ease-in-out_infinite]" style={{ width: '60%' }} />
          </div>

          <div className="mt-6 flex gap-1">
            {LOADING_MESSAGES.map((_, i) => (
              <div
                key={i}
                className={`h-1.5 rounded-full transition-all duration-500 ${
                  i === loadingMsgIdx ? 'w-6 bg-[#2D6BE4]' : 'w-1.5 bg-[#D1D5DB]'
                }`}
              />
            ))}
          </div>
        </div>
      )}

      {/* Failed */}
      {pollStatus === 'failed' && (
        <Card className="p-8 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-red-50 flex items-center justify-center mx-auto">
            <span className="text-2xl">⚠️</span>
          </div>
          <p className="text-sm text-red-500 font-medium">{genError || 'Generazione fallita'}</p>
          <Button onClick={handleReset} variant="outline" className="gap-2">
            <RotateCcw className="w-4 h-4" /> Riprova dall'inizio
          </Button>
        </Card>
      )}

      {/* Completed */}
      {pollStatus === 'completed' && videoUrl && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-semibold text-[#1A1A1A]">Video pronto! 🎬</h1>
              <p className="text-[#6B6B6B] mt-1 text-sm">Il tuo video con avatar è stato generato con successo</p>
            </div>
          </div>

          {/* Video player */}
          <Card className="overflow-hidden">
            <video src={videoUrl} controls className="w-full" />
          </Card>

          {/* Action buttons */}
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => setModalOpen(true)} className="gap-2">
              <Play className="w-4 h-4" /> Guarda video
            </Button>
            <Button
              variant="outline"
              className="gap-2"
              onClick={() => {
                const a = document.createElement('a');
                a.href = videoUrl;
                a.download = `learnai-video-${Date.now()}.mp4`;
                a.click();
              }}
            >
              <Download className="w-4 h-4" /> Scarica MP4
            </Button>
            <Button variant="outline" onClick={handleReset} className="gap-2">
              <RotateCcw className="w-4 h-4" /> Ricrea
            </Button>
            <Button
              variant="outline"
              onClick={saveToHistory}
              className="gap-2"
            >
              <Save className="w-4 h-4" /> Salva in libreria
            </Button>
          </div>

          {modalOpen && <VideoModal url={videoUrl} onClose={() => setModalOpen(false)} />}
        </div>
      )}

      <HistorySection history={history} onPlay={setHistoryModal} />
      {historyModal && <VideoModal url={historyModal} onClose={() => setHistoryModal(null)} />}
    </div>
  );
}

// ─── History Section ──────────────────────────────────────────────────────────

function HistorySection({ history, onPlay }: { history: SavedVideo[]; onPlay: (url: string) => void }) {
  if (history.length === 0) return null;

  return (
    <div className="mt-12">
      <h2 className="text-sm font-semibold text-[#1A1A1A] uppercase tracking-wide mb-4">
        I tuoi video generati
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {history.map((v) => (
          <Card key={v.id} className="overflow-hidden">
            <div className="aspect-video bg-[#1A1A1A] relative flex items-center justify-center">
              <button
                onClick={() => onPlay(v.videoUrl)}
                className="absolute inset-0 flex items-center justify-center group"
              >
                <div className="w-12 h-12 rounded-full bg-white/20 group-hover:bg-white/30 transition-colors flex items-center justify-center">
                  <Play className="w-5 h-5 text-white ml-0.5" />
                </div>
              </button>
              <span className="text-xs text-white/40 font-mono">{v.dimension}</span>
            </div>
            <div className="p-3 space-y-1">
              <p className="text-sm font-medium text-[#1A1A1A] truncate">{v.avatarName}</p>
              <p className="text-xs text-[#6B6B6B] truncate">"{v.scriptPreview}..."</p>
              <p className="text-xs text-[#6B6B6B]">
                {new Date(v.createdAt).toLocaleDateString('it-IT', {
                  day: '2-digit', month: '2-digit', year: 'numeric',
                  hour: '2-digit', minute: '2-digit',
                })}
              </p>
              <div className="flex gap-2 pt-1">
                <button
                  onClick={() => onPlay(v.videoUrl)}
                  className="text-xs text-[#2D6BE4] hover:underline flex items-center gap-1"
                >
                  <Play className="w-3 h-3" /> Play
                </button>
                <a
                  href={v.videoUrl}
                  download={`learnai-video-${v.id}.mp4`}
                  className="text-xs text-[#6B6B6B] hover:text-[#1A1A1A] flex items-center gap-1"
                >
                  <Download className="w-3 h-3" /> Download
                </a>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
