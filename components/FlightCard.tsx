import { Flight } from '@/lib/types';
import { Plane, Clock, ArrowRight, Check } from 'lucide-react';

interface FlightCardProps {
    flight: Flight;
}

export default function FlightCard({ flight }: FlightCardProps) {
    const formatTime = (isoString: string) => {
        return new Date(isoString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    const formatDate = (isoString: string) => {
        return new Date(isoString).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
    };

    const getAirlineLogo = (code: string) => {
        // Simple placeholder or use a CDN like avs.io logos if available
        return `https://pics.avs.io/200/200/${code}.png`;
    };

    return (
        <div className="group relative bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-6 hover:bg-white/10 transition-all duration-300 hover:scale-[1.01] hover:shadow-xl hover:shadow-blue-500/10 mb-4">
            <div className="flex flex-col md:flex-row justify-between gap-6">

                {/* Flight Info */}
                <div className="flex-1 space-y-6">
                    {/* Outbound */}
                    <div className="flex flex-col sm:flex-row gap-4 items-center sm:items-start text-white/90">
                        <img
                            src={getAirlineLogo(flight.outbound.segments[0].airline.code)}
                            alt={flight.outbound.segments[0].airline.name}
                            className="w-12 h-12 rounded-full bg-white p-1 object-contain"
                        />
                        <div className="flex-1 w-full">
                            <div className="flex justify-between items-center mb-1">
                                <span className="text-sm font-medium text-blue-300">{formatDate(flight.outbound.segments[0].departure.time)}</span>
                                <span className="text-xs text-white/50">{flight.outbound.duration}</span>
                            </div>
                            <div className="flex items-center gap-4 justify-between">
                                <div className="text-center">
                                    <div className="text-2xl font-bold">{formatTime(flight.outbound.segments[0].departure.time)}</div>
                                    <div className="text-sm text-white/50">{flight.outbound.segments[0].departure.airport}</div>
                                </div>
                                <div className="flex-1 flex flex-col items-center px-4">
                                    <div className="w-full h-[2px] bg-gradient-to-r from-transparent via-white/20 to-transparent relative">
                                        <Plane className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 text-blue-400 rotate-90" />
                                    </div>
                                    <span className="text-xs text-white/40 mt-1">
                                        {flight.outbound.stops === 0 ? 'Direct' : `${flight.outbound.stops} Stop${flight.outbound.stops > 1 ? 's' : ''}`}
                                    </span>
                                </div>
                                <div className="text-center">
                                    <div className="text-2xl font-bold">{formatTime(flight.outbound.segments[flight.outbound.segments.length - 1].arrival.time)}</div>
                                    <div className="text-sm text-white/50">{flight.outbound.segments[flight.outbound.segments.length - 1].arrival.airport}</div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Return (if exists) */}
                    {flight.return && (
                        <div className="flex flex-col sm:flex-row gap-4 items-center sm:items-start text-white/90 pt-4 border-t border-white/5">
                            <img
                                src={getAirlineLogo(flight.return.segments[0].airline.code)}
                                alt={flight.return.segments[0].airline.name}
                                className="w-12 h-12 rounded-full bg-white p-1 object-contain"
                            />
                            <div className="flex-1 w-full">
                                <div className="flex justify-between items-center mb-1">
                                    <span className="text-sm font-medium text-purple-300">{formatDate(flight.return.segments[0].departure.time)}</span>
                                    <span className="text-xs text-white/50">{flight.return.duration}</span>
                                </div>
                                <div className="flex items-center gap-4 justify-between">
                                    <div className="text-center">
                                        <div className="text-lg font-bold">{formatTime(flight.return.segments[0].departure.time)}</div>
                                        <div className="text-sm text-white/50">{flight.return.segments[0].departure.airport}</div>
                                    </div>
                                    <div className="flex-1 flex flex-col items-center px-4">
                                        <div className="w-full h-[2px] bg-gradient-to-r from-transparent via-white/20 to-transparent relative">
                                            <Plane className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3 text-purple-400 -rotate-90" />
                                        </div>
                                        <span className="text-xs text-white/40 mt-1">
                                            {flight.return.stops === 0 ? 'Direct' : `${flight.return.stops} Stop${flight.return.stops > 1 ? 's' : ''}`}
                                        </span>
                                    </div>
                                    <div className="text-center">
                                        <div className="text-lg font-bold">{formatTime(flight.return.segments[flight.return.segments.length - 1].arrival.time)}</div>
                                        <div className="text-sm text-white/50">{flight.return.segments[flight.return.segments.length - 1].arrival.airport}</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Price & Action */}
                <div className="flex flex-col justify-center items-end min-w-[140px] border-l border-white/5 pl-6 gap-2">
                    <div className="text-sm text-white/50">Total Price</div>
                    <div className="text-3xl font-bold text-white tracking-tight">
                        {new Intl.NumberFormat('en-US', { style: 'currency', currency: flight.price.currency }).format(flight.price.total)}
                    </div>
                    {flight.bookingLink ? (
                        <a
                            href={flight.bookingLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-2 w-full py-3 px-6 bg-gradient-to-tr from-blue-600 to-purple-600 rounded-xl font-semibold text-white text-center hover:from-blue-500 hover:to-purple-500 transition-all shadow-lg shadow-blue-900/40 flex items-center justify-center gap-2"
                        >
                            Book Now <ArrowRight size={16} />
                        </a>
                    ) : (
                        <button disabled className="mt-2 w-full py-3 px-6 bg-white/10 rounded-xl font-semibold text-white/50 cursor-not-allowed">
                            Unavailable
                        </button>
                    )}
                    <div className="text-xs text-white/30 text-center w-full mt-2">
                        via {flight.provider}
                    </div>
                </div>
            </div>
        </div>
    );
}
