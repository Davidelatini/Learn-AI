import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { GraduationCap, Loader2 } from 'lucide-react';
import { useRegister } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Role } from '@learnai/shared';

export default function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Role>('STUDENT');
  const { mutate: register, isPending, error } = useRegister();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    register({ name, email, password, role });
  };

  const errorMessage = error
    ? (error as { response?: { data?: { error?: string } } }).response?.data?.error ?? 'Errore durante la registrazione'
    : null;

  return (
    <div className="min-h-screen bg-[#F7F7F5] flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-sm"
      >
        <div className="flex items-center justify-center gap-2 mb-8">
          <GraduationCap className="w-7 h-7 text-[#2D6BE4]" />
          <span className="text-2xl font-semibold text-[#1A1A1A]">LearnAI</span>
        </div>

        <div className="bg-white rounded-[10px] border border-border shadow-sm p-8">
          <h1 className="text-xl font-semibold text-[#1A1A1A] mb-1">Crea il tuo account</h1>
          <p className="text-sm text-[#6B6B6B] mb-6">Unisciti a LearnAI oggi</p>

          {errorMessage && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-600">
              {errorMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="name">Nome completo</Label>
              <Input
                id="name"
                type="text"
                placeholder="Mario Rossi"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="mario@esempio.it"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="Almeno 8 caratteri"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Ruolo</Label>
              <div className="grid grid-cols-2 gap-2">
                {(['STUDENT', 'TEACHER'] as Role[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    className={`px-3 py-2 rounded-lg border text-sm font-medium transition-colors ${
                      role === r
                        ? 'bg-[#EEF3FC] border-[#2D6BE4] text-[#2D6BE4]'
                        : 'border-border text-[#6B6B6B] hover:bg-[#F7F7F5]'
                    }`}
                  >
                    {r === 'STUDENT' ? 'Studente' : 'Insegnante'}
                  </button>
                ))}
              </div>
            </div>
            <Button type="submit" className="w-full" disabled={isPending}>
              {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Crea account
            </Button>
          </form>
        </div>

        <p className="text-center text-sm text-[#6B6B6B] mt-4">
          Hai già un account?{' '}
          <Link to="/login" className="text-[#2D6BE4] hover:underline font-medium">
            Accedi
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
