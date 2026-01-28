"use client";

import { useState, useEffect, useRef } from 'react';
import { Search, MapPin, Calendar, Users, Loader2, ArrowRightLeft } from 'lucide-react';
import { Airport, Flight, SearchParams } from '@/lib/types';

interface SearchFormProps {
    onSearchStart: () => void;
    onSearchResults: (results: { flights: Flight[], providers: any, totalResults: number }) => void;
    onSearchError: (error: any) => void;
}

export default function SearchForm({ onSearchStart, onSearchResults, onSearchError }: SearchFormProps) {
    const [origin, setOrigin] = useState<string>('');
    const [destination, setDestination] = useState<string>('');
    const [departureDate, setDepartureDate] = useState<string>('');
    const [returnDate, setReturnDate] = useState<string>('');
    const [passengers, setPassengers] = useState(1);
    const [tripType, setTripType] = useState<'oneway' | 'roundtrip'>('roundtrip');

    // Autocomplete states
    const [originSuggestions, setOriginSuggestions] = useState<Airport[]>([]);
    const [destSuggestions, setDestSuggestions] = useState<Airport[]>([]);
    const [showOriginSuggestions, setShowOriginSuggestions] = useState(false);
    const [showDestSuggestions, setShowDestSuggestions] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    // Debounce logic could be simpler, but using useEffect for now
    useEffect(() => {
        const fetchAirports = async (query: string, setSuggestions: (a: Airport[]) => void) => {
            if (query.length < 2) {
                setSuggestions([]);
                return;
            }
            try {
                const res = await fetch(`/api/airports?query=${encodeURIComponent(query)}`);
                const data = await res.json();
                if (Array.isArray(data)) {
                    setSuggestions(data);
                }
            } catch (e) {
                console.error('Airport autocomplete failed', e);
            }
        };

        const timer = setTimeout(() => {
            if (showOriginSuggestions && origin.length >= 2) fetchAirports(origin, setOriginSuggestions);
        }, 300);
        return () => clearTimeout(timer);
    }, [origin, showOriginSuggestions]);

    useEffect(() => {
        const fetchAirports = async (query: string, setSuggestions: (a: Airport[]) => void) => {
            if (query.length < 2) {
                setSuggestions([]);
                return;
            }
            try {
                const res = await fetch(`/api/airports?query=${encodeURIComponent(query)}`);
                const data = await res.json();
                if (Array.isArray(data)) {
                    setSuggestions(data);
                }
            } catch (e) {
                console.error('Airport autocomplete failed', e);
            }
        };

        const timer = setTimeout(() => {
            if (showDestSuggestions && destination.length >= 2) fetchAirports(destination, setDestSuggestions);
        }, 300);
        return () => clearTimeout(timer);
    }, [destination, showDestSuggestions]);

    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!origin || !destination || !departureDate) return;

        setIsLoading(true);
        onSearchStart();

        try {
            const params: SearchParams = {
                origin: origin.split(' ')[0], // Extract code if format is "JFK - New York"
                destination: destination.split(' ')[0],
                departureDate,
                returnDate: tripType === 'roundtrip' ? returnDate : undefined,
                passengers: { adults: passengers, children: 0, infants: 0 },
                cabinClass: 'ECONOMY',
                tripType,
                flexibleDates: false, // Default for now
                nearbyAirports: false // Default for now
            };

            const res = await fetch('/api/flights/search', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(params)
            });

            const data = await res.json();

            if (data.success) {
                onSearchResults(data);
            } else {
                onSearchError(data);
            }
        } catch (error) {
            onSearchError({ message: 'Network error occurred' });
        } finally {
            setIsLoading(false);
        }
    };

    const selectAirport = (airport: Airport, type: 'origin' | 'dest') => {
        const val = `${airport.code}`; // Just using code for simplicity in API, but could show "${airport.code} - ${airport.city}"
        if (type === 'origin') {
            setOrigin(val);
            setShowOriginSuggestions(false);
        } else {
            setDestination(val);
            setShowDestSuggestions(false);
        }
    };

    return (
        <form onSubmit={handleSearch} className="w-full bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-6 md:p-8 shadow-2xl relative z-20">
            {/* Trip Type Tabs */}
            <div className="flex gap-4 mb-6">
                <button
                    type="button"
                    onClick={() => setTripType('roundtrip')}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${tripType === 'roundtrip' ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30' : 'bg-white/5 text-white/60 hover:bg-white/10'}`}
                >
                    Round Trip
                </button>
                <button
                    type="button"
                    onClick={() => setTripType('oneway')}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${tripType === 'oneway' ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30' : 'bg-white/5 text-white/60 hover:bg-white/10'}`}
                >
                    One Way
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                {/* Origin */}
                <div className="md:col-span-3 relative group">
                    <label className="block text-xs uppercase tracking-wider text-white/50 mb-1 ml-1">From</label>
                    <div className="relative">
                        <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-white/50 w-5 h-5 pointer-events-none group-focus-within:text-blue-400 transition-colors" />
                        <input
                            type="text"
                            className="w-full bg-black/20 border border-white/10 rounded-xl py-4 pl-12 pr-4 text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-blue-500/50 backdrop-blur-sm transition-all text-lg font-medium uppercase"
                            placeholder="LAX"
                            value={origin}
                            onChange={(e) => { setOrigin(e.target.value); setShowOriginSuggestions(true); }}
                            onFocus={() => setShowOriginSuggestions(true)}
                            onBlur={() => setTimeout(() => setShowOriginSuggestions(false), 200)} // Delay for click
                        />
                        {/* Suggestions */}
                        {showOriginSuggestions && originSuggestions.length > 0 && (
                            <div className="absolute top-full left-0 right-0 mt-2 bg-[#1a1a1a] border border-white/10 rounded-xl shadow-2xl overflow-hidden z-50 max-h-60 overflow-y-auto">
                                {originSuggestions.map(a => (
                                    <button
                                        type="button"
                                        key={a.code}
                                        className="w-full text-left px-4 py-3 hover:bg-white/10 flex items-center justify-between group/item"
                                        onClick={() => selectAirport(a, 'origin')}
                                    >
                                        <div>
                                            <span className="font-bold text-white block">{a.code}</span>
                                            <span className="text-xs text-white/50">{a.name}</span>
                                        </div>
                                        <span className="text-sm text-white/30 group-hover/item:text-white transition-colors">{a.city}</span>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                <div className="md:col-span-1 flex items-center justify-center pt-6">
                    <div className="p-2 rounded-full bg-white/5 border border-white/10 text-white/50">
                        <ArrowRightLeft className="w-4 h-4" />
                    </div>
                </div>

                {/* Destination */}
                <div className="md:col-span-3 relative group">
                    <label className="block text-xs uppercase tracking-wider text-white/50 mb-1 ml-1">To</label>
                    <div className="relative">
                        <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-white/50 w-5 h-5 pointer-events-none group-focus-within:text-purple-400 transition-colors" />
                        <input
                            type="text"
                            className="w-full bg-black/20 border border-white/10 rounded-xl py-4 pl-12 pr-4 text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-purple-500/50 backdrop-blur-sm transition-all text-lg font-medium uppercase"
                            placeholder="JFK"
                            value={destination}
                            onChange={(e) => { setDestination(e.target.value); setShowDestSuggestions(true); }}
                            onFocus={() => setShowDestSuggestions(true)}
                            onBlur={() => setTimeout(() => setShowDestSuggestions(false), 200)}
                        />
                        {showDestSuggestions && destSuggestions.length > 0 && (
                            <div className="absolute top-full left-0 right-0 mt-2 bg-[#1a1a1a] border border-white/10 rounded-xl shadow-2xl overflow-hidden z-50 max-h-60 overflow-y-auto">
                                {destSuggestions.map(a => (
                                    <button
                                        type="button"
                                        key={a.code}
                                        className="w-full text-left px-4 py-3 hover:bg-white/10 flex items-center justify-between group/item"
                                        onClick={() => selectAirport(a, 'dest')}
                                    >
                                        <div>
                                            <span className="font-bold text-white block">{a.code}</span>
                                            <span className="text-xs text-white/50">{a.name}</span>
                                        </div>
                                        <span className="text-sm text-white/30 group-hover/item:text-white transition-colors">{a.city}</span>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Dates */}
                <div className="md:col-span-4 relative group">
                    <label className="block text-xs uppercase tracking-wider text-white/50 mb-1 ml-1">Dates</label>
                    <div className="flex gap-3">
                        <div className="relative flex-1">
                            <input
                                type="date"
                                className="w-full bg-black/20 border border-white/10 rounded-xl py-4 px-4 text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-blue-500/50 backdrop-blur-sm transition-all text-sm font-medium [color-scheme:dark]"
                                value={departureDate}
                                onChange={(e) => setDepartureDate(e.target.value)}
                                min={new Date().toISOString().split('T')[0]}
                            />
                        </div>
                        {tripType === 'roundtrip' && (
                            <div className="relative flex-1">
                                <input
                                    type="date"
                                    className="w-full bg-black/20 border border-white/10 rounded-xl py-4 px-4 text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-purple-500/50 backdrop-blur-sm transition-all text-sm font-medium [color-scheme:dark]"
                                    value={returnDate}
                                    onChange={(e) => setReturnDate(e.target.value)}
                                    min={departureDate || new Date().toISOString().split('T')[0]}
                                />
                            </div>
                        )}
                    </div>
                </div>

                {/* Passengers */}
                <div className="md:col-span-1 relative group">
                    <label className="block text-xs uppercase tracking-wider text-white/50 mb-1 ml-1">Passengers</label>
                    <div className="relative">
                        <Users className="absolute left-4 top-1/2 -translate-y-1/2 text-white/50 w-5 h-5 pointer-events-none" />
                        <select
                            className="w-full bg-black/20 border border-white/10 rounded-xl py-4 pl-12 pr-4 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 backdrop-blur-sm transition-all text-lg font-medium appearance-none"
                            value={passengers}
                            onChange={(e) => setPassengers(parseInt(e.target.value))}
                        >
                            {[1, 2, 3, 4, 5, 6].map(n => <option key={n} value={n} className="bg-gray-900">{n} Adult{n > 1 ? 's' : ''}</option>)}
                        </select>
                    </div>
                </div>
            </div>

            {/* Submit */}
            <div className="mt-8 flex justify-center">
                <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full md:w-auto px-12 py-4 bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 hover:from-blue-500 hover:to-pink-500 text-white font-bold rounded-2xl shadow-xl shadow-purple-900/40 transform hover:scale-[1.02] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3 text-lg"
                >
                    {isLoading ? <Loader2 className="animate-spin w-6 h-6" /> : <Search className="w-6 h-6" />}
                    {isLoading ? 'Searching Best Deals...' : 'Find Cheap Flights'}
                </button>
            </div>
        </form>
    );
}
