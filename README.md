# FlightFinder - Multi-Provider Flight Search Aggregator

Find the cheapest flights by searching across multiple flight providers simultaneously.

## Features

- **Multi-Provider Search**: Queries Amadeus, Travelpayouts, and other providers in parallel
- **Smart Sorting**: Sort by "Best Value" (price + duration + stops) or "Cheapest"
- **Flexible Dates**: Search +/- 3 days around your preferred dates
- **Nearby Airports**: Include nearby airports to find cheaper alternatives
- **Airport Autocomplete**: Fast, cached airport search
- **Affiliate Revenue**: Integrated booking links with Travelpayouts affiliate tracking
- **Real-Time Results**: Live search with provider status tracking

## Tech Stack

- **Backend**: Node.js + Express
- **APIs**: Amadeus Flight Offers, Travelpayouts Search
- **Frontend**: Vanilla JavaScript (no framework)
- **Hosting**: Vercel (recommended) or Railway

## Quick Start

### Local Development

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables** (`.env`):
   ```env
   AMADEUS_CLIENT_ID=your_client_id
   AMADEUS_CLIENT_SECRET=your_client_secret
   TRAVELPAYOUTS_TOKEN=your_token
   TRAVELPAYOUTS_MARKER=688421
   PORT=3000
   NODE_ENV=development
   ```

3. **Start the server**:
   ```bash
   npm start
   ```

4. **Open in browser**: `http://localhost:3000`

### Deploy to Vercel

1. **Install Vercel CLI**:
   ```bash
   npm install -g vercel
   ```

2. **Deploy**:
   ```bash
   vercel
   ```

3. **Add environment variables** in Vercel Dashboard:
   - `AMADEUS_CLIENT_ID`
   - `AMADEUS_CLIENT_SECRET`
   - `TRAVELPAYOUTS_TOKEN`
   - `TRAVELPAYOUTS_MARKER`

4. **Production URL**: Vercel will provide a URL (e.g., `flightfinder.vercel.app`)

### Deploy to Railway

1. **Connect GitHub repo** to Railway
2. **Add environment variables** in Railway Dashboard
3. **Deploy** - Railway auto-detects Node.js and deploys

## API Endpoints

### `GET /api/airports?query=<term>`
Search for airports by name or IATA code.

**Response**:
```json
[
  {
    "iataCode": "LAX",
    "name": "Los Angeles International Airport",
    "cityName": "Los Angeles",
    "countryCode": "US"
  }
]
```

### `POST /api/flights/search`
Search for flights across all providers.

**Request**:
```json
{
  "origin": "LAX",
  "destination": "JFK",
  "departureDate": "2025-12-20",
  "returnDate": "2025-12-27",
  "tripType": "roundtrip",
  "passengers": { "adults": 1, "children": 0, "infants": 0 },
  "cabinClass": "ECONOMY",
  "flexibleDates": true,
  "nearbyAirports": false,
  "sortBy": "value"
}
```

**Response**:
```json
{
  "success": true,
  "providers": {
    "Amadeus": { "success": true, "count": 42 },
    "Travelpayouts": { "success": true, "count": 38 }
  },
  "totalResults": 80,
  "flights": [ /* flight objects */ ]
}
```

### `GET /api/health`
Health check endpoint.

**Response**:
```json
{
  "status": "healthy",
  "providers": [
    { "name": "Amadeus", "enabled": true },
    { "name": "Travelpayouts", "enabled": true }
  ],
  "timestamp": "2025-12-13T10:30:00.000Z"
}
```

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `AMADEUS_CLIENT_ID` | Yes* | Amadeus API client ID |
| `AMADEUS_CLIENT_SECRET` | Yes* | Amadeus API client secret |
| `TRAVELPAYOUTS_TOKEN` | Yes* | Travelpayouts API token |
| `TRAVELPAYOUTS_MARKER` | Yes** | Affiliate marker for revenue tracking (default: 688421) |
| `PORT` | No | Server port (default: 3000) |
| `NODE_ENV` | No | Environment (development/production) |

*At least one provider (Amadeus OR Travelpayouts) must be configured.
**Required if using Travelpayouts for revenue tracking.

## API Credentials

### Amadeus for Developers
1. Sign up at [developers.amadeus.com](https://developers.amadeus.com)
2. Create an app to get `Client ID` and `Client Secret`
3. Free tier: 1,000 transactions/month

### Travelpayouts
1. Sign up at [travelpayouts.com](https://www.travelpayouts.com)
2. Get API token from dashboard
3. Use marker `688421` for affiliate tracking
4. Free tier: Unlimited requests

## Project Structure

```
FlightFinder/
├── server.js                 # Express server & API routes
├── providers/
│   ├── amadeus.js           # Amadeus provider implementation
│   ├── travelpayouts.js     # Travelpayouts provider implementation
│   └── mock.js              # Mock provider for testing
├── public/
│   └── index.html           # Frontend UI
├── package.json             # Dependencies
├── vercel.json              # Vercel deployment config
├── .env                     # Environment variables (not in git)
├── .gitignore               # Git ignore rules
└── README.md                # This file
```

## Features Implemented

- [x] Airport autocomplete with 24-hour caching
- [x] Multi-provider flight search (Amadeus + Travelpayouts)
- [x] Results sorting (Best Value / Cheapest)
- [x] Re-sorting without re-fetching
- [x] Date validation (return date after departure)
- [x] Flexible dates search (+/- 3 days)
- [x] Nearby airports search
- [x] Loading state management
- [x] Error handling with user-friendly messages
- [x] Affiliate link generation (Aviasales via Travelpayouts)
- [x] Booking modal for direct airline bookings
- [x] Provider status tracking
- [x] Environment variable validation on startup

## Deployment Checklist

- [ ] Environment variables configured
- [ ] API credentials valid and tested
- [ ] `.env` file not committed to git
- [ ] `vercel.json` or deployment config present
- [ ] Health check endpoint working (`/api/health`)
- [ ] Test a sample flight search
- [ ] Verify affiliate links include marker parameter
- [ ] Monitor first 24 hours for errors

## Support

Built by **Maya Patel**, Web Development Lead at Boone51.

For issues or questions, contact the development team.

## License

MIT
