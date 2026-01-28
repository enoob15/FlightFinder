export interface SearchParams {
    origin: string;
    destination: string;
    departureDate: string;
    returnDate?: string;
    passengers: {
        adults: number;
        children: number;
        infants: number;
    };
    cabinClass: string;
    tripType?: 'oneway' | 'roundtrip';
    flexibleDates?: boolean;
    nearbyAirports?: boolean;
    sortBy?: 'value' | 'price';
}

export interface FlightSegment {
    departure: {
        airport: string;
        terminal?: string | null;
        time: string;
    };
    arrival: {
        airport: string;
        terminal?: string | null;
        time: string;
    };
    airline: {
        code: string;
        name: string;
    };
    flightNumber: string;
    aircraft: string;
    duration: string;
    cabinClass: string;
}

export interface Itinerary {
    duration: string;
    stops: number;
    segments: FlightSegment[];
}

export interface Flight {
    id: string;
    provider: string;
    outbound: Itinerary;
    return: Itinerary | null;
    price: {
        total: number;
        currency: string;
        breakdown?: {
            base: number;
            fees: number;
            taxes: number;
        };
    };
    seatsRemaining: number | null;
    lastTicketingDate: string | null;
    validatingAirline: string | null;
    bookingClass: string | null;
    bookingLink?: string;
}

export interface Airport {
    code: string;
    name: string;
    city: string;
    country: string;
    type?: string;
}

export interface ProviderStatus {
    success: boolean;
    count: number;
    errors: string[];
}
