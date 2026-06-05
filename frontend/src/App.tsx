import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from '@/store/auth.store';
import { AuthUser } from '@learnai/shared';

import Login from '@/pages/auth/Login';
import Register from '@/pages/auth/Register';
import Layout from '@/components/layout/Layout';

import AdminDashboard from '@/pages/admin/Dashboard';
import AdminCourses from '@/pages/admin/Courses';
import AdminSettings from '@/pages/admin/Settings';

import TeacherDashboard from '@/pages/teacher/Dashboard';
import TeacherCourses from '@/pages/teacher/Courses';
import TeacherSettings from '@/pages/teacher/Settings';

import Home from '@/pages/Home';
import Studio from '@/pages/studio/Studio';

import StudentDashboard from '@/pages/student/Dashboard';
import StudentCourses from '@/pages/student/Courses';
import StudentProgress from '@/pages/student/Progress';
import StudentSettings from '@/pages/student/Settings';

function RoleGuard({ user, allowedRole, children }: { user: AuthUser | null; allowedRole: string; children: React.ReactNode }) {
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== allowedRole) {
    const redirectMap: Record<string, string> = { ADMIN: '/admin', TEACHER: '/teacher', STUDENT: '/student' };
    return <Navigate to={redirectMap[user.role] || '/login'} replace />;
  }
  return <>{children}</>;
}

function PublicGuard({ user, children }: { user: AuthUser | null; children: React.ReactNode }) {
  if (user) {
    const redirectMap: Record<string, string> = { ADMIN: '/admin', TEACHER: '/teacher', STUDENT: '/student' };
    return <Navigate to={redirectMap[user.role] || '/student'} replace />;
  }
  return <>{children}</>;
}

export default function App() {
  const user = useAuthStore((s) => s.user);

  return (
    <BrowserRouter>
      <Routes>
        {/* Public */}
        <Route path="/login" element={<PublicGuard user={user}><Login /></PublicGuard>} />
        <Route path="/register" element={<PublicGuard user={user}><Register /></PublicGuard>} />

        {/* Admin */}
        <Route path="/admin" element={<RoleGuard user={user} allowedRole="ADMIN"><Layout /></RoleGuard>}>
          <Route index element={<AdminDashboard />} />
          <Route path="home" element={<Home />} />
          <Route path="studio" element={<Studio />} />
          <Route path="courses" element={<AdminCourses />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>

        {/* Teacher */}
        <Route path="/teacher" element={<RoleGuard user={user} allowedRole="TEACHER"><Layout /></RoleGuard>}>
          <Route index element={<TeacherDashboard />} />
          <Route path="home" element={<Home />} />
          <Route path="studio" element={<Studio />} />
          <Route path="courses" element={<TeacherCourses />} />
          <Route path="settings" element={<TeacherSettings />} />
        </Route>

        {/* Student */}
        <Route path="/student" element={<RoleGuard user={user} allowedRole="STUDENT"><Layout /></RoleGuard>}>
          <Route index element={<StudentDashboard />} />
          <Route path="home" element={<Home />} />
          <Route path="courses" element={<StudentCourses />} />
          <Route path="progress" element={<StudentProgress />} />
          <Route path="settings" element={<StudentSettings />} />
        </Route>

        {/* Default */}
        <Route path="/" element={<Navigate to={user ? (({ ADMIN: '/admin', TEACHER: '/teacher', STUDENT: '/student' })[user.role] || '/student') : '/login'} replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
