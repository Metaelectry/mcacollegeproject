'use client';

import { useAuth } from '@/contexts/auth-context';
import Navigation from '@/components/navigation';
import { motion } from 'motion/react';
import { supabase } from '@/lib/supabase';
import { useEffect, useState } from 'react';
import { BookOpen, Trophy, Clock, ArrowRight, Brain } from 'lucide-react';
import Link from 'next/link';
import { Quiz } from '@/types/quiz';

interface DashboardStats {
  attempts?: number;
  avgScore?: string | number;
  completed?: number;
  created?: number;
  totalStudents?: number;
}

export default function Dashboard() {
  const { user, profile, loading: authLoading } = useAuth();
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const fetchData = async () => {
      try {
        const { data: qData } = await supabase
          .from('quizzes')
          .select('*, users(name)')
          .limit(5);
        setQuizzes(qData || []);

        if (profile?.role === 'student') {
          const { data: sData } = await supabase
            .from('attempts')
            .select('id, score, status')
            .eq('user_id', user.id);
          
          const completed = sData?.filter(a => a.status === 'completed') || [];
          setStats({
            attempts: sData?.length || 0,
            avgScore: completed.length 
              ? (completed.reduce((acc, curr) => acc + curr.score, 0) / completed.length).toFixed(1) 
              : 0,
            completed: completed.length
          });
        } else if (profile?.role === 'teacher') {
          const { data: qStats } = await supabase
            .from('quizzes')
            .select('id')
            .eq('created_by', user.id);
          
          setStats({
            created: qStats?.length || 0,
            totalStudents: 0
          });
        }
      } catch (err) {
        console.error("Dashboard fetch error:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user, profile]);

  if (authLoading || loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="animate-pulse text-slate-400">Loading...</div>
      </div>
    );
  }

  return (
    <div className="flex bg-slate-50 min-h-screen">
      <Navigation />
      
      <div className="flex-1 md:ml-64 p-6 md:p-10">
        <header className="mb-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
              Hello, {profile?.name || 'Explorer'} 👋
            </h1>
            <p className="text-slate-500 mt-1">
              {profile?.role === 'teacher' ? 'Manage your adaptive curriculum' : 'Ready to sharpen your mind?'}
            </p>
          </div>
          <div className="flex gap-2">
            <Link 
              href="/quizzes" 
              className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all"
            >
              <Brain className="h-4 w-4" />
              Explore Quizzes
            </Link>
          </div>
        </header>

        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-10">
          {profile?.role === 'student' ? (
            <>
              <StatCard label="Quizzes Attempted" value={stats?.attempts || 0} icon={BookOpen} color="text-blue-600" bg="bg-blue-50" />
              <StatCard label="Average Score" value={`${stats?.avgScore || 0}%`} icon={Trophy} color="text-amber-600" bg="bg-amber-50" />
              <StatCard label="Finished Sessions" value={stats?.completed || 0} icon={Clock} color="text-emerald-600" bg="bg-emerald-50" />
            </>
          ) : (
            <>
              <StatCard label="Quizzes Created" value={stats?.created || 0} icon={BookOpen} color="text-indigo-600" bg="bg-indigo-50" />
              <StatCard label="Total Submissions" value="0" icon={ArrowRight} color="text-rose-600" bg="bg-rose-50" />
              <StatCard label="Engagement Rate" value="0%" icon={Clock} color="text-cyan-600" bg="bg-cyan-50" />
            </>
          )}
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <h2 className="text-xl font-bold text-slate-900">Recommended Quizzes</h2>
            <div className="grid gap-4">
              {quizzes.map((quiz) => (
                <Link 
                  key={quiz.id} 
                  href={`/quizzes/${quiz.id}`}
                  className="group flex items-center justify-between rounded-2xl bg-white p-5 shadow-sm border border-slate-100 hover:border-indigo-200 transition-all hover:shadow-md"
                >
                  <div className="flex items-center gap-4">
                    <div className="h-12 w-12 rounded-xl bg-slate-50 flex items-center justify-center group-hover:bg-indigo-50 transition-colors">
                      <BookOpen className="h-6 w-6 text-slate-400 group-hover:text-indigo-600" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900">{quiz.title}</h3>
                      <p className="text-sm text-slate-500">By {(quiz as any).users?.name || 'System'}</p>
                    </div>
                  </div>
                  <ArrowRight className="h-5 w-5 text-slate-300 group-hover:text-indigo-600 group-hover:translate-x-1 transition-all" />
                </Link>
              ))}
              {quizzes.length === 0 && <p className="text-slate-500 italic">No quizzes available yet.</p>}
            </div>
          </div>

          <div className="space-y-6">
            <h2 className="text-xl font-bold text-slate-900">Recent Activity</h2>
            <div className="rounded-2xl bg-white p-6 shadow-sm border border-slate-100 min-h-[300px]">
               <p className="text-sm text-slate-400 text-center mt-20">Your recent interactions will appear here.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface StatCardProps {
  label: string;
  value: string | number;
  icon: any;
  color: string;
  bg: string;
}

function StatCard({ label, value, icon: Icon, color, bg }: StatCardProps) {
  return (
    <motion.div 
      whileHover={{ y: -4 }}
      className="rounded-2xl bg-white p-6 shadow-sm border border-slate-100"
    >
      <div className={`h-10 w-10 ${bg} rounded-lg flex items-center justify-center mb-4`}>
        <Icon className={`h-5 w-5 ${color}`} />
      </div>
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="text-2xl font-bold text-slate-900 mt-1">{value}</p>
    </motion.div>
  );
}
