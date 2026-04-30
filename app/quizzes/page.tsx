'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/auth-context';
import Navigation from '@/components/navigation';
import Link from 'next/link';
import { BookOpen, Plus, Search, ChevronRight } from 'lucide-react';

export default function QuizBrowser() {
  const { user, profile } = useAuth();
  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchQuizzes = async () => {
      const { data } = await supabase
        .from('quizzes')
        .select('*, users(name)')
        .order('created_at', { ascending: false });
      setQuizzes(data || []);
      setLoading(false);
    };
    fetchQuizzes();
  }, []);

  return (
    <div className="flex bg-slate-50 min-h-screen">
      <Navigation />
      
      <div className="flex-1 md:ml-64 p-6 md:p-10">
        <header className="mb-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Quiz Library</h1>
            <p className="text-slate-500 mt-1">Explore personalized learning challenges</p>
          </div>
          {profile?.role === 'teacher' && (
            <Link 
              href="/quizzes/new" 
              className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all"
            >
              <Plus className="h-4 w-4" />
              Create New
            </Link>
          )}
        </header>

        <div className="mb-10 relative">
           <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
           <input 
              type="text" 
              placeholder="Search by topic or creator..." 
              className="w-full bg-white border border-slate-200 rounded-2xl py-3.5 pl-12 pr-4 focus:ring-2 focus:ring-indigo-500 outline-none transition-all shadow-sm"
           />
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1,2,3].map(i => <div key={i} className="h-64 rounded-3xl bg-slate-200 animate-pulse"></div>)}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {quizzes.map((quiz) => (
              <Link 
                key={quiz.id} 
                href={`/quizzes/${quiz.id}`}
                className="group relative overflow-hidden rounded-3xl bg-white p-8 shadow-sm border border-slate-100 hover:border-indigo-200 transition-all hover:shadow-xl"
              >
                <div className="h-14 w-14 rounded-2xl bg-indigo-50 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-500">
                   <BookOpen className="h-7 w-7 text-indigo-600" />
                </div>
                
                <h3 className="text-xl font-bold text-slate-900 mb-2 truncate">{quiz.title}</h3>
                <p className="text-slate-500 text-sm line-clamp-2 mb-8 leading-relaxed">
                  {quiz.description || "Master new topics with dynamic quizzes that adjust to your personal progress."}
                </p>

                <div className="flex items-center justify-between pt-6 border-t border-slate-50">
                   <div>
                      <p className="text-[10px] uppercase tracking-widest text-slate-400 font-bold mb-1">Created By</p>
                      <p className="text-xs font-semibold text-slate-700">{quiz.users?.name || 'Instructor'}</p>
                   </div>
                   <div className="h-10 w-10 flex items-center justify-center rounded-full bg-slate-50 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                      <ChevronRight className="h-5 w-5" />
                   </div>
                </div>
              </Link>
            ))}
            {quizzes.length === 0 && (
              <div className="col-span-full border-2 border-dashed border-slate-200 rounded-3xl p-20 text-center">
                 <p className="text-slate-400 font-medium">No quizzes found. Check back later!</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
