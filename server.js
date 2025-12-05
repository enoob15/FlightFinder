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
    providers.push(new TravelpayoutsProvider());
    console.log('✓ Travelpayouts provider enabled');
}

if (providers.length === 0) {
    console.log('⚠ No API keys configured - add credentials to .env file');
}

// Airport search endpoint
app.get('/api/airports', async (req, res) => {
    try {
        const { query } = req.query;
        if (!query || query.length < 2) {
            return res.json([]);
        }

        // Try Amadeus first for real airport data
        const amadeusProvider = providers.find(p => p.name === 'Amadeus');
        if (amadeusProvider) {
            const airports = await amadeusProvider.searchAirports(query);
            return res.json(airports);
        }

        // Fallback to mock airports
        const mockProvider = providers.find(p => p.name === 'MockProvider');
        const airports = await mockProvider.searchAirports(query);
        res.json(airports);
    } catch (error) {
        console.error('Airport search error:', error);
        res.status(500).json({ error: 'Failed to search airports' });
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
        console.error('Flight search error:', error);
        res.status(500).json({
            error: 'Failed to search flights',
            message: error.message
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

app.listen(PORT, () => {
    console.log(`\n🛫 FlightFinder server running on http://localhost:${PORT}`);
    console.log(`   ${providers.length} provider(s) active\n`);
});
