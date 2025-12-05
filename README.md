# ✈️ FlightFinder

A multi-provider flight search aggregator that finds the cheapest fares across multiple airline APIs and lets users book directly.

## Features

- 🔍 **Multi-Provider Search** - Aggregates results from Amadeus + Travelpayouts
- 💰 **Cheapest Fares First** - Automatically sorts by price to show best deals
- 🎫 **Direct Booking Links** - Click to book flights at the actual price shown
- ↔️ **One-Way & Round Trip** - Support for both trip types
- 🎯 **Smart Autocomplete** - Airport search with IATA codes
- 📊 **Multiple Sort Options** - Sort by price, duration, or departure time
- 🎨 **Beautiful Modern UI** - Dark theme with smooth animations
- 💵 **Earn Commissions** - Affiliate tracking built-in for Travelpayouts

## Supported Providers

| Provider | Coverage | Free Tier | Booking |
|----------|----------|-----------|---------|
| **Amadeus** | 400+ airlines | 2,000 calls/month | Manual (modal) |
| **Travelpayouts** | 700+ airlines + budget carriers | Unlimited | Direct link ✓ |

## Quick Start

1. **Double-click** `setup.bat` to install dependencies
2. **Configure** `.env` file with your API keys (see below)
3. **Double-click** `start.bat` to run the server
4. **Open** http://localhost:3000

## API Setup

### Amadeus (Flight Search)
1. Sign up at https://developers.amadeus.com
2. Create an app to get Client ID and Secret
3. Add to `.env`:
```
AMADEUS_CLIENT_ID=your_client_id
AMADEUS_CLIENT_SECRET=your_client_secret
```

### Travelpayouts (Flight Search + Booking Links + Commissions)
1. Sign up at https://www.travelpayouts.com
2. Go to Programs → Aviasales → Join Program
3. Go to Tools → API to get your token
4. Find your marker in your dashboard URL (the number after `/`)
5. Add to `.env`:
```
TRAVELPAYOUTS_TOKEN=your_token_here
TRAVELPAYOUTS_MARKER=your_marker_here
```

## How Booking Works

**Travelpayouts flights:** Clicking "Book Now" opens Aviasales with your affiliate link. When users complete a purchase, you earn ~3% commission.

**Amadeus flights:** Shows a modal with flight details and links to the airline's website.

## Tech Stack

- Node.js + Express backend
- Vanilla JavaScript frontend
- Amadeus Self-Service API
- Travelpayouts/Aviasales Data API

## File Structure

```
FlightFinder/
├── server.js              # Express server & API routes
├── providers/
│   ├── amadeus.js         # Amadeus API integration
│   └── travelpayouts.js   # Travelpayouts API integration
├── public/
│   └── index.html         # Frontend (HTML, CSS, JS)
├── .env                   # Your API credentials
├── setup.bat              # Windows setup script
└── start.bat              # Windows start script
```

## Earning Potential

With Travelpayouts, you earn approximately:
- 3% commission on flight bookings
- Average ticket: $450 → ~$13.50 per sale
- 30-day cookie (you get credit even if they book later)

## License

MIT
