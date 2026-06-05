import { Outlet } from 'react-router-dom';
import Header from './Header';
import ChatbotWidget from '@/components/ChatbotWidget';

export default function Layout() {
  return (
    <div className="min-h-screen flex flex-col" style={{ background: '#FAFAF8' }}>
      <Header />
      <main className="flex-1 p-6 graph-paper overflow-y-auto">
        <Outlet />
      </main>
      <ChatbotWidget />
    </div>
  );
}
