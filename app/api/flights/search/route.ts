import { NextRequest, NextResponse } from 'next/server';
import { AmadeusProvider } from '@/lib/providers/amadeus';
import { TravelpayoutsProvider } from '@/lib/providers/travelpayouts';
import { SearchParams, Flight, ProviderStatus } from '@/lib/types';
import { calculateValueScore, getDateRange } from '@/lib/utils';

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        let {
            origin,
            destination,
            departureDate,
            returnDate,
            tripType,
            passengers,
            cabinClass,
            flexibleDates,
            nearbyAirports,
            sortBy = 'value'
        } = body as SearchParams;

        if (!origin || !destination || !departureDate) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
        }

        const baseSearchParams = {
            passengers: passengers || { adults: 1, children: 0, infants: 0 },
            cabinClass: cabinClass || 'ECONOMY'
        };

        const providers: any[] = [];
        if (process.env.AMADEUS_CLIENT_ID && process.env.AMADEUS_CLIENT_SECRET) {
            providers.push(new AmadeusProvider());
        }
        if (process.env.TRAVELPAYOUTS_TOKEN) {
            providers.push(new TravelpayoutsProvider());
        }

        if (providers.length === 0) {
            console.error('No flight providers configured');
            return NextResponse.json({ error: 'Service configuration error' }, { status: 500 });
        }

        console.log(`\n🔍 Searching flights: ${origin.toUpperCase()} → ${destination.toUpperCase()}`);

        // --- Search Logic ---

        const searchParamsList: any[] = [];
        let originAirports = [origin.toUpperCase()];
        let destinationAirports = [destination.toUpperCase()];

        if (nearbyAirports) {
            flexibleDates = false;
            console.log('   Mode: Nearby airports');
            const amadeusProvider = providers.find(p => p.name === 'Amadeus');
            if (amadeusProvider) {
                const [nearbyOrigins, nearbyDests] = await Promise.all([
                    amadeusProvider.findNearbyAirports(origin),
                    amadeusProvider.findNearbyAirports(destination)
                ]);
                originAirports = nearbyOrigins;
                destinationAirports = nearbyDests;
            }
        } else if (flexibleDates) {
            console.log('   Mode: Flexible dates (+/- 3 days)');
        }

        const departureDates = flexibleDates ? getDateRange(departureDate, 3) : [departureDate];
        const returnDates = (tripType === 'roundtrip' && returnDate)
            ? (flexibleDates ? getDateRange(returnDate, 3) : [returnDate])
            : [];

        originAirports.forEach(o => {
            destinationAirports.forEach(d => {
                if (o === d) return;

                departureDates.forEach(depDate => {
                    if (tripType === 'roundtrip' && returnDates.length > 0) {
                        returnDates.forEach(retDate => {
                            if (new Date(retDate) > new Date(depDate)) {
                                searchParamsList.push({ ...baseSearchParams, origin: o, destination: d, departureDate: depDate, returnDate: retDate });
                            }
                        });
                    } else {
                        searchParamsList.push({ ...baseSearchParams, origin: o, destination: d, departureDate: depDate, returnDate: null });
                    }
                });
            });
        });

        console.log(`   Generated ${searchParamsList.length} unique searches...`);

        let allFlights: Flight[] = [];
        const providerStatus: { [key: string]: ProviderStatus } = {};
        providers.forEach(p => {
            providerStatus[p.name] = { success: true, count: 0, errors: [] };
        });

        const allSearchPromises = [];
        for (const params of searchParamsList) {
            for (const provider of providers) {
                const promise = (async () => {
                    try {
                        const results = await provider.searchFlights(params);
                        return { providerName: provider.name, flights: results, success: true };
                    } catch (error: any) {
                        const errorMessage = error.message || 'Unknown error';
                        return { providerName: provider.name, flights: [], success: false, error: errorMessage };
                    }
                })();
                allSearchPromises.push(promise);
            }
        }

        const allResults = await Promise.allSettled(allSearchPromises);

        allResults.forEach((settledResult: any) => {
            if (settledResult.status === 'fulfilled') {
                const result = settledResult.value;
                if (result.success) {
                    providerStatus[result.providerName].count += result.flights.length;
                    allFlights.push(...result.flights);
                } else {
                    providerStatus[result.providerName].success = false;
                    if (result.error) providerStatus[result.providerName].errors.push(result.error);
                }
            }
        });

        if (sortBy === 'price') {
            allFlights.sort((a, b) => a.price.total - b.price.total);
        } else {
            allFlights.sort((a, b) => calculateValueScore(a) - calculateValueScore(b));
        }

        const seen = new Set();
        allFlights = allFlights.filter(flight => {
            const flightDate = flight.outbound.segments[0].departure.time.split('T')[0];
            const key = `${flight.id}-${flight.outbound.segments[0].flightNumber}-${flight.price.total}-${flightDate}`;
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
        });

        console.log(`✓ Found ${allFlights.length} total flights`);

        return NextResponse.json({
            success: true,
            searchParams: { origin, destination, departureDate, returnDate },
            providers: providerStatus,
            totalResults: allFlights.length,
            flights: allFlights
        });

    } catch (error: any) {
        console.error('Flight search error:', error);

        let statusCode = 500;
        let errorType = 'server_error';
        let userMessage = 'An unexpected error occurred. Please try again.';

        if (error.message?.includes('rate limit')) {
            statusCode = 429;
            errorType = 'rate_limit';
            userMessage = 'Search providers busy. Please try again later.';
        } else if (error.message?.includes('timeout')) {
            statusCode = 503;
            userMessage = 'Search timeout. Please try again.';
        }

        return NextResponse.json({
            success: false,
            error: errorType,
            message: userMessage,
            details: process.env.NODE_ENV === 'development' ? error.message : undefined
        }, { status: statusCode });
    }
}
