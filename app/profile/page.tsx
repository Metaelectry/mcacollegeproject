'use client';

import { useAuth } from '@/contexts/auth-context';
import Navigation from '@/components/navigation';
import { LogOut, User, Mail, Shield, Bell } from 'lucide-react';

export default function Profile() {
  const { user, profile, signOut } = useAuth();

  return (
    <div className="flex bg-slate-50 min-h-screen">
      <Navigation />
      
      <div className="flex-1 md:ml-64 p-6 md:p-10 flex flex-col items-center">
        <div className="w-full max-w-xl bg-white rounded-[2.5rem] p-10 shadow-xl shadow-slate-200/50 border border-slate-100">
          <div className="text-center mb-10">
             <div className="mx-auto h-24 w-24 rounded-full bg-indigo-50 flex items-center justify-center border-4 border-white shadow-lg mb-4">
                <User className="h-12 w-12 text-indigo-600" />
             </div>
             <h1 className="text-2xl font-bold text-slate-900">{profile?.name || 'User'}</h1>
             <p className="text-slate-500 text-sm font-medium uppercase tracking-widest">{profile?.role}</p>
          </div>

          <div className="space-y-4">
             <div className="flex items-center gap-4 p-4 rounded-2xl bg-slate-50">
                <Mail className="h-5 w-5 text-slate-400" />
                <div>
                   <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">Email Address</p>
                   <p className="text-sm font-semibold text-slate-700">{user?.email}</p>
                </div>
             </div>

             <div className="flex items-center gap-4 p-4 rounded-2xl bg-slate-50">
                <Shield className="h-5 w-5 text-slate-400" />
                <div>
                   <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">Account Status</p>
                   <p className="text-sm font-semibold text-slate-700">Verified Professional</p>
                </div>
             </div>

             <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50">
                <div className="flex items-center gap-4">
                   <Bell className="h-5 w-5 text-slate-400" />
                   <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">AI Notifications</p>
                      <p className="text-sm font-semibold text-slate-700">Enabled</p>
                   </div>
                </div>
                <div className="h-6 w-11 bg-indigo-600 rounded-full p-1 cursor-pointer">
                   <div className="h-4 w-4 bg-white rounded-full ml-auto shadow-sm" />
                </div>
             </div>
          </div>

          <button 
             onClick={() => signOut()}
             className="w-full mt-10 rounded-2xl border-2 border-rose-100 bg-rose-50 px-6 py-4 text-sm font-bold text-rose-600 hover:bg-rose-100 transition-all flex items-center justify-center gap-2"
          >
             <LogOut className="h-4 w-4" />
             Sign Out Account
          </button>
        </div>
      </div>
    </div>
  );
}
