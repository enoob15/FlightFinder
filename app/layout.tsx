import type { Metadata } from "next";
import Script from "next/script";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "FlightFinder - Find the Best Flight Deals",
  description: "Search and compare flight prices across multiple airlines. Find the cheapest flights for your next trip.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
        <Script 
          id="pinpoint-flightfinder"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              // Pinpoint Analytics for FlightFinder
              (function() {
                const config = {
                  projectId: "flightfinder-b51",
                  endpoint: "https://pinpoint-dashboard-rho.vercel.app/api/ingest",
                  enableFeedback: true,
                  enableErrorTracking: true,
                  enableRageClicks: true,
                  enableDeadClicks: true,
                  position: "bottom-right",
                  color: "#0ea5e9"
                };
                
                // Simple analytics tracking
                window.PinpointTracker = {
                  config: config,
                  
                  track: function(event, data = {}) {
                    const payload = {
                      projectId: config.projectId,
                      event: event,
                      data: data,
                      timestamp: new Date().toISOString(),
                      url: window.location.href,
                      userAgent: navigator.userAgent,
                      viewport: {
                        width: window.innerWidth,
                        height: window.innerHeight
                      }
                    };
                    
                    fetch(config.endpoint, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify(payload)
                    }).catch(console.warn);
                  },
                  
                  trackPageView: function() {
                    this.track('page_view', { 
                      title: document.title,
                      referrer: document.referrer 
                    });
                  },
                  
                  trackFlightSearch: function(searchData) {
                    this.track('flight_search', searchData);
                  },
                  
                  trackBookingFlow: function(step, data) {
                    this.track('booking_flow', { step, ...data });
                  },
                  
                  trackPriceComparison: function(comparisonData) {
                    this.track('price_comparison', comparisonData);
                  },
                  
                  trackError: function(error) {
                    this.track('error', {
                      message: error.message || error,
                      stack: error.stack || 'no stack',
                      line: error.lineno || 0,
                      column: error.colno || 0
                    });
                  }
                };
                
                // Auto-track page view
                document.addEventListener('DOMContentLoaded', function() {
                  window.PinpointTracker.trackPageView();
                });
                
                // Auto-track errors
                window.addEventListener('error', function(e) {
                  window.PinpointTracker.trackError(e.error || e);
                });
                
                console.log('Pinpoint Analytics initialized for FlightFinder');
              })();
            `,
          }}
        />
      </body>
    </html>
  );
}
