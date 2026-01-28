import { NextResponse } from 'next/server';

export async function GET() {
    const providers = [];
    if (process.env.AMADEUS_CLIENT_ID) providers.push('Amadeus');
    if (process.env.TRAVELPAYOUTS_TOKEN) providers.push('Travelpayouts');

    return NextResponse.json({
        status: 'healthy',
        providers: providers.map(p => ({ name: p, enabled: true })),
        timestamp: new Date().toISOString()
    });
}
