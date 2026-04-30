'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/auth-context';
import Navigation from '@/components/navigation';
import { BookOpen, Sparkles, AlertCircle, Save } from 'lucide-react';

export default function CreateQuiz() {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isAdaptive, setIsAdaptive] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { user, profile } = useAuth();
  const router = useRouter();

  if (profile && profile.role !== 'teacher') {
    router.push('/dashboard');
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);

    try {
      const { data, error } = await supabase.from('quizzes').insert({
        title,
        description,
        is_adaptive: isAdaptive,
        created_by: user.id
      }).select().single();

      if (error) throw error;
      router.push(`/quizzes/${data.id}`);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex bg-slate-50 min-h-screen">
      <Navigation />
      
      <div className="flex-1 md:ml-64 p-6 md:p-10 flex flex-col items-center">
        <div className="w-full max-w-2xl bg-white rounded-[2.5rem] p-10 shadow-xl shadow-slate-200/50 border border-slate-100">
          <div className="mb-10">
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Create Dynamic Quiz</h1>
            <p className="text-slate-500 mt-1">Define the topic and our engine will handle the rest.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-8">
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-700 flex items-center gap-2">
                 <BookOpen className="h-4 w-4 text-indigo-500" />
                 Quiz Topic / Title
              </label>
              <input 
                required
                type="text" 
                placeholder="e.g. Advanced Quantum Physics, Renaissance Art" 
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 px-6 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-700">Description (Optional)</label>
              <textarea 
                rows={4}
                placeholder="Tell students what this quiz covers..." 
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 px-6 focus:ring-2 focus:ring-indigo-500 outline-none transition-all resize-none"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="p-6 rounded-3xl bg-indigo-50/50 border border-indigo-100 border-dashed flex items-start gap-4">
               <div className="h-10 w-10 flex-shrink-0 bg-indigo-600 rounded-xl flex items-center justify-center text-white">
                  <Sparkles className="h-5 w-5" />
               </div>
               <div>
                  <h4 className="font-bold text-indigo-900 text-sm mb-1">Personalized Progression Active</h4>
                  <p className="text-xs text-indigo-700/70 leading-relaxed">
                    This quiz dynamically adjusts its difficulty based on student performance to ensure an optimal learning curve.
                  </p>
               </div>
            </div>

            {error && (
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-100 text-rose-600 text-xs flex items-center gap-2">
                 <AlertCircle className="h-4 w-4" />
                 {error}
              </div>
            )}

            <button 
              type="submit"
              disabled={loading}
              className="w-full rounded-2xl bg-indigo-600 py-4 text-sm font-bold text-white shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {loading ? 'Publishing...' : 'Publish Quiz'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
