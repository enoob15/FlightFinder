require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

// Import flight providers
const AmadeusProvider = require('./providers/amadeus');
const TravelpayoutsProvider = require('./providers/travelpayouts');

// Helper to parse ISO 8601 duration to minutes
function parseISO8601Duration(durationString) {
    if (!durationString) return 0;

    let totalMinutes = 0;
    const regex = /P(?:(\d+)D)?T(?:(\d+)H)?(?:(\d+)M)?/i;
    const matches = durationString.match(regex);

    if (matches) {
        const days = parseInt(matches[1] || '0', 10);
        const hours = parseInt(matches[2] || '0', 10);
        const minutes = parseInt(matches[3] || '0', 10);

        totalMinutes = (days * 24 * 60) + (hours * 60) + minutes;
    }
    return totalMinutes;
}

// Function to calculate a "value score" for a flight
// Lower score is better
function calculateValueScore(flight) {
    const priceWeight = 1; // Price is the most important
    const durationWeight = 0.1; // Duration is less important than price, but still significant
    const stopsWeight = 10; // Each stop adds a significant penalty

    const totalPrice = flight.price.total;

    let totalDurationMinutes = 0;
    let totalStops = 0;

    if (flight.outbound) {
        totalDurationMinutes += parseISO8601Duration(flight.outbound.duration);
        totalStops += flight.outbound.stops;
    }
    if (flight.return) {
        totalDurationMinutes += parseISO8601Duration(flight.return.duration);
        totalStops += flight.return.stops;
    }

    // A simple heuristic for scoring:
    // Higher price, longer duration, or more stops increase the score.
    // The weights can be tuned.
    const score = (totalPrice * priceWeight) +
                  (totalDurationMinutes * durationWeight) +
                  (totalStops * stopsWeight);

    return score;
}

// Helper to generate a date range
function getDateRange(dateStr, range) {
    const dates = [];
    const startDate = new Date(dateStr);
    for (let i = -range; i <= range; i++) {
        const newDate = new Date(startDate);
        newDate.setDate(startDate.getDate() + i);
        dates.push(newDate.toISOString().split('T')[0]);
    }
    return dates;
}

const app = express();
const PORT = process.env.PORT || 3000;

// Airport caching layer
const airportCache = new Map();
const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours

function getCachedAirports(query) {
    const cached = airportCache.get(query.toLowerCase());
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
        return cached.data;
    }
    return null;
}

function setCachedAirports(query, data) {
    airportCache.set(query.toLowerCase(), {
        data,
        timestamp: Date.now()
    });
}

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Initialize providers
const providers = [];

// Add Amadeus if configured
if (process.env.AMADEUS_CLIENT_ID && process.env.AMADEUS_CLIENT_SECRET) {
    providers.push(new AmadeusProvider());
    console.log('✓ Amadeus provider enabled');
}

// Add Travelpayouts if configured
if (process.env.TRAVELPAYOUTS_TOKEN) {
    try {
        providers.push(new TravelpayoutsProvider());
        console.log('✓ Travelpayouts provider enabled');
    } catch (error) {
        console.error('✗ Travelpayouts provider failed:', error.message);
    }
}

// Validate at least one provider is configured
if (providers.length === 0) {
    console.error('\n❌ FATAL: No flight providers configured!\n');
    console.error('Add API credentials to .env file:');
    console.error('  - AMADEUS_CLIENT_ID and AMADEUS_CLIENT_SECRET');
    console.error('  - TRAVELPAYOUTS_TOKEN\n');
    process.exit(1);
}

// Validate Travelpayouts marker for revenue tracking
const tpProvider = providers.find(p => p.name === 'Travelpayouts');
if (tpProvider) {
    if (!process.env.TRAVELPAYOUTS_MARKER) {
        console.error('⚠️ WARNING: TRAVELPAYOUTS_MARKER not set!');
        console.error('Booking links will not include affiliate tracking.');
        console.error('Set TRAVELPAYOUTS_MARKER=688421 in .env file.\n');
    } else {
        console.log(`✓ Affiliate tracking enabled: marker ${process.env.TRAVELPAYOUTS_MARKER}`);
    }
}

console.log(`✅ ${providers.length} provider(s) validated and ready\n`);

// Airport search endpoint
app.get('/api/airports', async (req, res) => {
    try {
        const { query } = req.query;
        if (!query || query.length < 2) {
            return res.json([]);
        }

        // Check cache first
        const cached = getCachedAirports(query);
        if (cached) {
            console.log(`✓ Cache hit for "${query}"`);
            return res.json(cached);
        }

        // Try Travelpayouts first (unlimited free tier)
        const travelpayoutsProvider = providers.find(p => p.name === 'Travelpayouts');
        if (travelpayoutsProvider) {
            try {
                const airports = await travelpayoutsProvider.searchAirports(query);
                if (airports && airports.length > 0) {
                    setCachedAirports(query, airports);
                    return res.json(airports);
                }
            } catch (tpError) {
                console.log('Travelpayouts airport search failed, trying Amadeus');
            }
        }

        // Fallback to Amadeus
        const amadeusProvider = providers.find(p => p.name === 'Amadeus');
        if (amadeusProvider) {
            const airports = await amadeusProvider.searchAirports(query);
            setCachedAirports(query, airports);
            return res.json(airports);
        }

        res.json([]);
    } catch (error) {
        console.error('Airport search error:', {
            error: error.message,
            query: req.query.query,
            timestamp: new Date().toISOString()
        });

        if (error.message.includes('rate limit')) {
            return res.status(429).json({
                error: 'Rate limit exceeded',
                message: 'Too many requests. Please try again in a few minutes.'
            });
        }

        res.status(500).json({
            error: 'Failed to search airports',
            message: 'An unexpected error occurred. Please try again.'
        });
    }
});

// Flight search endpoint
app.post('/api/flights/search', async (req, res) => {
    try {
        let {
            origin,
            destination,
            departureDate,
            returnDate,
            tripType,
            passengers,
            cabinClass,
            flexibleDates,
            nearbyAirports, // New flag for nearby airport search
            sortBy = 'value'
        } = req.body;

        if (!origin || !destination || !departureDate) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        const baseSearchParams = {
            passengers: passengers || { adults: 1, children: 0, infants: 0 },
            cabinClass: cabinClass || 'ECONOMY'
        };

        console.log(`\n🔍 Searching flights: ${origin.toUpperCase()} → ${destination.toUpperCase()}`);
        console.log(`   Date: ${departureDate}${returnDate ? ` - ${returnDate}` : ' (One-way)'}`);
        if (nearbyAirports) console.log('   Mode: Nearby airports');
        if (flexibleDates && !nearbyAirports) console.log('   Mode: Flexible dates (+/- 3 days)');
        
        // --- Start of Final Search Logic ---

        const searchParamsList = [];
        let originAirports = [origin.toUpperCase()];
        let destinationAirports = [destination.toUpperCase()];

        // Nearby airport search is mutually exclusive with flexible dates for performance
        if (nearbyAirports) {
            flexibleDates = false; // Disable flexible dates if nearby is active
            console.log('   Finding nearby airports...');
            const amadeusProvider = providers.find(p => p.name === 'Amadeus');
            if (amadeusProvider) {
                const [nearbyOrigins, nearbyDests] = await Promise.all([
                    amadeusProvider.findNearbyAirports(origin),
                    amadeusProvider.findNearbyAirports(destination)
                ]);
                originAirports = nearbyOrigins;
                destinationAirports = nearbyDests;
                console.log(`   Origins: ${originAirports.join(', ')}`);
                console.log(`   Destinations: ${destinationAirports.join(', ')}`);
            } else {
                 console.log('   ⚠ Amadeus provider not enabled, cannot search nearby airports.');
            }
        }
        
        const departureDates = flexibleDates ? getDateRange(departureDate, 3) : [departureDate];
        const returnDates = (tripType === 'roundtrip' && returnDate) 
            ? (flexibleDates ? getDateRange(returnDate, 3) : [returnDate]) 
            : [];

        // Build the list of all searches to perform
        originAirports.forEach(o => {
            destinationAirports.forEach(d => {
                // Avoid searching for flights from an airport to itself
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

        let allFlights = [];
        const providerStatus = {};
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
                    } catch (error) {
                        const errorMessage = error.message || 'Unknown error';
                        return { providerName: provider.name, flights: [], success: false, error: errorMessage };
                    }
                })();
                allSearchPromises.push(promise);
            }
        }

        const allResults = await Promise.allSettled(allSearchPromises);

        allResults.forEach(settledResult => {
            if (settledResult.status === 'fulfilled') {
                const result = settledResult.value;
                 if (result.success) {
                    providerStatus[result.providerName].count += result.flights.length;
                    allFlights.push(...result.flights);
                } else {
                    providerStatus[result.name].success = false;
                    if(result.error) providerStatus[result.name].errors.push(result.error);
                }
            } else {
                 console.error('A search promise was rejected:', settledResult.reason);
            }
        });
        
        if (sortBy === 'price') {
            allFlights.sort((a, b) => a.price.total - b.price.total);
            console.log("   Sorting by: Price");
        } else {
            allFlights.sort((a, b) => calculateValueScore(a) - calculateValueScore(b));
            console.log("   Sorting by: Best Value");
        }

        const seen = new Set();
        allFlights = allFlights.filter(flight => {
            const flightDate = flight.outbound.segments[0].departure.time.split('T')[0];
            const key = `${flight.id}-${flight.outbound.segments[0].flightNumber}-${flight.price.total}-${flightDate}`;
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
        });

        console.log(`✓ Found ${allFlights.length} total flights from ${Object.keys(providerStatus).length} providers`);
        
        res.json({
            success: true,
            searchParams: { origin, destination, departureDate, returnDate },
            providers: providerStatus,
            totalResults: allFlights.length,
            flights: allFlights
        });

    } catch (error) {
        console.error('Flight search error:', {
            error: error.message,
            params: req.body,
            timestamp: new Date().toISOString()
        });

        // Categorize errors
        let statusCode = 500;
        let errorType = 'server_error';
        let userMessage = 'An unexpected error occurred. Please try again.';

        if (error.message.includes('rate limit')) {
            statusCode = 429;
            errorType = 'rate_limit';
            userMessage = 'Our flight search providers are temporarily busy. Please try again in a few minutes.';
        } else if (error.message.includes('timeout') || error.message.includes('ECONNREFUSED')) {
            statusCode = 503;
            errorType = 'service_unavailable';
            userMessage = 'Our flight providers are experiencing delays. Please try again in a moment.';
        } else if (error.message.includes('No flights')) {
            statusCode = 200; // Not an error, just no results
            errorType = 'no_availability';
            userMessage = 'No flights found for your search. Try different dates or nearby airports.';
        }

        res.status(statusCode).json({
            success: false,
            error: errorType,
            message: userMessage,
            details: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// Health check
app.get('/api/health', (req, res) => {
    res.json({
        status: 'healthy',
        providers: providers.map(p => ({
            name: p.name,
            enabled: true
        })),
        timestamp: new Date().toISOString()
    });
});

// Serve frontend
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Only listen if not in Vercel serverless environment
if (process.env.NODE_ENV !== 'production' || !process.env.VERCEL) {
    app.listen(PORT, () => {
        console.log(`\n🛫 FlightFinder server running on http://localhost:${PORT}`);
        console.log(`   ${providers.length} provider(s) active\n`);
    });
}

// Export for Vercel serverless
module.exports = app;
