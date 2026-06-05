import { motion } from 'framer-motion';
import { BookOpen, CheckCircle, Clock, Award } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/store/auth.store';

const stats = [
  { label: 'Corsi iscritto', value: '5', icon: BookOpen },
  { label: 'Lezioni completate', value: '34', icon: CheckCircle },
  { label: 'Ore di studio', value: '12h', icon: Clock },
  { label: 'Certificati', value: '2', icon: Award },
];

const enrolledCourses = [
  { id: '1', title: 'Introduzione a Python', progress: 72, instructor: 'Prof. Bianchi' },
  { id: '2', title: 'HTML & CSS Moderno', progress: 100, instructor: 'Prof. Verdi' },
  { id: '3', title: 'Machine Learning Basics', progress: 18, instructor: 'Prof. Neri' },
];

export default function StudentDashboard() {
  const user = useAuthStore((s) => s.user);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#1A1A1A]">Ciao, {user?.name?.split(' ')[0]} 👋</h1>
        <p className="text-sm text-[#6B6B6B] mt-1">Continua il tuo percorso di apprendimento</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {stats.map(({ label, value, icon: Icon }, i) => (
          <motion.div key={label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}>
            <Card>
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm text-[#6B6B6B]">{label}</span>
                  <div className="w-8 h-8 rounded-lg bg-[#EEF3FC] flex items-center justify-center">
                    <Icon className="w-4 h-4 text-[#2D6BE4]" />
                  </div>
                </div>
                <p className="text-2xl font-semibold text-[#1A1A1A]">{value}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Enrolled courses */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-4">
          <CardTitle className="text-base">I miei corsi</CardTitle>
          <Button variant="ghost" size="sm" className="text-[#2D6BE4]">Vedi tutti</Button>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-border">
            {enrolledCourses.map((course) => (
              <div key={course.id} className="px-6 py-4">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <p className="text-sm font-medium text-[#1A1A1A]">{course.title}</p>
                    <p className="text-xs text-[#6B6B6B]">{course.instructor}</p>
                  </div>
                  <span className="text-sm font-medium text-[#2D6BE4]">{course.progress}%</span>
                </div>
                <div className="h-1.5 bg-[#F7F7F5] rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-[#2D6BE4] rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${course.progress}%` }}
                    transition={{ duration: 0.8, delay: 0.2 }}
                  />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
