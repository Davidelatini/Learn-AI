import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { GraduationCap, Loader2 } from 'lucide-react';
import { useLogin } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { mutate: login, isPending, error } = useLogin();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    login({ email, password });
  };

  const errorMessage = error
    ? (error as { response?: { data?: { error?: string } } }).response?.data?.error ?? 'Errore durante il login'
    : null;

  return (
    <div className="min-h-screen bg-[#F7F7F5] flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-sm"
      >
        {/* Logo */}
        <div className="flex items-center justify-center gap-2 mb-8">
          <GraduationCap className="w-7 h-7 text-[#2D6BE4]" />
          <span className="text-2xl font-semibold text-[#1A1A1A]">LearnAI</span>
        </div>

        {/* Card */}
        <div className="bg-white rounded-[10px] border border-border shadow-sm p-8">
          <h1 className="text-xl font-semibold text-[#1A1A1A] mb-1">Accedi al tuo account</h1>
          <p className="text-sm text-[#6B6B6B] mb-6">Inserisci le tue credenziali per continuare</p>

          {errorMessage && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-600">
              {errorMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="mario@esempio.it"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
            </div>
            <Button type="submit" className="w-full" disabled={isPending}>
              {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Accedi
            </Button>
          </form>
        </div>

        <p className="text-center text-sm text-[#6B6B6B] mt-4">
          Non hai un account?{' '}
          <Link to="/register" className="text-[#2D6BE4] hover:underline font-medium">
            Registrati
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
