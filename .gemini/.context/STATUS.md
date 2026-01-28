# FlightFinder - Project Knowledge & Current State

## 🌍 Overview
FlightFinder is a multi-provider flight aggregator built with Next.js 15+, React 19, and Supabase. It integrates Amadeus for primary flight searches and Travelpayouts for affiliate monetization.

## 🚀 Recent Status (Jan 26, 2026)
- **Mission Completion**: The project was officially declared "Mission Complete" on **December 11, 2025**, after fixing critical blockers related to API rate limiting (caching added) and UI state management.
- **Current Development State**: The codebase is stable and "production-ready," according to the December assessment.
- **Affiliate Integration**: Successfully tracking via Travelpayouts marker `688421` (roughly 3% commission per booking).

## 📡 Infrastructure & Port Mapping
The local environment currently has several active services:
- **Port 3000**: Occupied by `Open WebUI` (com.docker.backend.exe).
- **Port 3001**: Occupied by `Portfoliosis` (Another project).
- **FlightFinder**: Not currently running. Recommended dev port is `3005` or higher to avoid conflicts.

## 🛠️ Tech Stack & Integrations
- **Authentication**: Supabase Auth (Sign-in/Sign-up supported).
- **Database**: 
    - Supabase (External): Handles user profiles and search history.
    - Postgres (Local/Mother): Handles system-wide session context.
- **Providers**:
    - **Amadeus**: Search functionality, nearby airport discovery (GeoCode).
    - **Travelpayouts**: Airport autocomplete (faster free tier) and affiliate links.

## 📂 Key Documentation
- `_backup/STATUS_DASHBOARD.md`: Comprehensive PM assessment of the project.
- `_backup/MISSION_COMPLETE.txt`: Line-by-line fix verification log.
- `supabase_schema.sql`: Database definitions for `profiles` and `search_history`.

## ⏭️ Pending / Next Steps
- Implement UI for Profile management (avatar uploads, etc.).
- Enhance Amadeus integration to support direct booking links (if possible via API).
- Mobile UI live testing (previously noted as "untested").
