"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Plane, LogOut, User as UserIcon, History } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { User } from '@supabase/supabase-js';

export default function Header() {
    const router = useRouter();
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Check active session
        supabase.auth.getSession().then(({ data: { session } }) => {
            setUser(session?.user ?? null);
            setLoading(false);
        });

        // Listen for changes
        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            setUser(session?.user ?? null);
        });

        return () => subscription.unsubscribe();
    }, []);

    const handleSignOut = async () => {
        await supabase.auth.signOut();
        router.refresh();
    };

    return (
        <header className="flex justify-between items-center mb-16 relative z-50">
            <div className="flex items-center gap-3 cursor-pointer group" onClick={() => router.push('/')}>
                <div className="p-3 bg-gradient-to-tr from-blue-600 to-purple-600 rounded-xl shadow-lg shadow-blue-900/20 group-hover:shadow-blue-900/40 transition-all">
                    <Plane className="w-6 h-6 text-white" />
                </div>
                <div>
                    <h1 className="text-2xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-white/60">FlightFinder</h1>
                    <p className="text-xs text-white/40 uppercase tracking-widest">Premium Aggregator</p>
                </div>
            </div>

            <div className="flex gap-4 items-center">
                {!loading && (
                    user ? (
                        <>
                            <div className="hidden md:flex flex-col items-end mr-2">
                                <span className="text-sm font-medium text-white">{user.email?.split('@')[0]}</span>
                                <span className="text-xs text-white/40">Basic Plan</span>
                            </div>
                            <button
                                onClick={() => router.push('/history')} // We'll build this later
                                className="p-3 rounded-full border border-white/10 hover:bg-white/5 transition text-white/80 hover:text-white"
                                title="Search History"
                            >
                                <History size={20} />
                            </button>
                            <button
                                onClick={handleSignOut}
                                className="flex items-center gap-2 px-5 py-2 rounded-full bg-white/5 border border-white/10 text-white hover:bg-red-500/10 hover:border-red-500/50 hover:text-red-200 transition text-sm font-medium"
                            >
                                <LogOut size={16} />
                                <span className="hidden sm:inline">Sign Out</span>
                            </button>
                        </>
                    ) : (
                        <button
                            onClick={() => router.push('/login')}
                            className="flex items-center gap-2 px-6 py-2.5 rounded-full bg-white text-black hover:bg-white/90 transition text-sm font-bold shadow-lg shadow-white/10 hover:shadow-white/20 hover:scale-105 active:scale-95"
                        >
                            <UserIcon size={16} />
                            Sign In
                        </button>
                    )
                )}
            </div>
        </header>
    );
}
