import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, useInView } from 'framer-motion';
import { useAuthStore } from '@/store/auth.store';
import { Sparkles, Video, Mic, BookOpen, Zap, Shield, Users, ArrowRight } from 'lucide-react';

import podcastGif from '@/assets/memphis-live-podcast-recording-with-lettering-on-air.gif';
import marketingGif from '@/assets/memphis-market-segmentation-and-targeted-advertising.gif';
import mobileGif from '@/assets/memphis-mobile-app-development-and-application-programming.gif';
import vrGif from '@/assets/memphis-modern-vr-technolgy-with-headset.gif';
import createGif from '@/assets/memphis-web-design-with-the-word-create.gif';

// ── Memphis palette ─────────────────────────────────────────────────────────
const TEAL   = '#0BBFA3';
const PINK   = '#FF3B5C';
const YELLOW = '#F5C431';
const BLUE   = '#2D4EFF';
const BLACK  = '#0D0D0D';

// ── Memphis shadow helper ───────────────────────────────────────────────────
const shadow = (color = BLACK, size = 5) => `${size}px ${size}px 0 ${color}`;

// ── Scroll-triggered fade-in ────────────────────────────────────────────────
function FadeIn({ children, delay = 0, className = '' }: { children: React.ReactNode; delay?: number; className?: string }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-60px' });
  return (
    <motion.div ref={ref} className={className}
      initial={{ opacity: 0, y: 28 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.55, delay }}
    >
      {children}
    </motion.div>
  );
}

// ── SVG geometric decorations ───────────────────────────────────────────────
function Dots({ color = TEAL, cols = 4, rows = 4, gap = 18, r = 3 }: { color?: string; cols?: number; rows?: number; gap?: number; r?: number }) {
  const w = (cols - 1) * gap + r * 2;
  const h = (rows - 1) * gap + r * 2;
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} fill="none">
      {Array.from({ length: rows }, (_, row) =>
        Array.from({ length: cols }, (_, col) => (
          <circle key={`${row}-${col}`} cx={r + col * gap} cy={r + row * gap} r={r} fill={color} />
        ))
      )}
    </svg>
  );
}

function DashedCircle({ color = TEAL, size = 80 }: { color?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 80 80" fill="none">
      <circle cx="40" cy="40" r="34" stroke={color} strokeWidth="2.5" strokeDasharray="7 5" />
      <circle cx="40" cy="40" r="18" stroke={color} strokeWidth="1.5" />
    </svg>
  );
}

function Cube({ color = YELLOW, size = 56 }: { color?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 56 56" fill="none">
      <polygon points="28,4 52,18 52,42 28,52 4,42 4,18" stroke={color} strokeWidth="2" fill={color} fillOpacity="0.12" />
      <polygon points="28,4 52,18 28,28 4,18" fill={color} fillOpacity="0.25" stroke={color} strokeWidth="2" />
      <line x1="28" y1="28" x2="28" y2="52" stroke={color} strokeWidth="2" />
    </svg>
  );
}

function Cross({ color = PINK, size = 36 }: { color?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" fill="none">
      <line x1="18" y1="2" x2="18" y2="34" stroke={color} strokeWidth="4" strokeLinecap="round" />
      <line x1="2" y1="18" x2="34" y2="18" stroke={color} strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

function Zigzag({ color = BLUE, width = 120, peaks = 6 }: { color?: string; width?: number; peaks?: number }) {
  const h = 18;
  const segW = width / peaks;
  const pts = Array.from({ length: peaks + 1 }, (_, i) => `${i * segW},${i % 2 === 0 ? 0 : h}`).join(' ');
  return (
    <svg width={width} height={h} viewBox={`0 0 ${width} ${h}`} fill="none">
      <polyline points={pts} stroke={color} strokeWidth="2.5" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

// ── Data ────────────────────────────────────────────────────────────────────
const features = [
  { icon: Sparkles, title: 'Crea Corsi con AI', desc: 'Genera struttura, lezioni, quiz e obiettivi in 10 secondi partendo da un solo argomento.', gif: mobileGif,   accent: TEAL,   tag: 'GPT-4o' },
  { icon: Video,    title: 'Avatar AI per le lezioni', desc: 'Trasforma i tuoi corsi in video professionali con avatar parlanti generati da HeyGen.',     gif: vrGif,      accent: PINK,   tag: 'HeyGen' },
  { icon: Mic,      title: 'Voice & Sound Studio',    desc: 'Voci AI con ElevenLabs e musica di sottofondo generata per sessioni di studio più produttive.', gif: podcastGif, accent: YELLOW, tag: 'ElevenLabs' },
  { icon: BookOpen, title: 'Libreria & Analytics',    desc: 'Organizza corsi, monitora i progressi degli studenti e ottimizza i contenuti in tempo reale.', gif: marketingGif, accent: BLUE, tag: 'Dashboard' },
];

const steps = [
  { n: '01', title: "Descrivi l'argomento", desc: 'Scrivi il topic, scegli lingua, livello e durata del corso.' },
  { n: '02', title: "L'AI costruisce tutto",  desc: 'GPT-4o genera titolo, lezioni, storyboard, quiz e avatar in pochi secondi.' },
  { n: '03', title: 'Pubblica e condividi',  desc: 'Esporta come SCORM, ZIP o video e condividi con i tuoi studenti.' },
];

const stats = [
  { value: '10s',  label: 'Per generare un corso' },
  { value: '3 AI', label: 'OpenAI · HeyGen · ElevenLabs' },
  { value: '∞',    label: 'Corsi creabili' },
];

const benefits = [
  { icon: Zap,    title: 'VELOCE',         desc: 'Un corso completo in meno di 30 secondi grazie a GPT-4o.',            color: YELLOW },
  { icon: Shield, title: 'PROFESSIONALE',  desc: 'Contenuti strutturati con obiettivi, lezioni e quiz automatici.',       color: BLUE },
  { icon: Users,  title: 'MULTI-RUOLO',    desc: 'Studenti, insegnanti e admin con dashboard e permessi dedicati.',       color: TEAL },
];

const SG = { fontFamily: "'Space Grotesk', system-ui, sans-serif" };
const SM = { fontFamily: "'Space Mono', monospace" };
const DOT_BG = { backgroundImage: 'radial-gradient(circle, #0D0D0D 1px, transparent 1px)', backgroundSize: '22px 22px' };

// ── Component ───────────────────────────────────────────────────────────────
export default function Home() {
  const user   = useAuthStore((s) => s.user);
  const role   = user?.role ?? 'STUDENT';
  const prefix = role === 'ADMIN' ? '/admin' : role === 'TEACHER' ? '/teacher' : '/student';

  return (
    <div className="min-h-screen -m-6 overflow-x-hidden" style={{ background: '#FAFAF8' }}>

      {/* ═══════════════════════════════════════════════════════ HERO */}
      <section className="relative overflow-hidden bg-white border-b-2 border-[#0D0D0D] px-6 pt-16 pb-20">
        {/* dot grid */}
        <div className="absolute inset-0 pointer-events-none opacity-[0.045]" style={DOT_BG} />

        {/* decorations */}
        <div className="absolute top-6 left-6 opacity-70"><Dots color={TEAL} /></div>
        <div className="absolute top-8 right-10 opacity-70"><DashedCircle color={PINK} size={100} /></div>
        <div className="absolute bottom-10 left-[22%] opacity-50"><Cube color={YELLOW} /></div>
        <div className="absolute bottom-6 right-6 opacity-60"><Dots color={BLUE} cols={3} rows={3} /></div>
        <div className="absolute top-1/2 right-[48%] opacity-30"><Cross color={PINK} size={28} /></div>

        <div className="relative max-w-6xl mx-auto flex flex-col lg:flex-row items-center gap-12 lg:gap-16">

          {/* ── Left text */}
          <motion.div initial={{ opacity: 0, x: -36 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6 }} className="flex-1">

            {/* badge */}
            <div className="inline-flex items-center gap-2 px-4 py-2 mb-8 text-[11px] font-bold uppercase tracking-widest border-2 border-[#0D0D0D] text-white"
              style={{ background: TEAL, boxShadow: shadow(BLACK, 3), ...SM }}>
              <Sparkles className="w-3 h-3" /> Piattaforma AI per la formazione
            </div>

            {/* headline */}
            <h1 className="font-black leading-[0.92] tracking-tight text-[#0D0D0D] mb-6"
              style={{ fontSize: 'clamp(3rem, 7vw, 5.5rem)', ...SG }}>
              CREA<br />
              <span style={{ color: TEAL, WebkitTextStroke: '2px #0D0D0D' }}>CORSI</span><br />
              CON AI
            </h1>

            {/* zigzag accent */}
            <div className="mb-6"><Zigzag color={PINK} width={180} /></div>

            <p className="text-[#444] text-[17px] leading-relaxed mb-9 max-w-[440px]">
              GPT-4o + HeyGen + ElevenLabs in un'unica piattaforma. Genera corsi completi, avatar AI e musica di sottofondo in secondi.
            </p>

            {/* CTA buttons */}
            <div className="flex flex-wrap gap-4 mb-10">
              <Link to={`${prefix}/create-ai`}
                className="inline-flex items-center gap-2 px-6 py-3.5 font-bold text-sm border-2 border-[#0D0D0D] text-white transition-all active:translate-x-px active:translate-y-px hover:opacity-90"
                style={{ background: TEAL, boxShadow: shadow(BLACK, 4), ...SG }}>
                <Sparkles className="w-4 h-4" /> Crea il tuo corso
              </Link>
              <Link to={`${prefix}/courses`}
                className="inline-flex items-center gap-2 px-6 py-3.5 font-bold text-sm border-2 border-[#0D0D0D] bg-white text-[#0D0D0D] transition-all active:translate-x-px active:translate-y-px hover:bg-[#F5F5F0]"
                style={{ boxShadow: shadow(BLACK, 4), ...SG }}>
                <BookOpen className="w-4 h-4" /> Sfoglia i corsi
              </Link>
            </div>

            {/* stats */}
            <div className="flex gap-8 pt-8 border-t-2 border-[#0D0D0D]">
              {stats.map((s) => (
                <div key={s.label}>
                  <p className="text-2xl font-black text-[#0D0D0D]" style={SG}>{s.value}</p>
                  <p className="text-[11px] text-[#888] mt-0.5" style={SM}>{s.label}</p>
                </div>
              ))}
            </div>
          </motion.div>

          {/* ── Right GIF card */}
          <motion.div initial={{ opacity: 0, x: 36 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, delay: 0.15 }} className="shrink-0">
            <div className="relative">
              {/* background color block */}
              <div className="absolute inset-0 translate-x-3 translate-y-3 border-2 border-[#0D0D0D]" style={{ background: YELLOW }} />
              <div className="relative border-2 border-[#0D0D0D] bg-white overflow-hidden"
                style={{ width: 'clamp(280px, 36vw, 420px)', aspectRatio: '1' }}>
                {/* colored top stripe */}
                <div className="h-2 w-full" style={{ background: TEAL }} />
                <img src={createGif} alt="Create AI course" className="w-full h-full object-cover" />
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════ FEATURES */}
      <section className="relative px-6 py-20 bg-white border-b-2 border-[#0D0D0D]">
        <div className="absolute top-4 right-8 opacity-40"><Cube color={TEAL} size={48} /></div>

        <div className="max-w-6xl mx-auto">
          <FadeIn>
            <div className="mb-14 flex flex-col sm:flex-row sm:items-end gap-4 sm:gap-0">
              <div className="flex-1">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#888] mb-3" style={SM}>Strumenti</p>
                <h2 className="font-black leading-none tracking-tight text-[#0D0D0D]"
                  style={{ fontSize: 'clamp(2rem, 4vw, 3.25rem)', ...SG }}>
                  TUTTO CIÒ CHE TI SERVE<br />
                  <span style={{ color: TEAL }}>PER INSEGNARE</span>
                </h2>
              </div>
              <div className="opacity-50"><Dots color={PINK} cols={5} rows={2} gap={14} r={2.5} /></div>
            </div>
          </FadeIn>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {features.map((f, i) => (
              <FadeIn key={f.title} delay={i * 0.08}>
                <div className="border-2 border-[#0D0D0D] bg-white overflow-hidden transition-transform duration-200 hover:-translate-y-0.5"
                  style={{ boxShadow: shadow(f.accent, 5) }}>
                  {/* top bar */}
                  <div className="h-1.5" style={{ background: f.accent }} />
                  <div className="flex gap-5 p-6">
                    {/* gif thumbnail */}
                    <div className="w-[72px] h-[72px] shrink-0 border-2 border-[#0D0D0D] overflow-hidden">
                      <img src={f.gif} alt={f.title} className="w-full h-full object-cover" />
                    </div>
                    <div className="min-w-0">
                      {/* tag */}
                      <span className="inline-block text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 mb-2.5 border border-[#0D0D0D]"
                        style={{ background: f.accent + '22', color: f.accent, ...SM }}>
                        {f.tag}
                      </span>
                      <h3 className="font-black text-[#0D0D0D] text-[17px] mb-1.5 leading-tight" style={SG}>{f.title}</h3>
                      <p className="text-[13px] text-[#555] leading-relaxed">{f.desc}</p>
                    </div>
                  </div>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════ HOW IT WORKS (teal bg) */}
      <section className="relative px-6 py-20 border-b-2 border-[#0D0D0D] overflow-hidden" style={{ background: TEAL }}>
        {/* decorations */}
        <div className="absolute top-6 left-6 opacity-20"><Dots color="#fff" cols={5} rows={3} gap={16} r={3} /></div>
        <div className="absolute bottom-6 right-8 opacity-20"><DashedCircle color="#fff" size={100} /></div>

        <div className="max-w-5xl mx-auto relative">
          <FadeIn>
            <div className="text-center mb-16">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/50 mb-3" style={SM}>Processo</p>
              <h2 className="font-black text-white leading-none tracking-tight"
                style={{ fontSize: 'clamp(2rem, 4vw, 3.25rem)', ...SG }}>
                CREA UN CORSO IN<br />
                <span style={{ WebkitTextStroke: '2px white', color: 'transparent' }}>3 PASSI</span>
              </h2>
            </div>
          </FadeIn>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative">
            {/* connector */}
            <div className="hidden md:block absolute top-10 left-[calc(16.6%+20px)] right-[calc(16.6%+20px)] border-t-2 border-dashed border-white/30 z-0" />

            {steps.map((s, i) => (
              <FadeIn key={s.n} delay={i * 0.12}>
                <div className="relative z-10 border-2 border-[#0D0D0D] bg-white p-7 transition-transform duration-200 hover:-translate-y-0.5"
                  style={{ boxShadow: shadow(BLACK, 5) }}>
                  {/* number badge */}
                  <div className="w-12 h-12 border-2 border-[#0D0D0D] flex items-center justify-center mb-5 font-black text-xl"
                    style={{ background: YELLOW, color: BLACK, ...SG }}>
                    {s.n}
                  </div>
                  <h3 className="font-black text-[#0D0D0D] text-[16px] mb-2 leading-tight" style={SG}>{s.title}</h3>
                  <p className="text-[13px] text-[#555] leading-relaxed">{s.desc}</p>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════ GIF GALLERY (dark) */}
      <section className="px-6 py-20 border-b-2 border-[#0D0D0D]" style={{ background: BLACK }}>
        <div className="max-w-6xl mx-auto">
          <FadeIn>
            <div className="mb-12">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/30 mb-3" style={SM}>In azione</p>
              <h2 className="font-black leading-none tracking-tight"
                style={{ fontSize: 'clamp(2rem, 4vw, 3.25rem)', color: '#fff', ...SG }}>
                DA UN'IDEA A UN<br />
                <span style={{ color: TEAL }}>CORSO COMPLETO</span>
              </h2>
            </div>
          </FadeIn>

          <div className="grid grid-cols-12 gap-4">
            {/* large left */}
            <FadeIn className="col-span-12 lg:col-span-7">
              <div className="border-2 border-[#333] overflow-hidden aspect-video w-full"
                style={{ boxShadow: shadow(TEAL, 6) }}>
                <img src={mobileGif} alt="" className="w-full h-full object-cover" />
              </div>
            </FadeIn>

            {/* right stack */}
            <div className="col-span-12 lg:col-span-5 flex flex-col gap-4">
              <FadeIn delay={0.1}>
                <div className="border-2 border-[#333] overflow-hidden" style={{ boxShadow: shadow(YELLOW, 5) }}>
                  <img src={podcastGif} alt="" className="w-full object-cover" style={{ height: '180px' }} />
                </div>
              </FadeIn>
              <FadeIn delay={0.2}>
                <div className="border-2 border-[#333] overflow-hidden" style={{ boxShadow: shadow(PINK, 5) }}>
                  <img src={vrGif} alt="" className="w-full object-cover" style={{ height: '180px' }} />
                </div>
              </FadeIn>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════ BENEFITS */}
      <section className="relative px-6 py-20 bg-white border-b-2 border-[#0D0D0D] overflow-hidden">
        <div className="absolute top-0 right-0 opacity-30 translate-x-4 -translate-y-4"><Dots color={BLUE} cols={6} rows={6} gap={14} r={2.5} /></div>
        <div className="absolute bottom-0 left-0 opacity-25 -translate-x-2 translate-y-2"><DashedCircle color={YELLOW} size={120} /></div>

        <div className="max-w-5xl mx-auto relative">
          <FadeIn>
            <div className="text-center mb-14">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#888] mb-3" style={SM}>Vantaggi</p>
              <h2 className="font-black leading-none tracking-tight text-[#0D0D0D]"
                style={{ fontSize: 'clamp(2rem, 4vw, 3.25rem)', ...SG }}>
                PERCHÉ SCEGLIERE<br />
                <span style={{ color: PINK }}>LEARNAI</span>
              </h2>
            </div>
          </FadeIn>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {benefits.map((b, i) => (
              <FadeIn key={b.title} delay={i * 0.08}>
                <div className="border-2 border-[#0D0D0D] bg-white p-8 text-center transition-transform duration-200 hover:-translate-y-0.5"
                  style={{ boxShadow: shadow(b.color, 5) }}>
                  <div className="w-14 h-14 border-2 border-[#0D0D0D] flex items-center justify-center mx-auto mb-6"
                    style={{ background: b.color }}>
                    <b.icon className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="font-black text-[#0D0D0D] text-[17px] mb-3" style={SG}>{b.title}</h3>
                  <p className="text-[13px] text-[#555] leading-relaxed">{b.desc}</p>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════ CTA */}
      <FadeIn>
        <section className="relative overflow-hidden px-6 py-24 border-b-2 border-[#0D0D0D]" style={{ background: YELLOW }}>
          {/* decorations */}
          <div className="absolute top-0 right-0 opacity-15 translate-x-4 -translate-y-4">
            <Dots color={BLACK} cols={7} rows={7} gap={18} r={3} />
          </div>
          <div className="absolute bottom-0 left-0 opacity-15 -translate-x-4 translate-y-4">
            <Dots color={BLACK} cols={7} rows={7} gap={18} r={3} />
          </div>
          <div className="absolute top-8 left-12 opacity-25"><Cube color={BLACK} size={50} /></div>
          <div className="absolute bottom-8 right-12 opacity-20"><Cross color={BLACK} size={42} /></div>

          <div className="relative max-w-2xl mx-auto text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 border-2 border-[#0D0D0D] mb-8"
              style={{ background: BLACK, boxShadow: shadow(BLACK, 4) }}>
              <Sparkles className="w-7 h-7 text-white" />
            </div>

            <h2 className="font-black leading-none tracking-tight text-[#0D0D0D] mb-6"
              style={{ fontSize: 'clamp(2.2rem, 5vw, 4rem)', ...SG }}>
              PRONTO A CREARE<br />IL TUO PRIMO CORSO?
            </h2>

            <p className="text-[#333] text-[17px] mb-10 leading-relaxed">
              Bastano 30 secondi e un'idea.<br />L'AI si occupa del resto.
            </p>

            <div className="flex flex-wrap gap-4 justify-center">
              <Link to={`${prefix}/create-ai`}
                className="inline-flex items-center gap-3 px-8 py-4 font-black text-[15px] border-2 border-[#0D0D0D] text-white transition-all active:translate-x-px active:translate-y-px hover:opacity-90"
                style={{ background: BLACK, boxShadow: shadow(BLACK, 5), ...SG }}>
                <Sparkles className="w-5 h-5" />
                Inizia ora — è gratis
                <ArrowRight className="w-5 h-5" />
              </Link>
            </div>

            {/* bottom zigzag */}
            <div className="mt-12 flex justify-center opacity-40">
              <Zigzag color={BLACK} width={200} peaks={8} />
            </div>
          </div>
        </section>
      </FadeIn>

      {/* ══════════════════════════════════════════════════════ FOOTER */}
      <footer className="px-6 py-10 bg-white border-t-2 border-[#0D0D0D]">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 border-2 border-[#0D0D0D] flex items-center justify-center" style={{ background: TEAL }}>
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <span className="font-black text-[#0D0D0D] text-lg" style={SG}>LearnAI</span>
          </div>
          <p className="text-[12px] text-[#999]" style={SM}>
            Powered by OpenAI · HeyGen · ElevenLabs
          </p>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full" style={{ background: TEAL }} />
            <div className="w-2 h-2 rounded-full" style={{ background: PINK }} />
            <div className="w-2 h-2 rounded-full" style={{ background: YELLOW }} />
            <div className="w-2 h-2 rounded-full" style={{ background: BLUE }} />
          </div>
        </div>
      </footer>

    </div>
  );
}
