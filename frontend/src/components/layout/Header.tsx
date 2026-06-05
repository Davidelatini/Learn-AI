import { useState } from 'react';
import { type ElementType } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuthStore } from '@/store/auth.store';
import { useLogout } from '@/hooks/useAuth';
import {
  GraduationCap, BookOpen, Settings, LogOut,
  Clapperboard, Home, BarChart3, ChevronDown, Menu, X, Sparkles,
} from 'lucide-react';

// ── Memphis tokens ──────────────────────────────────────────────────────────
const TEAL  = '#0BBFA3';
const BLACK = '#0D0D0D';
const SG    = { fontFamily: "'Space Grotesk', system-ui, sans-serif" };
const SM    = { fontFamily: "'Space Mono', monospace" };

type NavItem = { label: string; href: string; icon: ElementType; badge?: string };

const navItems: Record<string, NavItem[]> = {
  ADMIN: [
    { label: 'Home',         href: '/admin/home',     icon: Home },
    { label: 'Studio',       href: '/admin/studio',   icon: Clapperboard, badge: 'AI' },
    { label: 'Corsi',        href: '/admin/courses',  icon: BookOpen },
    { label: 'Impostazioni', href: '/admin/settings', icon: Settings },
  ],
  TEACHER: [
    { label: 'Home',          href: '/teacher/home',     icon: Home },
    { label: 'Studio',        href: '/teacher/studio',   icon: Clapperboard, badge: 'AI' },
    { label: 'I miei Corsi',  href: '/teacher/courses',  icon: BookOpen },
    { label: 'Impostazioni',  href: '/teacher/settings', icon: Settings },
  ],
  STUDENT: [
    { label: 'Home',         href: '/student/home',     icon: Home },
    { label: 'Corsi',        href: '/student/courses',  icon: BookOpen },
    { label: 'Progressi',    href: '/student/progress', icon: BarChart3 },
    { label: 'Impostazioni', href: '/student/settings', icon: Settings },
  ],
};

function NavItems({ items, onNavigate }: { items: NavItem[]; onNavigate?: () => void }) {
  return (
    <>
      {items.map(({ label, href, icon: Icon, badge }) => (
        <NavLink
          key={href}
          to={href}
          end={href.endsWith('/home')}
          onClick={onNavigate}
          className={({ isActive }) =>
            `flex items-center gap-2 px-4 py-2 text-[13px] font-bold uppercase tracking-wide transition-all border-2 ${
              isActive
                ? 'border-[#0D0D0D] text-[#0D0D0D] bg-[#0BBFA3]'
                : 'border-transparent text-[#555] hover:border-[#0D0D0D] hover:text-[#0D0D0D] hover:bg-white'
            }`
          }
          style={SG}
        >
          <Icon className="w-3.5 h-3.5 shrink-0" />
          {label}
          {badge && (
            <span className="text-[9px] font-black px-1.5 py-0.5 border border-[#0D0D0D] leading-none"
              style={{ background: '#F5C431', color: BLACK, ...SM }}>
              {badge}
            </span>
          )}
        </NavLink>
      ))}
    </>
  );
}

export default function Header() {
  const user   = useAuthStore((s) => s.user);
  const logout = useLogout();
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen]     = useState(false);

  const items = navItems[user?.role ?? 'STUDENT'];
  const initials = user?.name?.[0]?.toUpperCase() ?? '?';

  return (
    <>
      {/* ── Main bar ──────────────────────────────────────────────────── */}
      <header className="h-16 bg-white border-b-2 border-[#0D0D0D] flex items-center px-6 shrink-0 sticky top-0 z-50">

        {/* Logo */}
        <NavLink to="/" className="flex items-center gap-2.5 shrink-0 mr-6">
          <div className="w-8 h-8 border-2 border-[#0D0D0D] flex items-center justify-center"
            style={{ background: TEAL, boxShadow: '2px 2px 0 #0D0D0D' }}>
            <GraduationCap className="w-4 h-4 text-white" />
          </div>
          <span className="font-black text-[#0D0D0D] text-lg tracking-tight" style={SG}>LearnAI</span>
        </NavLink>

        {/* Desktop nav — centered */}
        <nav className="hidden md:flex items-center gap-0 absolute left-1/2 -translate-x-1/2">
          <NavItems items={items} />
        </nav>

        {/* Right side */}
        <div className="ml-auto flex items-center gap-2 shrink-0">

          {/* User dropdown */}
          <div className="relative">
            <button
              onClick={() => setUserMenuOpen((v) => !v)}
              className="flex items-center gap-2 px-3 py-2 border-2 border-transparent hover:border-[#0D0D0D] transition-all"
              style={SG}
            >
              {/* Avatar square */}
              <div className="w-7 h-7 border-2 border-[#0D0D0D] flex items-center justify-center text-[11px] font-black text-white"
                style={{ background: TEAL }}>
                {initials}
              </div>
              <span className="hidden sm:block text-[13px] font-bold text-[#0D0D0D]">
                {user?.name?.split(' ')[0]}
              </span>
              <ChevronDown className={`w-3.5 h-3.5 text-[#777] transition-transform ${userMenuOpen ? 'rotate-180' : ''}`} />
            </button>

            {userMenuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setUserMenuOpen(false)} />
                <div className="absolute right-0 top-full mt-1 w-52 bg-white border-2 border-[#0D0D0D] z-50"
                  style={{ boxShadow: '4px 4px 0 #0D0D0D' }}>
                  {/* User info */}
                  <div className="px-4 py-3 border-b-2 border-[#0D0D0D]">
                    <p className="text-[13px] font-black text-[#0D0D0D]" style={SG}>{user?.name}</p>
                    <p className="text-[10px] text-[#888] capitalize mt-0.5" style={SM}>{user?.role?.toLowerCase()}</p>
                  </div>
                  {/* Role badge */}
                  <div className="px-4 py-2 border-b-2 border-[#0D0D0D]">
                    <span className="inline-block text-[9px] font-black uppercase tracking-widest px-2 py-1 border border-[#0D0D0D]"
                      style={{ background: TEAL, color: '#fff', ...SM }}>
                      {user?.role}
                    </span>
                  </div>
                  {/* Logout */}
                  <div className="p-2">
                    <button
                      onClick={() => { logout(); setUserMenuOpen(false); }}
                      className="flex items-center gap-2 w-full px-3 py-2 text-[13px] font-bold text-[#FF3B5C] hover:bg-[#FFF0F3] transition-colors"
                      style={SG}
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Esci dall'account
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Mobile hamburger */}
          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden w-9 h-9 border-2 border-[#0D0D0D] flex items-center justify-center text-[#0D0D0D] hover:bg-[#F5F5F0] transition-colors"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden fixed top-16 left-0 right-0 bg-white border-b-2 border-[#0D0D0D] px-4 py-3 flex flex-col gap-1 z-40"
          style={{ boxShadow: '0 4px 0 #0D0D0D' }}>
          <NavItems items={items} onNavigate={() => setMobileOpen(false)} />
          {/* Studio CTA on mobile */}
          <div className="mt-2 pt-2 border-t-2 border-[#0D0D0D]">
            <div className="flex items-center gap-2 px-2 py-1">
              <Sparkles className="w-3 h-3" style={{ color: TEAL }} />
              <span className="text-[10px] font-black uppercase tracking-widest text-[#888]" style={SM}>
                Powered by GPT-4o
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
