import { Flight } from './types';

export function parseISO8601Duration(durationString: string | undefined): number {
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

export function calculateValueScore(flight: Flight): number {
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

    const score = (totalPrice * priceWeight) +
        (totalDurationMinutes * durationWeight) +
        (totalStops * stopsWeight);

    return score;
}

export function getDateRange(dateStr: string, range: number): string[] {
    const dates = [];
    const startDate = new Date(dateStr);
    for (let i = -range; i <= range; i++) {
        const newDate = new Date(startDate);
        newDate.setDate(startDate.getDate() + i);
        dates.push(newDate.toISOString().split('T')[0]);
    }
    return dates;
}
