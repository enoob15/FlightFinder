import Amadeus from 'amadeus';
import { Airport, Flight, SearchParams } from '../types';

export class AmadeusProvider {
    name: string;
    client: any;

    constructor() {
        this.name = 'Amadeus';
        this.client = new Amadeus({
            clientId: process.env.AMADEUS_CLIENT_ID,
            clientSecret: process.env.AMADEUS_CLIENT_SECRET,
            hostname: process.env.NODE_ENV === 'production' ? 'production' : 'test'
        });
    }

    async searchAirports(query: string): Promise<Airport[]> {
        try {
            const response = await this.client.referenceData.locations.get({
                keyword: query,
                subType: Amadeus.location.any
            });

            return response.data.slice(0, 10).map((location: any) => ({
                code: location.iataCode,
                name: location.name,
                city: location.address?.cityName || location.name,
                country: location.address?.countryName || '',
                type: location.subType
            }));
        } catch (err: any) {
            const errorMsg = err?.response?.result?.errors?.[0]?.detail
                || err?.description
                || (typeof err === 'object' ? JSON.stringify(err) : err);
            console.error('Amadeus airport search error:', errorMsg);
            return [];
        }
    }

    async getAirportCoordinates(iataCode: string): Promise<{ latitude: number; longitude: number } | null> {
        try {
            const response = await this.client.referenceData.location(iataCode).get();
            const { latitude, longitude } = response.data.geoCode;
            return { latitude, longitude };
        } catch (err: any) {
            console.error(`Amadeus coordinates error for ${iataCode}:`, err.description || err);
            return null;
        }
    }

    async findNearbyAirports(iataCode: string): Promise<string[]> {
        const coordinates = await this.getAirportCoordinates(iataCode);
        if (!coordinates) {
            return [iataCode];
        }

        try {
            const response = await this.client.referenceData.locations.airports.get({
                latitude: coordinates.latitude,
                longitude: coordinates.longitude,
                radius: 150,
                'page[limit]': 5,
                sort: 'RELEVANCE'
            });

            const nearbyCodes = response.data.map((airport: any) => airport.iataCode);
            const allCodes = new Set([iataCode, ...nearbyCodes]);

            return Array.from(allCodes as Set<string>);
        } catch (err: any) {
            console.error(`Amadeus nearby search error for ${iataCode}:`, err.description || err);
            return [iataCode];
        }
    }

    async searchFlights(params: SearchParams): Promise<Flight[]> {
        try {
            const searchParams: any = {
                originLocationCode: params.origin,
                destinationLocationCode: params.destination,
                departureDate: params.departureDate,
                adults: params.passengers.adults || 1,
                children: params.passengers.children || 0,
                infants: params.passengers.infants || 0,
                travelClass: params.cabinClass || 'ECONOMY',
                currencyCode: 'USD',
                max: 50
            };

            if (params.returnDate) {
                searchParams.returnDate = params.returnDate;
            }

            const response = await this.client.shopping.flightOffersSearch.get(searchParams);

            if (!response.data || response.data.length === 0) {
                return [];
            }

            const carriers = response.result.dictionaries?.carriers || {};

            return response.data.map((offer: any) => this.transformOffer(offer, carriers, params));
        } catch (err: any) {
            const errorMsg = err?.response?.result?.errors?.[0]?.detail
                || err?.description
                || (typeof err === 'object' ? JSON.stringify(err) : err);
            console.error('Amadeus flight search error:', errorMsg);
            throw new Error(`Amadeus: ${errorMsg}`);
        }
    }

    transformOffer(offer: any, carriers: any, params: SearchParams): Flight {
        const outboundItinerary = offer.itineraries[0];
        const returnItinerary = offer.itineraries[1] || null;

        const transformItinerary = (itinerary: any) => {
            const segments = itinerary.segments.map((segment: any) => ({
                departure: {
                    airport: segment.departure.iataCode,
                    terminal: segment.departure.terminal || null,
                    time: segment.departure.at
                },
                arrival: {
                    airport: segment.arrival.iataCode,
                    terminal: segment.arrival.terminal || null,
                    time: segment.arrival.at
                },
                airline: {
                    code: segment.carrierCode,
                    name: carriers[segment.carrierCode] || segment.carrierCode
                },
                flightNumber: `${segment.carrierCode}${segment.number}`,
                aircraft: segment.aircraft?.code || 'Unknown',
                duration: segment.duration,
                cabinClass: offer.travelerPricings[0]?.fareDetailsBySegment?.find(
                    (f: any) => f.segmentId === segment.id
                )?.cabin || params.cabinClass
            }));

            return {
                duration: itinerary.duration,
                stops: segments.length - 1,
                segments
            };
        };

        const price = offer.price;

        return {
            id: offer.id,
            provider: this.name,
            outbound: transformItinerary(outboundItinerary),
            return: returnItinerary ? transformItinerary(returnItinerary) : null,
            price: {
                total: parseFloat(price.grandTotal || price.total),
                currency: price.currency,
                breakdown: {
                    base: parseFloat(price.base),
                    fees: price.fees?.reduce((sum: number, fee: any) => sum + parseFloat(fee.amount), 0) || 0,
                    taxes: parseFloat(price.grandTotal) - parseFloat(price.base)
                }
            },
            seatsRemaining: offer.numberOfBookableSeats || null,
            lastTicketingDate: offer.lastTicketingDate || null,
            validatingAirline: carriers[offer.validatingAirlineCodes?.[0]] || null,
            bookingClass: offer.travelerPricings[0]?.fareDetailsBySegment?.[0]?.class || null
        };
    }
}
