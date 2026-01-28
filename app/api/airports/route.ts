import { NextRequest, NextResponse } from 'next/server';
import { AmadeusProvider } from '@/lib/providers/amadeus';
import { TravelpayoutsProvider } from '@/lib/providers/travelpayouts';
import { Airport } from '@/lib/types';

// Simple in-memory cache (Note: this is per-lambda instance and not shared)
const airportCache = new Map<string, { data: Airport[], timestamp: number }>();
const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours

export async function GET(request: NextRequest) {
    const searchParams = request.nextUrl.searchParams;
    const query = searchParams.get('query');

    if (!query || query.length < 2) {
        return NextResponse.json([]);
    }

    const lowerQuery = query.toLowerCase();

    // Check cache
    const cached = airportCache.get(lowerQuery);
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
        return NextResponse.json(cached.data);
    }

    const providers = [];
    if (process.env.AMADEUS_CLIENT_ID && process.env.AMADEUS_CLIENT_SECRET) {
        providers.push(new AmadeusProvider());
    }
    if (process.env.TRAVELPAYOUTS_TOKEN) {
        providers.push(new TravelpayoutsProvider());
    }

    try {
        // Try Travelpayouts first (unlimited free tier)
        const travelpayoutsProvider = providers.find(p => p.name === 'Travelpayouts');
        if (travelpayoutsProvider) {
            try {
                const airports = await travelpayoutsProvider.searchAirports(query);
                if (airports && airports.length > 0) {
                    airportCache.set(lowerQuery, { data: airports, timestamp: Date.now() });
                    return NextResponse.json(airports);
                }
            } catch (err) {
                console.error('Travelpayouts airport search failed:', err);
            }
        }

        // Fallback to Amadeus
        const amadeusProvider = providers.find(p => p.name === 'Amadeus');
        if (amadeusProvider) {
            const airports = await amadeusProvider.searchAirports(query);
            airportCache.set(lowerQuery, { data: airports, timestamp: Date.now() });
            return NextResponse.json(airports);
        }

        return NextResponse.json([]);

    } catch (error: any) {
        console.error('Airport search error:', error);

        if (error.message?.includes('rate limit')) {
            return NextResponse.json(
                { error: 'Rate limit exceeded', message: 'Too many requests. Please try again in a few minutes.' },
                { status: 429 }
            );
        }

        return NextResponse.json(
            { error: 'Failed to search airports', message: 'An unexpected error occurred.' },
            { status: 500 }
        );
    }
}
