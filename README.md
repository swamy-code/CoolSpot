# CoolSpot Vizag — Urban Heat Island Mapping & Cool Spot Identification

> **Tagline**: *"See the heat before it becomes a headline."*  
> **Track**: SW29 · GVMC Urban Forestry & Town Planning  
> **Target Audience**: Greater Visakhapatnam Municipal Corporation (GVMC) Urban Forestry field officers, Town Planning analysts, Commissioner's Office decision-makers, and city supervisors.

---

## 🌟 Executive Summary

**Visakhapatnam (Vizag)** coastal humidity combines with heatwave temperatures to create dangerous "feels-like" thermal conditions. Currently, GVMC plants shade trees and allocates cooling infrastructure on a fixed ward-rotation schedule without spatial visibility into which wards are actually the hottest.

**CoolSpot Vizag** solves this by fusing Google Earth Engine Landsat 8/9 thermal band imagery (Land Surface Temperature - LST) with NDVI-derived tree canopy coverage per ward polygon. The system surfaces top-10 heat-stressed wards, tracks cooling interventions against specific ward budgets, auto-triggers heat alerts, and provides role-based decision dashboards.

---

## 🛠️ Architecture & Tech Stack

- **Frontend**: Vite + React (JavaScript, CSS Modules / Thermal Design System, Lucide Icons, Recharts for trend charts, SVG Spatial Vector Map Engine).
- **Backend & Data Pipeline**: Node.js / Express API simulation matching PRD Section 12.5 conventions (camelCase JSON, standardized response wrappers, ISO 8601 timestamps, uniform error shape `{"message": "..."}`).
- **Spatial GIS & AI Module**: 24 Visakhapatnam pilot ward boundary polygons (Gajuwaka, Madhurawada, MVP Colony, Jagadamba, Siripuram, Maharani Peta, Steel Plant, Bheemunipatnam, etc.), Google Earth Engine satellite ingestion simulator (Landsat 8/9 thermal & NDVI zonal stats engine).
- **Design System**: Accessible thermal heat scale (Emerald Cool → Warm Amber → Coral Orange → Critical Crimson → Hazardous Burgundy), glassmorphic dark theme, mobile-responsive layout for Field Officers.

---

## 🚀 Key Features Implemented

1. **Role-Based Access Control & Quick Switcher (`PRD Section 6.1, 14`)**:
   - JWT session handling for 4 distinct user roles: `ANALYST`, `FIELD_OFFICER`, `SUPERVISOR`, `ADMIN`.
   - Includes a quick-demo account switcher header tool for seamless hackathon evaluation.

2. **Commissioner's Office Dashboard (`PRD Section 6.2`)**:
   - 4 Stat Cards: Monitored Wards (24), Active Heat Alerts (6), Avg Pilot-Zone LST (38.9°C), Active Interventions (9), Last Landsat Ingestion timestamp.
   - Interactive SVG Spatial Vector Heat Map with color-coded LST polygons, hover tooltips, ward search, and Tree Canopy (NDVI) overlay toggle.
   - Top-10 Highest-Heat Wards Priority Table with direct "Plan Intervention" quick action.

3. **Ward Detail Screen (`PRD Section 6.3`)**:
   - Ward population, area, LST stats.
   - Historical Heat Trend Line Chart (°C vs date) with critical 41°C threshold reference line.
   - Tree Canopy percentage stats & overlay toggle.
   - List of interventions logged against the ward + "Plan Intervention" modal form.

4. **Automatic Heat Alert Triage Engine (`PRD Section 6.4`)**:
   - Triage view for Supervisors & Field Officers.
   - Filter bar (Status: `OPEN`, `ACKNOWLEDGED`, `RESOLVED`; Severity: `CRITICAL`, `HIGH`, `MEDIUM`, `LOW`; Ward).
   - Strict workflow validation: Cannot resolve an alert without acknowledging it first.

5. **Cooling Interventions Management (`PRD Section 6.5`)**:
   - Full CRUD tracking for shade trees, cool roofs, water features, and green corridors.
   - Budget allocated (INR ₹), unit completion progress bars, target dates, and completion evidence photo upload.

6. **Field Officer Ward View (Mobile-Optimized) (`PRD Section 6.6`)**:
   - One-tap single ward dashboard scoped to assigned `wardId` (e.g., Gajuwaka Ward 45).
   - Current LST heat status card, trend arrow, tree canopy %, open ward alerts, and inline expandable heat history chart.

7. **Google Earth Engine Satellite Ingestion Simulator (`PRD Section 15, 16`)**:
   - Header sync button simulating Landsat 8/9 revisit cycle pulls, updating 24 ward LST values, and auto-triggering alerts when heat thresholds cross 41.5°C.

---

## 🏃 Running Locally

```bash
# 1. Install dependencies
npm install

# 2. Start local development server
npm run dev

# 3. Build for production verification
npm run build
```

---

## 📁 Directory Structure

```text
CODE RANGERS/
├── package.json
├── vite.config.js
├── index.html
├── src/
│   ├── api/
│   │   └── client.js             # API Client matching Section 12.5 conventions
│   ├── components/
│   │   ├── common/              # Header, Sidebar, BottomTabBar, StatCard, Modal, ErrorBanner, Skeleton
│   │   ├── map/                 # WardHeatMap (SVG Spatial Vector Map Renderer)
│   │   ├── charts/              # HeatTrendChart, CanopyBarChart
│   │   └── forms/               # InterventionForm, LoginForm, AlertFilterBar
│   ├── context/
│   │   └── AuthContext.jsx       # Auth Provider & Demo Role Switcher
│   ├── data/
│   │   ├── vizagWardsGeoJSON.js # 24 Vizag Pilot Ward Polygons & Boundaries
│   │   ├── initialSeedData.js   # Seed Users, Interventions, Alerts
│   │   └── mockDatabase.js      # In-Memory DB & Earth Engine Ingestion Simulator
│   ├── screens/
│   │   ├── LoginScreen/
│   │   ├── CommissionerDashboard/
│   │   ├── WardDetailScreen/
│   │   ├── AlertsScreen/
│   │   ├── InterventionsManagementScreen/
│   │   └── FieldOfficerWardView/
│   ├── utils/
│   │   ├── heatColorScale.js    # Accessible Thermal Palette (LST °C & Canopy %)
│   │   └── dateFormat.js        # ISO 8601 & INR currency formatters
│   ├── App.jsx
│   ├── index.css                # Glassmorphic Thermal Design System
│   └── main.jsx
```
