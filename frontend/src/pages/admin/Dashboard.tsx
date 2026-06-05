import { motion } from 'framer-motion';
import { Users, BookOpen, GraduationCap, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const stats = [
  { label: 'Utenti totali', value: '1,248', icon: Users, change: '+12%' },
  { label: 'Corsi attivi', value: '86', icon: BookOpen, change: '+4%' },
  { label: 'Iscrizioni', value: '4,312', icon: GraduationCap, change: '+23%' },
  { label: 'Completamenti', value: '891', icon: TrendingUp, change: '+8%' },
];

const chartData = [
  { month: 'Set', iscrizioni: 340 },
  { month: 'Ott', iscrizioni: 420 },
  { month: 'Nov', iscrizioni: 380 },
  { month: 'Dic', iscrizioni: 290 },
  { month: 'Gen', iscrizioni: 510 },
  { month: 'Feb', iscrizioni: 620 },
];

export default function AdminDashboard() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#1A1A1A]">Dashboard Admin</h1>
        <p className="text-sm text-[#6B6B6B] mt-1">Panoramica della piattaforma</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {stats.map(({ label, value, icon: Icon, change }, i) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.07 }}
          >
            <Card>
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm text-[#6B6B6B]">{label}</span>
                  <div className="w-8 h-8 rounded-lg bg-[#EEF3FC] flex items-center justify-center">
                    <Icon className="w-4 h-4 text-[#2D6BE4]" />
                  </div>
                </div>
                <p className="text-2xl font-semibold text-[#1A1A1A]">{value}</p>
                <p className="text-xs text-green-600 mt-1">{change} questo mese</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Iscrizioni mensili</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F0F0F0" />
              <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#6B6B6B' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: '#6B6B6B' }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ background: '#fff', border: '1px solid #E8E8E8', borderRadius: 8, fontSize: 13 }}
              />
              <Bar dataKey="iscrizioni" fill="#2D6BE4" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
