'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/auth-context';
import Navigation from '@/components/navigation';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, AreaChart, Area } from 'recharts';
import { TrendingUp, Target, Calendar, Award } from 'lucide-react';

export default function Statistics() {
  const { user, profile } = useAuth();
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const fetchStats = async () => {
      const { data: attempts } = await supabase
        .from('attempts')
        .select('*, quizzes(title)')
        .eq('user_id', user.id)
        .eq('status', 'completed')
        .order('completed_at', { ascending: true });
      
      const formattedData = attempts?.map(a => ({
        name: a.quizzes?.title?.substring(0, 10) + '...',
        score: a.score,
        difficulty: a.current_difficulty * 10,
        date: new Date(a.completed_at).toLocaleDateString()
      })) || [];
      
      setData(formattedData);
      setLoading(false);
    };

    fetchStats();
  }, [user]);

  if (loading) return <div className="flex h-screen items-center justify-center">Analyzing Data...</div>;

  return (
    <div className="flex bg-slate-50 min-h-screen">
      <Navigation />
      
      <div className="flex-1 md:ml-64 p-6 md:p-10">
        <header className="mb-10">
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Learning Analytics</h1>
          <p className="text-slate-500 mt-1">Detailed breakdown of your AI-driven performance</p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Score Progression */}
          <div className="bg-white p-8 rounded-[2rem] shadow-sm border border-slate-100">
             <div className="flex items-center justify-between mb-8">
                <h3 className="font-bold text-slate-900 flex items-center gap-2">
                   <Target className="h-4 w-4 text-indigo-500" />
                   Score Consistency
                </h3>
             </div>
             <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                   <AreaChart data={data}>
                      <defs>
                        <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.1}/>
                          <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="date" hide />
                      <YAxis domain={[0, 100]} hide />
                      <Tooltip 
                         contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                      />
                      <Area type="monotone" dataKey="score" stroke="#4f46e5" strokeWidth={3} fillOpacity={1} fill="url(#colorScore)" />
                   </AreaChart>
                </ResponsiveContainer>
             </div>
          </div>

          {/* Difficulty Handling */}
          <div className="bg-white p-8 rounded-[2rem] shadow-sm border border-slate-100">
             <div className="flex items-center justify-between mb-8">
                <h3 className="font-bold text-slate-900 flex items-center gap-2">
                   <TrendingUp className="h-4 w-4 text-emerald-500" />
                   AI Level Tolerance
                </h3>
             </div>
             <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                   <BarChart data={data}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="name" hide />
                      <YAxis hide />
                      <Tooltip 
                         contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                      />
                      <Bar dataKey="difficulty" fill="#10b981" radius={[8, 8, 0, 0]} />
                   </BarChart>
                </ResponsiveContainer>
             </div>
          </div>

          {/* Detailed History Table */}
          <div className="col-span-full bg-white rounded-[2rem] shadow-sm border border-slate-100 overflow-hidden">
             <div className="p-8 border-b border-slate-50 flex items-center justify-between">
                <h3 className="font-bold text-slate-900">Recent Attempt History</h3>
                <Award className="h-5 w-5 text-amber-500" />
             </div>
             <div className="overflow-x-auto">
                <table className="w-full text-left">
                   <thead className="bg-slate-50">
                      <tr>
                         <th className="px-8 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Date</th>
                         <th className="px-8 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Quiz Name</th>
                         <th className="px-8 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Accuracy</th>
                         <th className="px-8 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Peak Level</th>
                      </tr>
                   </thead>
                   <tbody className="divide-y divide-slate-50">
                      {data.map((item, i) => (
                         <tr key={i} className="hover:bg-slate-50 transition-colors">
                            <td className="px-8 py-6 text-sm font-medium text-slate-500">{item.date}</td>
                            <td className="px-8 py-6 text-sm font-bold text-slate-900">{item.name}</td>
                            <td className="px-8 py-6">
                               <div className="flex items-center gap-2">
                                  <div className="flex-1 h-2 w-24 bg-slate-100 rounded-full overflow-hidden">
                                     <div className="h-full bg-indigo-500" style={{ width: `${item.score}%` }} />
                                  </div>
                                  <span className="text-sm font-bold text-slate-700">{item.score}%</span>
                               </div>
                            </td>
                            <td className="px-8 py-6">
                               <span className="px-3 py-1 bg-emerald-50 text-emerald-600 text-xs font-bold rounded-full border border-emerald-100">
                                  LEVEL {item.difficulty.toFixed(1)}
                               </span>
                            </td>
                         </tr>
                      ))}
                      {data.length === 0 && (
                         <tr>
                            <td colSpan={4} className="px-8 py-20 text-center text-slate-400 italic">No historical data found yet.</td>
                         </tr>
                      )}
                   </tbody>
                </table>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}
