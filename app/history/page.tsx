"use client";

import { useState, useEffect } from 'react';
import Header from '@/components/Header';
import { supabase } from '@/lib/supabase';
import { Loader2, Calendar, MapPin, ArrowRight } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface HistoryItem {
    id: string;
    origin: string;
    destination: string;
    departure_date: string;
    return_date: string | null;
    created_at: string;
}

export default function HistoryPage() {
    const router = useRouter();
    const [history, setHistory] = useState<HistoryItem[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchHistory = async () => {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) {
                router.push('/login');
                return;
            }

            try {
                const res = await fetch('/api/user/history', {
                    headers: { 'Authorization': `Bearer ${session.access_token}` }
                });
                const data = await res.json();
                if (Array.isArray(data)) {
                    setHistory(data);
                }
            } catch (e) {
                console.error('Fetch history failed', e);
            } finally {
                setLoading(false);
            }
        };

        fetchHistory();
    }, [router]);

    return (
        <main className="min-h-screen bg-black text-white relative overflow-hidden font-sans">
            {/* Ambient Background */}
            <div className="fixed inset-0 z-0 pointer-events-none">
                <div className="absolute top-[-10%] left-[80%] w-[40%] h-[40%] bg-blue-900/10 rounded-full blur-[100px] animate-pulse-slow"></div>
                <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 contrast-150"></div>
            </div>

            <div className="relative z-10 container mx-auto px-4 py-8">
                <Header />

                <div className="max-w-4xl mx-auto">
                    <h2 className="text-3xl font-bold mb-8">Search History</h2>

                    {loading ? (
                        <div className="flex justify-center py-20">
                            <Loader2 className="animate-spin text-white/50" />
                        </div>
                    ) : history.length === 0 ? (
                        <div className="text-center py-20 text-white/40">
                            <p>No recent searches found.</p>
                        </div>
                    ) : (
                        <div className="grid gap-4">
                            {history.map((item) => (
                                <div key={item.id} className="p-6 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition flex items-center justify-between group">
                                    <div className="flex gap-8 items-center">
                                        <div className="flex items-center gap-4">
                                            <div className="text-2xl font-bold">{item.origin}</div>
                                            <ArrowRight className="text-white/30" size={20} />
                                            <div className="text-2xl font-bold">{item.destination}</div>
                                        </div>
                                        <div className="h-8 w-px bg-white/10 hidden md:block"></div>
                                        <div className="flex flex-col text-sm text-white/60">
                                            <div className="flex items-center gap-2">
                                                <Calendar size={14} />
                                                <span>{new Date(item.departure_date).toLocaleDateString()}</span>
                                            </div>
                                            {item.return_date && (
                                                <div className="flex items-center gap-2">
                                                    <Calendar size={14} />
                                                    <span>{new Date(item.return_date).toLocaleDateString()}</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    <div className="text-xs text-white/30">
                                        {new Date(item.created_at).toLocaleDateString()}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </main>
    );
}
