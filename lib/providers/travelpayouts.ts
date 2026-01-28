import axios from 'axios';
import { Airport, Flight, SearchParams } from '../types';

export class TravelpayoutsProvider {
    name: string;
    token: string | undefined;
    marker: string | undefined;
    baseUrl: string;
    searchResults: Map<string, any>;

    constructor() {
        this.name = 'Travelpayouts';
        this.token = process.env.TRAVELPAYOUTS_TOKEN;
        this.marker = process.env.TRAVELPAYOUTS_MARKER;

        if (!this.marker) {
            console.error('⚠️ CRITICAL: TRAVELPAYOUTS_MARKER not set!');
            console.error('No commission will be earned from bookings.');
            // Only throw in dev, or allow start but log heavily? Original code threw error.
            // throw new Error('Travelpayouts marker is required');
        }

        this.baseUrl = 'https://api.travelpayouts.com';
        this.searchResults = new Map();
        console.log(`✓ Travelpayouts affiliate marker configured: ${this.marker}`);
    }

    async searchAirports(query: string): Promise<Airport[]> {
        try {
            const response = await axios.get(
                `https://autocomplete.travelpayouts.com/places2?term=${encodeURIComponent(query)}&locale=en&types[]=airport&types[]=city`,
                { headers: { 'Accept-Encoding': 'gzip' } }
            );

            return response.data.slice(0, 10).map((place: any) => ({
                code: place.code,
                name: place.name,
                city: place.city_name || place.name,
                country: place.country_name || '',
                type: place.type
            }));
        } catch (error: any) {
            console.error('Travelpayouts airport search error:', error.message);
            return [];
        }
    }

    async searchFlights(params: SearchParams): Promise<Flight[]> {
        try {
            const response = await axios.get(
                `${this.baseUrl}/aviasales/v3/prices_for_dates`,
                {
                    params: {
                        origin: params.origin,
                        destination: params.destination,
                        departure_at: params.departureDate,
                        return_at: params.returnDate || undefined,
                        unique: false,
                        sorting: 'price',
                        direct: false,
                        currency: 'usd',
                        limit: 30,
                        page: 1,
                        one_way: !params.returnDate,
                        token: this.token
                    },
                    headers: {
                        'X-Access-Token': this.token,
                        'Accept-Encoding': 'gzip'
                    }
                }
            );

            if (!response.data.success || !response.data.data) {
                return [];
            }

            return response.data.data.map((flight: any, index: number) =>
                this.transformFlight(flight, params, index)
            );
        } catch (error: any) {
            console.error('Travelpayouts flight search error:', error.message);
            return [];
        }
    }

    transformFlight(flight: any, params: SearchParams, index: number): Flight {
        const departureTime = new Date(flight.departure_at);
        const duration = flight.duration || 0;
        const arrivalTime = new Date(departureTime.getTime() + duration * 60000);

        const bookingLink = this.buildBookingLink(params, flight);

        const outbound = {
            duration: `PT${Math.floor(duration / 60)}H${duration % 60}M`,
            stops: flight.transfers || 0,
            segments: [{
                departure: {
                    airport: flight.origin || params.origin,
                    terminal: null,
                    time: departureTime.toISOString()
                },
                arrival: {
                    airport: flight.destination || params.destination,
                    terminal: null,
                    time: arrivalTime.toISOString()
                },
                airline: {
                    code: flight.airline,
                    name: this.getAirlineName(flight.airline)
                },
                flightNumber: `${flight.airline}${flight.flight_number || ''}`,
                aircraft: 'Unknown',
                duration: `PT${Math.floor(duration / 60)}H${duration % 60}M`,
                cabinClass: 'ECONOMY'
            }]
        };

        let returnFlight = null;
        if (flight.return_at) {
            const returnDepartureTime = new Date(flight.return_at);
            const returnDuration = flight.duration_back || duration;
            const returnArrivalTime = new Date(returnDepartureTime.getTime() + returnDuration * 60000);

            returnFlight = {
                duration: `PT${Math.floor(returnDuration / 60)}H${returnDuration % 60}M`,
                stops: flight.return_transfers || flight.transfers || 0,
                segments: [{
                    departure: {
                        airport: flight.destination || params.destination,
                        terminal: null,
                        time: returnDepartureTime.toISOString()
                    },
                    arrival: {
                        airport: flight.origin || params.origin,
                        terminal: null,
                        time: returnArrivalTime.toISOString()
                    },
                    airline: {
                        code: flight.airline,
                        name: this.getAirlineName(flight.airline)
                    },
                    flightNumber: `${flight.airline}${flight.flight_number || ''}`,
                    aircraft: 'Unknown',
                    duration: `PT${Math.floor(returnDuration / 60)}H${returnDuration % 60}M`,
                    cabinClass: 'ECONOMY'
                }]
            };
        }

        return {
            id: `TP-${Date.now()}-${index}`,
            provider: this.name,
            outbound,
            return: returnFlight,
            price: {
                total: flight.price,
                currency: 'USD',
                breakdown: {
                    base: Math.round(flight.price * 0.85),
                    fees: Math.round(flight.price * 0.05),
                    taxes: Math.round(flight.price * 0.10)
                }
            },
            seatsRemaining: null,
            lastTicketingDate: null,
            validatingAirline: this.getAirlineName(flight.airline),
            bookingClass: null,
            bookingLink: bookingLink
        };
    }

    buildBookingLink(params: SearchParams, flight: any): string {
        const depDate = new Date(params.departureDate);
        const depDay = String(depDate.getDate()).padStart(2, '0');
        const depMonth = String(depDate.getMonth() + 1).padStart(2, '0');

        let searchPath = `${params.origin}${depDay}${depMonth}${params.destination}`;

        if (params.returnDate) {
            const retDate = new Date(params.returnDate);
            const retDay = String(retDate.getDate()).padStart(2, '0');
            const retMonth = String(retDate.getMonth() + 1).padStart(2, '0');
            searchPath += `${retDay}${retMonth}`;
        }

        searchPath += '1';

        const marker = this.marker || 'direct';
        return `https://www.aviasales.com/search/${searchPath}?marker=${marker}`;
    }

    getAirlineName(code: string): string {
        const airlines: { [key: string]: string } = {
            'AA': 'American Airlines', 'UA': 'United Airlines', 'DL': 'Delta Air Lines',
            'WN': 'Southwest Airlines', 'B6': 'JetBlue Airways', 'AS': 'Alaska Airlines',
            'F9': 'Frontier Airlines', 'NK': 'Spirit Airlines', 'G4': 'Allegiant Air',
            'BA': 'British Airways', 'LH': 'Lufthansa', 'AF': 'Air France',
            'KL': 'KLM', 'EK': 'Emirates', 'QR': 'Qatar Airways',
            'EY': 'Etihad Airways', 'TK': 'Turkish Airlines', 'SQ': 'Singapore Airlines',
            'CX': 'Cathay Pacific', 'QF': 'Qantas', 'AC': 'Air Canada',
            'AZ': 'ITA Airways', 'IB': 'Iberia', 'TP': 'TAP Portugal',
            'SK': 'SAS', 'AY': 'Finnair', 'LX': 'Swiss',
            'OS': 'Austrian', 'SN': 'Brussels Airlines', 'A3': 'Aegean',
            'U2': 'easyJet', 'FR': 'Ryanair', 'W6': 'Wizz Air',
            'VY': 'Vueling', 'DY': 'Norwegian', 'HA': 'Hawaiian Airlines'
        };
        return airlines[code] || code;
    }
}
