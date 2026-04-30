'use client';

import { useEffect, useState } from 'react';
import { useSearchParams, useRouter, useParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { motion } from 'motion/react';
import { Trophy, Home, RefreshCcw, TrendingUp } from 'lucide-react';
import Navigation from '@/components/navigation';
import Link from 'next/link';
import { Attempt, QuizResponse } from '@/types/quiz';

export default function QuizResult() {
  const searchParams = useSearchParams();
  const attemptId = searchParams.get('attemptId');
  const router = useRouter();
  const { quizId } = useParams();

  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [responses, setResponses] = useState<QuizResponse[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!attemptId) return;

    const fetchResult = async () => {
      try {
        const { data: aData } = await supabase
          .from('attempts')
          .select('*, quizzes(title)')
          .eq('id', attemptId)
          .single();
        
        const { data: rData } = await supabase
          .from('responses')
          .select('*')
          .eq('attempt_id', attemptId);
        
        setAttempt(aData);
        setResponses(rData || []);
      } catch (err) {
        console.error("Failed to fetch results:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchResult();
  }, [attemptId]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="animate-pulse font-medium text-slate-400">Loading Results...</div>
      </div>
    );
  }

  const correctCount = responses.filter(r => r.is_correct).length;
  const avgDifficulty = responses.length > 0 
    ? responses.reduce((acc, r) => acc + r.difficulty_at_time, 0) / responses.length 
    : 0;

  return (
    <div className="flex bg-slate-50 min-h-screen">
      <Navigation />
      
      <div className="flex-1 md:ml-64 p-6 md:p-10 flex flex-col items-center">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-2xl bg-white rounded-[2.5rem] p-10 shadow-xl shadow-slate-200/50 border border-slate-100 text-center"
        >
          <div className="mx-auto h-24 w-24 rounded-full bg-amber-50 flex items-center justify-center mb-6">
             <Trophy className="h-12 w-12 text-amber-500" />
          </div>
          
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight mb-2">Quiz Complete!</h1>
          <p className="text-slate-500 mb-8 font-medium">
            You completed <span className="text-indigo-600">&quot;{attempt?.quizzes?.title}&quot;</span>
          </p>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-6 mb-10">
             <div className="p-6 rounded-3xl bg-slate-50">
                <p className="text-2xl font-black text-slate-900">
                  {typeof attempt?.score === 'number' ? Math.round(attempt.score) : 0}%
                </p>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Accuracy</p>
             </div>
             <div className="p-6 rounded-3xl bg-slate-50">
                <p className="text-2xl font-black text-slate-900">{correctCount}/{responses.length}</p>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Correct</p>
             </div>
             <div className="p-6 rounded-3xl bg-slate-50 col-span-2 md:col-span-1">
                <p className="text-2xl font-black text-slate-900">{(avgDifficulty * 10).toFixed(1)}/10</p>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Avg Level</p>
             </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-left font-bold text-slate-900 px-2 flex items-center gap-2">
               <TrendingUp className="h-4 w-4 text-indigo-600" />
               Performance Breakdown
            </h3>
            <div className="space-y-3">
               {responses.map((res, index) => (
                  <details key={res.id} className="group overflow-hidden rounded-2xl bg-white border border-slate-100 shadow-sm hover:shadow-md transition-all">
                     <summary className="flex items-center justify-between p-4 cursor-pointer list-none appearance-none">
                        <div className="flex items-center gap-3">
                           <span className="text-xs font-bold text-slate-400">Q{index + 1}</span>
                           <div className={`h-2.5 w-2.5 rounded-full ${res.is_correct ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                           <span className="text-sm font-medium text-slate-700 text-left line-clamp-1">{res.question_text}</span>
                        </div>
                        <span className="text-[10px] font-bold text-indigo-500 bg-indigo-50 px-2 py-0.5 rounded-full uppercase shrink-0">
                           {res.difficulty_at_time <= 0.3 ? 'Beginner' : res.difficulty_at_time <= 0.6 ? 'Inter' : 'Adv'}
                        </span>
                     </summary>
                     <div className="px-10 pb-4 pt-2 border-t border-slate-50">
                        <div className="flex flex-col gap-2 mb-3">
                           <p className="text-xs text-slate-500 font-bold uppercase tracking-tight">Your Answer</p>
                           <p className={`text-sm font-medium p-3 rounded-xl ${res.is_correct ? 'bg-emerald-50 border border-emerald-100 text-emerald-700' : 'bg-rose-50 border border-rose-100 text-rose-700'}`}>
                              {res.selected_answer}
                           </p>
                           {!res.is_correct && (
                             <>
                               <p className="text-xs text-slate-500 font-bold uppercase tracking-tight mt-2">Correct Answer</p>
                               <p className="text-sm font-medium p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-700">
                                  {res.correct_answer}
                               </p>
                             </>
                           )}
                        </div>
                        <p className="text-xs text-slate-500 font-bold uppercase tracking-tight mb-1">Explanation</p>
                        <p className="text-xs text-slate-600 italic bg-amber-50/50 p-3 rounded-xl border border-amber-100/50 leading-relaxed">
                           {res.explanation || "No explanation provided."}
                        </p>
                     </div>
                  </details>
               ))}
            </div>
          </div>

          <div className="mt-12 flex flex-col sm:flex-row gap-4">
             <Link 
                href="/dashboard"
                className="flex-1 rounded-2xl bg-slate-900 px-6 py-4 text-sm font-bold text-white hover:bg-slate-800 transition-all flex items-center justify-center gap-2"
             >
                <Home className="h-4 w-4" />
                Return Home
             </Link>
             <button 
                onClick={() => router.push(`/quizzes/${quizId}`)}
                className="flex-1 rounded-2xl border-2 border-indigo-600 px-6 py-4 text-sm font-bold text-indigo-600 hover:bg-indigo-50 transition-all flex items-center justify-center gap-2"
             >
                <RefreshCcw className="h-4 w-4" />
                Try Again
             </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
