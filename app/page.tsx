"use client";

import { useState } from 'react';
import Header from '@/components/Header';
import SearchForm from '@/components/SearchForm';
import FlightCard from '@/components/FlightCard';
import { Flight } from '@/lib/types';
import { supabase } from '@/lib/supabase';
import { Plane } from 'lucide-react';

export default function Home() {
  const [flights, setFlights] = useState<Flight[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const saveToHistory = async (searchParams: any) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return; // Not logged in, don't save

    try {
      // We pass the token to our API route which uses it to create a Supabase client with user context
      await fetch('/api/user/history', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`
        },
        body: JSON.stringify({
          origin: searchParams.origin,
          destination: searchParams.destination,
          departureDate: searchParams.departureDate,
          returnDate: searchParams.returnDate,
          searchParams: searchParams
        })
      });
    } catch (e) {
      console.error('Failed to save history', e);
    }
  };

  const handleSearchResults = (data: { flights: Flight[], providers: any, totalResults: number, searchParams?: any }) => {
    setFlights(data.flights);
    setHasSearched(true);
    setIsLoading(false);
    setError(null);

    // Save to history if successful result and we have params to save
    if (data.flights.length > 0 && data.searchParams) {
      saveToHistory(data.searchParams);
    }
  };

  const handleSearchStart = () => {
    setIsLoading(true);
    setError(null);
    setFlights([]);
  };

  const handleSearchError = (err: any) => {
    setError(err.message || 'Something went wrong');
    setIsLoading(false);
  };

  return (
    <main className="min-h-screen bg-black text-white relative overflow-hidden font-sans selection:bg-purple-500/30">

      {/* Ambient Background - Nebula Effect */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-blue-900/20 rounded-full blur-[120px] animate-pulse-slow"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-purple-900/20 rounded-full blur-[120px] animate-pulse-slow delay-1000"></div>
        <div className="absolute top-[40%] left-[40%] w-[30%] h-[30%] bg-pink-900/10 rounded-full blur-[100px] animate-pulse-slow delay-2000"></div>
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 brightness-100 contrast-150"></div>
      </div>

      <div className="relative z-10 container mx-auto px-4 py-8 md:py-16">

        <Header />

        {/* Hero Section */}
        <div className="max-w-4xl mx-auto mb-16 text-center space-y-6">
          <h2 className="text-5xl md:text-7xl font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-white via-white/90 to-white/50">
            Discover the World.
          </h2>
          <p className="text-xl text-white/50 max-w-2xl mx-auto leading-relaxed">
            Aggregate fares from major airlines and providers instantly. Find the best value flights with our premium search engine.
          </p>
        </div>

        {/* Search Form */}
        <div className="max-w-5xl mx-auto mb-20">
          <SearchForm
            onSearchStart={handleSearchStart}
            onSearchResults={handleSearchResults}
            onSearchError={handleSearchError}
          />
        </div>

        {/* Results Section */}
        <div id="results" className="max-w-4xl mx-auto space-y-6">
          {error && (
            <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-200 text-center">
              {error}
            </div>
          )}

          {hasSearched && flights.length === 0 && !isLoading && !error && (
            <div className="text-center py-20">
              <div className="inline-block p-6 rounded-full bg-white/5 mb-4">
                <Plane className="w-12 h-12 text-white/20" />
              </div>
              <h3 className="text-xl font-medium text-white/70">No flights found</h3>
              <p className="text-white/40">Try adjusting your dates or airports.</p>
            </div>
          )}

          {flights.length > 0 && (
            <div className="space-y-4 animate-in fade-in slide-in-from-bottom-8 duration-700">
              <div className="flex justify-between items-end mb-6 pb-4 border-b border-white/10">
                <div>
                  <h3 className="text-2xl font-bold">Search Results</h3>
                  <p className="text-white/40">{flights.length} flights found</p>
                </div>
                <select className="bg-black/20 border border-white/10 rounded-lg px-4 py-2 text-sm text-white/70 focus:outline-none">
                  <option>Best Value</option>
                  <option>Cheapest</option>
                  <option>Fastest</option>
                </select>
              </div>
              {flights.map((flight) => (
                <FlightCard key={flight.id} flight={flight} />
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
