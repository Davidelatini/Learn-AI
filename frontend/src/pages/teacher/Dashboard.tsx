import { motion } from 'framer-motion';
import { BookOpen, Users, Star, PlayCircle, Plus } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAuthStore } from '@/store/auth.store';

const stats = [
  { label: 'I miei corsi', value: '12', icon: BookOpen },
  { label: 'Studenti totali', value: '348', icon: Users },
  { label: 'Valutazione media', value: '4.8', icon: Star },
  { label: 'Lezioni create', value: '94', icon: PlayCircle },
];

const recentCourses = [
  { id: '1', title: 'Introduzione a Python', students: 82, status: 'published' },
  { id: '2', title: 'Machine Learning Basics', students: 61, status: 'published' },
  { id: '3', title: 'Deep Learning avanzato', students: 0, status: 'draft' },
];

export default function TeacherDashboard() {
  const user = useAuthStore((s) => s.user);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-[#1A1A1A]">Ciao, {user?.name?.split(' ')[0]} 👋</h1>
          <p className="text-sm text-[#6B6B6B] mt-1">Gestisci i tuoi corsi e monitora i progressi</p>
        </div>
        <Button>
          <Plus className="w-4 h-4 mr-2" />
          Nuovo corso
        </Button>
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

      {/* Courses */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">I miei corsi</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-border">
            {recentCourses.map((course) => (
              <div key={course.id} className="flex items-center justify-between px-6 py-4">
                <div>
                  <p className="text-sm font-medium text-[#1A1A1A]">{course.title}</p>
                  <p className="text-xs text-[#6B6B6B] mt-0.5">{course.students} studenti iscritti</p>
                </div>
                <Badge variant={course.status === 'published' ? 'default' : 'secondary'}>
                  {course.status === 'published' ? 'Pubblicato' : 'Bozza'}
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
