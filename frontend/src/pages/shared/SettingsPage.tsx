import { useState } from 'react';
import { Key, Check, Eye, EyeOff, AlertCircle, Info } from 'lucide-react';
import { useAuthStore } from '@/store/auth.store';

// ── Key config ────────────────────────────────────────────────────────────────

const API_KEYS = [
  {
    id: 'learnai-openai-key',
    label: 'OpenAI API Key',
    placeholder: 'sk-...',
    description: 'Usata per generare la struttura del corso con AI e per il chatbot di assistenza.',
    link: 'https://platform.openai.com/api-keys',
    linkLabel: 'Ottieni la key su platform.openai.com',
    color: 'from-[#10a37f] to-[#0d8a6b]',
    badge: 'OpenAI',
  },
  {
    id: 'learnai-elevenlabs-key',
    label: 'ElevenLabs API Key',
    placeholder: 'xi-api-key: sk-...',
    description: 'Necessaria per la sintesi vocale AI nella sezione "Voce" dello Studio.',
    link: 'https://elevenlabs.io/app/settings/api-keys',
    linkLabel: 'Ottieni la key su elevenlabs.io',
    color: 'from-[#6C3AC7] to-[#4B1FA8]',
    badge: 'ElevenLabs',
  },
  {
    id: 'learnai-heygen-key',
    label: 'HeyGen API Key (Pro)',
    placeholder: 'Inserisci la key...',
    description: 'Richiesta per la generazione di video con avatar AI nella sezione "Video" dello Studio.',
    link: 'https://app.heygen.com/settings?nav=API',
    linkLabel: 'Ottieni la key su app.heygen.com',
    color: 'from-[#E8532B] to-[#C23A15]',
    badge: 'HeyGen',
  },
];

// ── Single key row ─────────────────────────────────────────────────────────

function ApiKeyRow({ cfg }: { cfg: (typeof API_KEYS)[0] }) {
  const [value, setValue] = useState(() => localStorage.getItem(cfg.id) ?? '');
  const [visible, setVisible] = useState(false);
  const [saved, setSaved] = useState(false);

  const hasValue = value.trim().length > 0;

  function handleSave() {
    if (value.trim()) {
      localStorage.setItem(cfg.id, value.trim());
    } else {
      localStorage.removeItem(cfg.id);
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <div className="bg-white rounded-2xl border border-[#E8E8E8] shadow-sm p-5">
      <div className="flex items-start gap-3 mb-4">
        <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${cfg.color} flex items-center justify-center shrink-0`}>
          <Key className="w-4 h-4 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-sm font-bold text-[#0F1E3C]">{cfg.label}</h3>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full text-white bg-gradient-to-r ${cfg.color}`}>
              {cfg.badge}
            </span>
            {hasValue && (
              <span className="text-[10px] font-semibold text-green-600 bg-green-50 border border-green-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                <Check className="w-3 h-3" /> Configurata
              </span>
            )}
          </div>
          <p className="text-xs text-[#666] mt-0.5 leading-relaxed">{cfg.description}</p>
        </div>
      </div>

      <div className="flex gap-2 mb-2">
        <div className="relative flex-1">
          <input
            type={visible ? 'text' : 'password'}
            value={value}
            onChange={(e) => { setValue(e.target.value); setSaved(false); }}
            placeholder={cfg.placeholder}
            className="w-full px-4 py-2.5 pr-10 rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] text-sm font-mono placeholder:text-[#CCC] focus:outline-none focus:border-[#2D6BE4] focus:bg-white transition-all"
          />
          <button
            onClick={() => setVisible((v) => !v)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#BBB] hover:text-[#666] transition-colors"
          >
            {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
        <button
          onClick={handleSave}
          className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
            saved
              ? 'bg-green-500 text-white'
              : 'bg-[#2D6BE4] hover:bg-[#3A78F0] text-white'
          }`}
        >
          {saved ? <Check className="w-4 h-4" /> : 'Salva'}
        </button>
      </div>

      <a
        href={cfg.link}
        target="_blank"
        rel="noopener noreferrer"
        className="text-[11px] text-[#2D6BE4] hover:underline"
      >
        → {cfg.linkLabel}
      </a>
    </div>
  );
}

// ── Main ─────────────────────────────────────────────────────────────────────

export default function SettingsPage() {
  const user = useAuthStore((s) => s.user);
  const allConfigured = API_KEYS.slice(0, 2).every((k) => localStorage.getItem(k.id));

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F1E3C] tracking-tight">Impostazioni</h1>
        <p className="text-sm text-[#666] mt-1">Configura le API key per abilitare tutte le funzionalità AI dello Studio.</p>
      </div>

      {/* Status banner */}
      {!allConfigured && (
        <div className="flex items-start gap-3 px-4 py-3.5 bg-amber-50 border border-amber-200 rounded-2xl">
          <AlertCircle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
          <p className="text-sm text-amber-800">
            <strong>Configurazione richiesta:</strong> Inserisci almeno la OpenAI API Key per utilizzare la generazione AI dello Studio.
          </p>
        </div>
      )}

      {/* Profile */}
      <div className="bg-white rounded-2xl border border-[#E8E8E8] shadow-sm p-5">
        <h2 className="text-sm font-bold text-[#0F1E3C] mb-4 flex items-center gap-2">
          <Info className="w-4 h-4 text-[#2D6BE4]" />
          Profilo
        </h2>
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#2D6BE4] to-[#1B3A6B] flex items-center justify-center text-white font-bold text-lg">
            {user?.name?.[0]?.toUpperCase()}
          </div>
          <div>
            <p className="font-semibold text-[#0F1E3C]">{user?.name}</p>
            <p className="text-xs text-[#999]">{user?.email} · <span className="capitalize">{user?.role?.toLowerCase()}</span></p>
          </div>
        </div>
      </div>

      {/* API Keys section */}
      <div>
        <h2 className="text-sm font-bold text-[#0F1E3C] mb-3 flex items-center gap-2">
          <Key className="w-4 h-4 text-[#2D6BE4]" />
          API Key
        </h2>
        <div className="space-y-3">
          {API_KEYS.map((cfg) => (
            <ApiKeyRow key={cfg.id} cfg={cfg} />
          ))}
        </div>
      </div>

      {/* Privacy note */}
      <div className="flex items-start gap-2 px-4 py-3 bg-[#F8F9FC] rounded-xl border border-[#E8E8E8] text-xs text-[#888]">
        <Info className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[#BBB]" />
        Le API key vengono salvate localmente nel tuo browser e non vengono mai inviate ai server di LearnAI. Le chiamate API sono effettuate direttamente dal tuo dispositivo ai servizi di terze parti.
      </div>
    </div>
  );
}
