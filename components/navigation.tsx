'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, BarChart2, User, PlusCircle, BookOpen } from 'lucide-react';
import { useAuth } from '@/contexts/auth-context';

export default function Navigation() {
  const pathname = usePathname();
  const { profile } = useAuth();

  const isTeacher = profile?.role === 'teacher';

  const navItems = [
    { name: 'Dashboard', icon: Home, path: '/dashboard' },
    { name: 'Quizzes', icon: BookOpen, path: '/quizzes' },
    ...(isTeacher ? [{ name: 'Create', icon: PlusCircle, path: '/quizzes/new' }] : []),
    { name: 'Stats', icon: BarChart2, path: '/stats' },
    { name: 'Profile', icon: User, path: '/profile' },
  ];

  return (
    <>
      {/* Desktop Sidebar */}
      <nav className="fixed left-0 top-0 hidden h-full w-64 border-r bg-white p-4 md:block shadow-sm">
        <div className="mb-8 flex items-center gap-2 px-2">
          <div className="h-8 w-8 rounded-lg bg-indigo-600 flex items-center justify-center">
            <BookOpen className="h-5 w-5 text-white" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">AdaptiQuiz</h1>
        </div>
        
        <div className="space-y-1">
          {navItems.map((item) => (
            <Link
              key={item.path}
              href={item.path}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                pathname === item.path
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <item.icon className="h-4 w-4" />
              {item.name}
            </Link>
          ))}
        </div>
      </nav>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 z-50 w-full border-t bg-white/80 backdrop-blur-md px-6 py-3 md:hidden">
        <div className="flex items-center justify-between">
          {navItems.map((item) => (
            <Link
              key={item.path}
              href={item.path}
              className={`flex flex-col items-center gap-1 transition-colors ${
                pathname === item.path ? 'text-indigo-600' : 'text-slate-400'
              }`}
            >
              <item.icon className="h-5 w-5" />
              <span className="text-[10px] font-medium">{item.name}</span>
            </Link>
          ))}
        </div>
      </nav>
    </>
  );
}
