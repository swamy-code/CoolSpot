# CoolSpot Vizag — Presentation Speech & Demo Guide

**Tagline:** *"See the heat before it becomes a headline."*  
**Audience:** GVMC Urban Forestry, Town Planning, & Hackathon Judges

---

## 1. Opening Speech (~30 Seconds)

> "Good morning everyone. Visakhapatnam's coastal humidity combines with rising urban temperatures to create dangerous 'feels-like' heat stress. Today, municipal shade-tree planting and cooling infrastructure are often scheduled by ward rotation rather than real thermal need.
>
> **CoolSpot Vizag** solves this by fusing **Google Earth Engine Landsat 8/9 thermal imagery (Land Surface Temperature)**, **NDVI tree canopy coverage**, and **live Open-Meteo weather** across 24 Visakhapatnam wards—turning satellite data into ranked priority wards, automated heat alerts, and tracked cooling interventions."

---

## 2. Core System Highlights (~1 Minute)

- **Spatial Intelligence (24 Vizag Wards):** Ranks the hottest wards (such as Gajuwaka, Steel Plant Sector, and Jagadamba) against green/coastal wards (such as Simhachalam and Rushikonda).
- **Dual Thermal Visibility:** Combines **Daytime Satellite LST** (Landsat 8/9 Band 10) with **Live Real-Time Air Temperature** (Open-Meteo batch API).
- **Automated Rule Engine:** Evaluates configurable **Critical LST (°C)** and **Minimum Canopy Floor (%)** thresholds after every satellite sync and auto-triggers alerts.
- **Strict Alert Triage:** Enforces `OPEN → ACKNOWLEDGED → RESOLVED` workflow on the backend so no heat alert is closed without action.
- **Role-Based Access Control (4 Roles):** `ANALYST`, `SUPERVISOR`, `FIELD_OFFICER`, and `ADMIN`, secured with PBKDF2-SHA256 password hashing and HS256 JWT tokens stored in PostgreSQL/SQLite.

---

## 3. Live Demo Walkthrough (~2 Minutes)

1. **Sign In (`ANALYST`):** Log in with `priya.sharma@gvmc.gov.in` / `Analyst@2026!` (or demonstrate **Create Account**).
2. **Commissioner Dashboard:**
   - Show the 4 summary KPIs and **Live Vizag Weather**.
   - Click **Sync Satellite Data** to run the live Google Earth Engine batch ingestion and update the timestamp.
   - Click a top-heat ward on the map or table → **View Detail** for historical trends.
3. **All Vizag Areas Weather:** Show real-time Open-Meteo temperatures, feels-like, humidity, and wind across all 24 wards.
4. **Cooling Interventions:** Show INR budget tracking, completion progress bars, and evidence photo upload.
5. **Heat Alerts Triage & Admin:** Show alert acknowledgement/resolution workflow and configurable rule thresholds.
6. **Field Officer View (`FIELD_OFFICER`):** Sign in as `ravi.kumar@gvmc.gov.in` / `Field@2026!` to show the mobile-friendly single-ward view (`My Ward`).

---

## 4. Quick Q&A Cheat Sheet

- **Why is Surface LST (~35°C) higher than Live Air Temp (~24°C)?**  
  Landsat 8/9 measures **daytime (~10:30 AM) ground/roof surface temperature**, while Open-Meteo reports **current real-time ambient air temperature**.
- **What if Google Earth Engine or internet is unavailable?**  
  The backend gracefully degrades: **Live GEE → Live Open-Meteo + Canopy UHI Calibration → Local Simulation**, and the frontend has an automatic offline fallback.
- **Closing Line:**  
  *"CoolSpot Vizag helps GVMC plant every tree and deploy every cooling rupee where the heat actually hits hardest."*
