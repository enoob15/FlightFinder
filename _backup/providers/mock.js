// Mock flight data provider for demonstration
// This simulates real flight data when no API keys are configured

class MockProvider {
    constructor() {
        this.name = 'MockProvider';
        this.airlines = [
            { code: 'AA', name: 'American Airlines' },
            { code: 'UA', name: 'United Airlines' },
            { code: 'DL', name: 'Delta Air Lines' },
            { code: 'SW', name: 'Southwest Airlines' },
            { code: 'B6', name: 'JetBlue Airways' },
            { code: 'AS', name: 'Alaska Airlines' },
            { code: 'F9', name: 'Frontier Airlines' },
            { code: 'NK', name: 'Spirit Airlines' },
            { code: 'BA', name: 'British Airways' },
            { code: 'LH', name: 'Lufthansa' },
            { code: 'AF', name: 'Air France' },
            { code: 'EK', name: 'Emirates' }
        ];

        this.airports = [
            { code: 'JFK', name: 'John F. Kennedy International', city: 'New York', country: 'USA' },
            { code: 'LAX', name: 'Los Angeles International', city: 'Los Angeles', country: 'USA' },
            { code: 'ORD', name: "O'Hare International", city: 'Chicago', country: 'USA' },
            { code: 'DFW', name: 'Dallas/Fort Worth International', city: 'Dallas', country: 'USA' },
            { code: 'ATL', name: 'Hartsfield-Jackson Atlanta International', city: 'Atlanta', country: 'USA' },
            { code: 'SFO', name: 'San Francisco International', city: 'San Francisco', country: 'USA' },
            { code: 'MIA', name: 'Miami International', city: 'Miami', country: 'USA' },
            { code: 'SEA', name: 'Seattle-Tacoma International', city: 'Seattle', country: 'USA' },
            { code: 'BOS', name: 'Logan International', city: 'Boston', country: 'USA' },
            { code: 'DEN', name: 'Denver International', city: 'Denver', country: 'USA' },
            { code: 'LHR', name: 'Heathrow', city: 'London', country: 'UK' },
            { code: 'CDG', name: 'Charles de Gaulle', city: 'Paris', country: 'France' },
            { code: 'FRA', name: 'Frankfurt Airport', city: 'Frankfurt', country: 'Germany' },
            { code: 'AMS', name: 'Schiphol', city: 'Amsterdam', country: 'Netherlands' },
            { code: 'DXB', name: 'Dubai International', city: 'Dubai', country: 'UAE' },
            { code: 'SIN', name: 'Changi Airport', city: 'Singapore', country: 'Singapore' },
            { code: 'HND', name: 'Haneda Airport', city: 'Tokyo', country: 'Japan' },
            { code: 'NRT', name: 'Narita International', city: 'Tokyo', country: 'Japan' },
            { code: 'MCO', name: 'Orlando International', city: 'Orlando', country: 'USA' },
            { code: 'TPA', name: 'Tampa International', city: 'Tampa', country: 'USA' }
        ];
    }

    async searchAirports(query) {
        const q = query.toLowerCase();
        return this.airports.filter(airport =>
            airport.code.toLowerCase().includes(q) ||
            airport.name.toLowerCase().includes(q) ||
            airport.city.toLowerCase().includes(q)
        ).slice(0, 10);
    }

    async searchFlights(params) {
        // Simulate network delay
        await new Promise(resolve => setTimeout(resolve, 500 + Math.random() * 500));

        const flights = [];
        const numFlights = 8 + Math.floor(Math.random() * 12); // 8-20 flights

        for (let i = 0; i < numFlights; i++) {
            flights.push(this.generateFlight(params, i));
        }

        return flights.sort((a, b) => a.price.total - b.price.total);
    }

    generateFlight(params, index) {
        const airline = this.airlines[Math.floor(Math.random() * this.airlines.length)];
        const isNonstop = Math.random() > 0.4;
        const stops = isNonstop ? 0 : (Math.random() > 0.6 ? 2 : 1);

        // Generate realistic departure times
        const depHour = 6 + Math.floor(Math.random() * 16); // 6am to 10pm
        const depMinute = [0, 15, 30, 45][Math.floor(Math.random() * 4)];

        // Calculate duration based on a rough distance estimate
        const baseDuration = 120 + Math.floor(Math.random() * 300); // 2-7 hours base
        const stopDuration = stops * (60 + Math.floor(Math.random() * 90)); // 1-2.5 hours per stop
        const totalDuration = baseDuration + stopDuration;

        // Generate price - budget carriers cheaper, more stops = cheaper
        let basePrice = 150 + Math.floor(Math.random() * 400);
        if (['NK', 'F9', 'SW'].includes(airline.code)) basePrice *= 0.7; // Budget carriers
        if (['BA', 'LH', 'EK'].includes(airline.code)) basePrice *= 1.3; // Premium carriers
        if (stops === 0) basePrice *= 1.2; // Nonstop premium
        if (stops === 2) basePrice *= 0.85; // Multi-stop discount

        // Round trip approximately doubles the price with slight discount
        const isRoundTrip = !!params.returnDate;
        if (isRoundTrip) basePrice *= 1.85;

        basePrice = Math.round(basePrice);

        const departureDate = new Date(params.departureDate);
        departureDate.setHours(depHour, depMinute, 0, 0);

        const arrivalDate = new Date(departureDate.getTime() + totalDuration * 60000);

        const outbound = this.generateItinerary(
            params.origin,
            params.destination,
            departureDate,
            totalDuration,
            stops,
            airline
        );

        let returnFlight = null;
        if (isRoundTrip) {
            const returnDepHour = 6 + Math.floor(Math.random() * 16);
            const returnDepMinute = [0, 15, 30, 45][Math.floor(Math.random() * 4)];
            const returnDate = new Date(params.returnDate);
            returnDate.setHours(returnDepHour, returnDepMinute, 0, 0);

            const returnDuration = baseDuration + (Math.random() > 0.5 ? stops : (stops > 0 ? stops - 1 : 0)) * 75;

            returnFlight = this.generateItinerary(
                params.destination,
                params.origin,
                returnDate,
                returnDuration,
                stops,
                airline
            );
        }

        const taxes = Math.round(basePrice * 0.15);

        return {
            id: `MOCK-${Date.now()}-${index}`,
            provider: this.name,
            outbound,
            return: returnFlight,
            price: {
                total: basePrice + taxes,
                currency: 'USD',
                breakdown: {
                    base: basePrice,
                    fees: Math.round(basePrice * 0.05),
                    taxes: taxes
                }
            },
            seatsRemaining: Math.floor(Math.random() * 9) + 1,
            lastTicketingDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            validatingAirline: airline.name,
            bookingClass: ['Y', 'B', 'M', 'H', 'K', 'L'][Math.floor(Math.random() * 6)]
        };
    }

    generateItinerary(origin, destination, departureTime, totalDuration, stops, airline) {
        const segments = [];
        const connectingAirports = ['ORD', 'DFW', 'ATL', 'DEN', 'CLT', 'PHX', 'IAH'];

        if (stops === 0) {
            // Nonstop flight
            const arrivalTime = new Date(departureTime.getTime() + totalDuration * 60000);
            segments.push({
                departure: {
                    airport: origin,
                    terminal: ['A', 'B', 'C', '1', '2', '3'][Math.floor(Math.random() * 6)],
                    time: departureTime.toISOString()
                },
                arrival: {
                    airport: destination,
                    terminal: ['A', 'B', 'C', '1', '2', '3'][Math.floor(Math.random() * 6)],
                    time: arrivalTime.toISOString()
                },
                airline: {
                    code: airline.code,
                    name: airline.name
                },
                flightNumber: `${airline.code}${1000 + Math.floor(Math.random() * 9000)}`,
                aircraft: ['737', '320', '321', '777', '787', 'A350'][Math.floor(Math.random() * 6)],
                duration: this.formatDuration(totalDuration),
                cabinClass: 'ECONOMY'
            });
        } else {
            // Connecting flights
            const flightDuration = Math.floor(totalDuration / (stops + 1));
            const layoverDuration = 60 + Math.floor(Math.random() * 90);

            let currentTime = new Date(departureTime);
            let currentOrigin = origin;

            for (let i = 0; i <= stops; i++) {
                const isLastSegment = i === stops;
                const segmentDest = isLastSegment ? destination : connectingAirports[Math.floor(Math.random() * connectingAirports.length)];
                const arrivalTime = new Date(currentTime.getTime() + flightDuration * 60000);

                segments.push({
                    departure: {
                        airport: currentOrigin,
                        terminal: ['A', 'B', 'C', '1', '2', '3'][Math.floor(Math.random() * 6)],
                        time: currentTime.toISOString()
                    },
                    arrival: {
                        airport: segmentDest,
                        terminal: ['A', 'B', 'C', '1', '2', '3'][Math.floor(Math.random() * 6)],
                        time: arrivalTime.toISOString()
                    },
                    airline: {
                        code: airline.code,
                        name: airline.name
                    },
                    flightNumber: `${airline.code}${1000 + Math.floor(Math.random() * 9000)}`,
                    aircraft: ['737', '320', '321', '777', '787'][Math.floor(Math.random() * 5)],
                    duration: this.formatDuration(flightDuration),
                    cabinClass: 'ECONOMY'
                });

                if (!isLastSegment) {
                    currentTime = new Date(arrivalTime.getTime() + layoverDuration * 60000);
                    currentOrigin = segmentDest;
                }
            }
        }

        return {
            duration: this.formatDuration(totalDuration),
            stops,
            segments
        };
    }

    formatDuration(minutes) {
        const hours = Math.floor(minutes / 60);
        const mins = minutes % 60;
        return `PT${hours}H${mins}M`;
    }
}

module.exports = MockProvider;
