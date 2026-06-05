import React from 'react';
import { NavLink } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/auth.store';
import { useLogout } from '@/hooks/useAuth';
import {
  LayoutDashboard,
  BookOpen,
  Settings,
  LogOut,
  GraduationCap,
  Sparkles,
  Video,
  Home,
  Music2,
  BarChart3,
} from 'lucide-react';

const navItems: Record<string, { label: string; href: string; icon: React.ElementType; badge?: string }[]> = {
  ADMIN: [
    { label: 'Home', href: '/admin/home', icon: Home },
    { label: 'Dashboard', href: '/admin', icon: LayoutDashboard },
    { label: 'Corsi', href: '/admin/courses', icon: BookOpen },
    { label: 'Crea Corso AI', href: '/admin/create-ai', icon: Sparkles, badge: 'NEW' },
    { label: 'Avatar Creator', href: '/admin/avatar-creator', icon: Video, badge: 'NEW' },
    { label: 'Crea Sound', href: '/admin/sound', icon: Music2, badge: 'NEW' },
    { label: 'Tutor AI', href: '/admin/tutor-ai', icon: GraduationCap },
    { label: 'Impostazioni', href: '/admin/settings', icon: Settings },
  ],
  TEACHER: [
    { label: 'Home', href: '/teacher/home', icon: Home },
    { label: 'Dashboard', href: '/teacher', icon: LayoutDashboard },
    { label: 'I miei Corsi', href: '/teacher/courses', icon: BookOpen },
    { label: 'Crea Corso AI', href: '/teacher/create-ai', icon: Sparkles, badge: 'NEW' },
    { label: 'Avatar Creator', href: '/teacher/avatar-creator', icon: Video, badge: 'NEW' },
    { label: 'Crea Sound', href: '/teacher/sound', icon: Music2, badge: 'NEW' },
    { label: 'Impostazioni', href: '/teacher/settings', icon: Settings },
  ],
  STUDENT: [
    { label: 'Home', href: '/student/home', icon: Home },
    { label: 'Dashboard', href: '/student', icon: LayoutDashboard },
    { label: 'Corsi', href: '/student/courses', icon: BookOpen },
    { label: 'Progressi', href: '/student/progress', icon: BarChart3 },
    { label: 'Tutor AI', href: '/student/tutor-ai', icon: GraduationCap },
    { label: 'Crea Sound', href: '/student/sound', icon: Music2, badge: 'NEW' },
    { label: 'Impostazioni', href: '/student/settings', icon: Settings },
  ],
};

export default function Sidebar() {
  const user = useAuthStore((s) => s.user);
  const logout = useLogout();
  const items = navItems[user?.role ?? 'STUDENT'];

  return (
    <aside className="w-60 bg-white border-r border-[#EBEBEB] flex flex-col shrink-0 shadow-[1px_0_0_#F0F0F0]">
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-5 py-5 border-b border-[#EBEBEB]">
        <div className="w-7 h-7 rounded-lg bg-[#2D6BE4] flex items-center justify-center shadow-sm">
          <GraduationCap className="w-4 h-4 text-white" />
        </div>
        <span className="font-semibold text-[#1A1A1A] text-[17px] tracking-[-0.02em]">LearnAI</span>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {items.map(({ label, href, icon: Icon, badge }) => (
          <NavLink
            key={href}
            to={href}
            end={href === '/admin' || href === '/teacher' || href === '/student'}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all',
                isActive
                  ? 'bg-[#EEF3FC] text-[#2D6BE4] font-medium shadow-[inset_0_0_0_1px_#C5D9F9]'
                  : 'text-[#6B6B6B] hover:bg-[#F4F4F4] hover:text-[#1A1A1A]'
              )
            }
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span className="flex-1 truncate">{label}</span>
            {badge && (
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-[#2D6BE4] text-white leading-none">
                {badge}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      {/* User + Logout */}
      <div className="px-3 py-4 border-t border-[#EBEBEB]">
        <div className="flex items-center gap-3 px-3 py-2 mb-1 rounded-lg">
          <div className="w-7 h-7 rounded-full bg-[#EEF3FC] flex items-center justify-center text-[#2D6BE4] text-xs font-semibold border border-[#C5D9F9]">
            {user?.name?.[0]?.toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-[#1A1A1A] truncate">{user?.name}</p>
            <p className="text-[11px] text-[#999] truncate capitalize">{user?.role?.toLowerCase()}</p>
          </div>
        </div>
        <button
          onClick={logout}
          className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-[#6B6B6B] hover:bg-[#FEF2F2] hover:text-red-500 transition-all w-full"
        >
          <LogOut className="w-4 h-4" />
          Esci
        </button>
      </div>
    </aside>
  );
}
