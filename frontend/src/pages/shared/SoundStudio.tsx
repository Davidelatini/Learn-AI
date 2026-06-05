import { useState, useRef, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Music2,
  Play,
  Pause,
  Square,
  Download,
  Volume2,
  Loader2,
  Key,
  Trash2,
  Clock,
  Wand2,
} from 'lucide-react';

const PRESETS = [
  { label: '🌧 Pioggia rilassante', prompt: 'Gentle rain falling on a rooftop, soft and relaxing, perfect for studying' },
  { label: '🎵 Lo-fi Study', prompt: 'Calm lofi hip hop music, soft piano and beats, for focus and studying' },
  { label: '🌊 Onde del mare', prompt: 'Peaceful ocean waves gently rolling on a beach, calming and meditative' },
  { label: '🌲 Foresta', prompt: 'Forest ambience with birds chirping, light breeze through leaves, peaceful' },
  { label: '☕ Caffè', prompt: 'Cozy coffee shop background noise, distant conversations, espresso machine' },
  { label: '📻 Rumore bianco', prompt: 'Pure white noise, steady and smooth, for concentration and sleep' },
];

const DURATIONS = [5, 10, 15, 22];

interface SoundEntry {
  id: string;
  prompt: string;
  duration: number;
  url: string;
  createdAt: string;
}

function WaveformVisualizer({ playing }: { playing: boolean }) {
  const bars = 32;
  return (
    <div className="flex items-center justify-center gap-[3px] h-10">
      {Array.from({ length: bars }).map((_, i) => (
        <motion.div
          key={i}
          className="w-[3px] rounded-full bg-[#2D6BE4]"
          animate={
            playing
              ? { height: [4, 8 + Math.random() * 24, 4], opacity: [0.4, 1, 0.4] }
              : { height: 4, opacity: 0.2 }
          }
          transition={
            playing
              ? { duration: 0.6 + Math.random() * 0.4, repeat: Infinity, delay: i * 0.04 }
              : {}
          }
          style={{ height: 4 }}
        />
      ))}
    </div>
  );
}

export default function SoundStudio() {
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('learnai-elevenlabs-key') ?? '');
  const [showKey, setShowKey] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [duration, setDuration] = useState(15);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [currentUrl, setCurrentUrl] = useState('');
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(0.75);
  const [history, setHistory] = useState<SoundEntry[]>(() => {
    try { return JSON.parse(localStorage.getItem('learnai-sound-history') ?? '[]'); } catch { return []; }
  });

  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Sync volume
  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume]);

  const saveHistory = useCallback((entries: SoundEntry[]) => {
    setHistory(entries);
    localStorage.setItem('learnai-sound-history', JSON.stringify(entries));
  }, []);

  const saveApiKey = (key: string) => {
    setApiKey(key);
    localStorage.setItem('learnai-elevenlabs-key', key);
  };

  const generate = async () => {
    if (!prompt.trim()) { setError('Inserisci una descrizione del suono'); return; }
    if (!apiKey.trim()) { setError('Inserisci la tua API key ElevenLabs'); return; }
    setError('');
    setLoading(true);
    setPlaying(false);
    if (audioRef.current) { audioRef.current.pause(); audioRef.current.src = ''; }

    try {
      const res = await fetch('https://api.elevenlabs.io/v1/sound-generation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'xi-api-key': apiKey },
        body: JSON.stringify({ text: prompt, duration_seconds: duration, prompt_influence: 0.35 }),
      });

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody?.detail?.message ?? `Errore ${res.status}: ${res.statusText}`);
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      setCurrentUrl(url);

      // Auto-play
      if (audioRef.current) {
        audioRef.current.src = url;
        audioRef.current.loop = true;
        audioRef.current.volume = volume;
        await audioRef.current.play();
        setPlaying(true);
      }

      // Save to history (keep last 5)
      const entry: SoundEntry = {
        id: Date.now().toString(),
        prompt,
        duration,
        url,
        createdAt: new Date().toISOString(),
      };
      const updated = [entry, ...history].slice(0, 5);
      saveHistory(updated);

    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Errore durante la generazione');
    } finally {
      setLoading(false);
    }
  };

  const togglePlay = async () => {
    if (!audioRef.current || !currentUrl) return;
    if (playing) {
      audioRef.current.pause();
      setPlaying(false);
    } else {
      await audioRef.current.play();
      setPlaying(true);
    }
  };

  const stop = () => {
    if (!audioRef.current) return;
    audioRef.current.pause();
    audioRef.current.currentTime = 0;
    setPlaying(false);
  };

  const playFromHistory = async (entry: SoundEntry) => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = entry.url;
      audioRef.current.loop = true;
      audioRef.current.volume = volume;
      await audioRef.current.play();
      setCurrentUrl(entry.url);
      setPlaying(true);
      setPrompt(entry.prompt);
    }
  };

  const downloadCurrent = () => {
    if (!currentUrl) return;
    const a = document.createElement('a');
    a.href = currentUrl;
    a.download = `sound-${Date.now()}.mp3`;
    a.click();
  };

  const removeFromHistory = (id: string) => {
    saveHistory(history.filter((h) => h.id !== id));
  };

  return (
    <div className="max-w-5xl mx-auto">
      {/* Hidden audio */}
      <audio ref={audioRef} loop onEnded={() => setPlaying(false)} />

      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <div className="flex items-center gap-2 mb-1">
          <Music2 className="w-5 h-5 text-[#2D6BE4]" />
          <h1 className="text-2xl font-semibold text-[#1A1A1A] tracking-tight">Sound Studio</h1>
        </div>
        <p className="text-[#6B6B6B] text-sm">Genera musica e suoni ambientali AI per studiare meglio</p>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* Left column — controls */}
        <motion.div
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.35 }}
          className="lg:col-span-3 space-y-4"
        >
          {/* API Key */}
          <div className="bg-white rounded-xl border border-[#EBEBEB] shadow-[0_1px_3px_rgba(0,0,0,0.05)] p-5">
            <label className="flex items-center gap-1.5 text-[13px] font-medium text-[#1A1A1A] mb-2">
              <Key className="w-3.5 h-3.5 text-[#6B6B6B]" />
              API Key ElevenLabs
            </label>
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                value={apiKey}
                onChange={(e) => saveApiKey(e.target.value)}
                placeholder="xi-..."
                className="w-full text-sm border border-[#E8E8E8] rounded-lg px-3 py-2.5 pr-16 focus:outline-none focus:ring-2 focus:ring-[#2D6BE4]/20 focus:border-[#2D6BE4] transition-all placeholder:text-[#CCC] font-mono"
              />
              <button
                onClick={() => setShowKey((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[12px] text-[#2D6BE4] font-medium hover:underline"
              >
                {showKey ? 'Nascondi' : 'Mostra'}
              </button>
            </div>
            <p className="text-[11px] text-[#999] mt-1.5">
              Ottieni la tua chiave su{' '}
              <span className="text-[#2D6BE4]">elevenlabs.io → Profile → API Keys</span>
            </p>
          </div>

          {/* Prompt */}
          <div className="bg-white rounded-xl border border-[#EBEBEB] shadow-[0_1px_3px_rgba(0,0,0,0.05)] p-5">
            <label className="text-[13px] font-medium text-[#1A1A1A] mb-2 block">
              Descrivi il suono
            </label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="es. pioggia leggera su un tetto, musica lofi rilassante, onde del mare al tramonto..."
              rows={3}
              className="w-full text-sm border border-[#E8E8E8] rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#2D6BE4]/20 focus:border-[#2D6BE4] transition-all placeholder:text-[#CCC] resize-none"
            />

            {/* Presets */}
            <div className="mt-3">
              <p className="text-[11px] font-medium text-[#999] uppercase tracking-wider mb-2">Suggerimenti rapidi</p>
              <div className="flex flex-wrap gap-1.5">
                {PRESETS.map((p) => (
                  <button
                    key={p.label}
                    onClick={() => setPrompt(p.prompt)}
                    className="text-[12px] px-2.5 py-1 rounded-full border border-[#E8E8E8] text-[#555] hover:border-[#2D6BE4] hover:text-[#2D6BE4] hover:bg-[#EEF3FC] transition-all"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Duration */}
          <div className="bg-white rounded-xl border border-[#EBEBEB] shadow-[0_1px_3px_rgba(0,0,0,0.05)] p-5">
            <label className="flex items-center gap-1.5 text-[13px] font-medium text-[#1A1A1A] mb-3">
              <Clock className="w-3.5 h-3.5 text-[#6B6B6B]" />
              Durata (verrà ripetuta in loop)
            </label>
            <div className="flex gap-2">
              {DURATIONS.map((d) => (
                <button
                  key={d}
                  onClick={() => setDuration(d)}
                  className={`flex-1 py-2 text-sm font-medium rounded-lg border transition-all ${
                    duration === d
                      ? 'bg-[#2D6BE4] text-white border-[#2D6BE4]'
                      : 'bg-white text-[#6B6B6B] border-[#E8E8E8] hover:border-[#2D6BE4] hover:text-[#2D6BE4]'
                  }`}
                >
                  {d}s
                </button>
              ))}
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Generate button */}
          <button
            onClick={generate}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-3 bg-[#2D6BE4] text-white text-sm font-semibold rounded-xl hover:bg-[#1A55C0] disabled:opacity-60 disabled:cursor-not-allowed transition-all shadow-[0_2px_8px_rgba(45,107,228,0.3)]"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Generazione in corso...
              </>
            ) : (
              <>
                <Wand2 className="w-4 h-4" />
                Genera Sound
              </>
            )}
          </button>
        </motion.div>

        {/* Right column — player + history */}
        <motion.div
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.35, delay: 0.08 }}
          className="lg:col-span-2 space-y-4"
        >
          {/* Player */}
          <div className="bg-white rounded-xl border border-[#EBEBEB] shadow-[0_1px_3px_rgba(0,0,0,0.05)] p-5">
            <p className="text-[11px] font-semibold text-[#999] uppercase tracking-wider mb-4">Player</p>

            <WaveformVisualizer playing={playing} />

            {currentUrl ? (
              <>
                <div className="flex items-center justify-center gap-3 mt-4">
                  <button
                    onClick={togglePlay}
                    className="w-10 h-10 rounded-full bg-[#2D6BE4] text-white flex items-center justify-center hover:bg-[#1A55C0] transition-colors shadow-sm"
                  >
                    {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                  </button>
                  <button
                    onClick={stop}
                    className="w-9 h-9 rounded-full border border-[#E8E8E8] text-[#6B6B6B] flex items-center justify-center hover:border-[#1A1A1A] hover:text-[#1A1A1A] transition-colors"
                  >
                    <Square className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={downloadCurrent}
                    className="w-9 h-9 rounded-full border border-[#E8E8E8] text-[#6B6B6B] flex items-center justify-center hover:border-[#1A1A1A] hover:text-[#1A1A1A] transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Volume */}
                <div className="flex items-center gap-2 mt-4">
                  <Volume2 className="w-3.5 h-3.5 text-[#999] shrink-0" />
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={volume}
                    onChange={(e) => setVolume(parseFloat(e.target.value))}
                    className="flex-1 accent-[#2D6BE4] h-1.5 cursor-pointer"
                  />
                  <span className="text-[11px] text-[#999] w-7 text-right">{Math.round(volume * 100)}%</span>
                </div>

                <p className="text-[11px] text-center text-[#BBB] mt-3">♾ Loop attivo</p>
              </>
            ) : (
              <div className="text-center mt-4">
                <p className="text-[13px] text-[#BBB]">
                  {loading ? 'Generazione in corso...' : 'Genera un suono per iniziare'}
                </p>
              </div>
            )}
          </div>

          {/* History */}
          {history.length > 0 && (
            <div className="bg-white rounded-xl border border-[#EBEBEB] shadow-[0_1px_3px_rgba(0,0,0,0.05)] p-5">
              <p className="text-[11px] font-semibold text-[#999] uppercase tracking-wider mb-3">Storico</p>
              <div className="space-y-2">
                {history.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-center gap-2 p-2.5 rounded-lg border border-[#F0F0F0] hover:border-[#E0E0E0] transition-colors group"
                  >
                    <button
                      onClick={() => playFromHistory(entry)}
                      className="w-7 h-7 rounded-full bg-[#EEF3FC] text-[#2D6BE4] flex items-center justify-center hover:bg-[#2D6BE4] hover:text-white transition-colors shrink-0"
                    >
                      <Play className="w-3 h-3 ml-0.5" />
                    </button>
                    <div className="flex-1 min-w-0">
                      <p className="text-[12px] text-[#333] line-clamp-1">{entry.prompt}</p>
                      <p className="text-[11px] text-[#BBB]">{entry.duration}s · {new Date(entry.createdAt).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}</p>
                    </div>
                    <button
                      onClick={() => removeFromHistory(entry.id)}
                      className="opacity-0 group-hover:opacity-100 text-[#CCC] hover:text-red-400 transition-all"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
