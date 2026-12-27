// In-Memory Database & Earth Engine Ingestion Simulator for CoolSpot Vizag
import { VIZAG_WARDS_GEOJSON } from './vizagWardsGeoJSON.js';
import { INITIAL_USERS, INITIAL_INTERVENTIONS, INITIAL_ALERTS } from './initialSeedData.js';

// Historical Capture Dates (Landsat 8/9 revisit cycle ~16 days)
const CAPTURE_DATES = [
  "2026-05-01",
  "2026-05-17",
  "2026-06-02",
  "2026-06-18",
  "2026-07-04",
  "2026-07-20",
  "2026-07-30"
];

// Map initial ward surface temperatures, canopy levels, and live micro-climate air conditions for ALL Vizag areas
const WARD_BASE_METRICS = {
  "w-104": { meanLst: 41.8, maxLst: 45.2, minLst: 36.1, canopy: 12.4, airTemp: 36.8, feelsLike: 44.5, aqi: 168, aqiLabel: "Unhealthy", humidity: 82, windSpeed: 11.2, zoneType: "Industrial Core" }, // Gajuwaka
  "w-101": { meanLst: 39.4, maxLst: 42.8, minLst: 34.0, canopy: 18.2, airTemp: 34.9, feelsLike: 41.2, aqi: 98,  aqiLabel: "Moderate", humidity: 76, windSpeed: 15.0, zoneType: "Urban Growth" }, // Madhurawada
  "w-102": { meanLst: 36.2, maxLst: 39.5, minLst: 31.8, canopy: 28.5, airTemp: 33.8, feelsLike: 39.1, aqi: 72,  aqiLabel: "Good", humidity: 78, windSpeed: 16.5, zoneType: "Residential" }, // MVP Colony
  "w-103": { meanLst: 42.5, maxLst: 46.1, minLst: 37.2, canopy: 8.1,  airTemp: 37.2, feelsLike: 45.1, aqi: 154, aqiLabel: "Unhealthy", humidity: 79, windSpeed: 10.8, zoneType: "Commercial Core" }, // Jagadamba
  "w-105": { meanLst: 37.1, maxLst: 40.2, minLst: 32.5, canopy: 24.3, airTemp: 34.1, feelsLike: 39.8, aqi: 82,  aqiLabel: "Moderate", humidity: 77, windSpeed: 15.2, zoneType: "Civic Center" }, // Siripuram
  "w-106": { meanLst: 38.6, maxLst: 41.9, minLst: 33.8, canopy: 19.8, airTemp: 34.6, feelsLike: 40.8, aqi: 88,  aqiLabel: "Moderate", humidity: 80, windSpeed: 17.0, zoneType: "Coastal Residential" }, // Maharani Peta
  "w-107": { meanLst: 40.7, maxLst: 44.0, minLst: 35.5, canopy: 14.1, airTemp: 36.2, feelsLike: 43.2, aqi: 135, aqiLabel: "Unhealthy Sensitive", humidity: 75, windSpeed: 12.0, zoneType: "Transit Hub" }, // Gopalapatnam
  "w-108": { meanLst: 38.2, maxLst: 41.3, minLst: 33.0, canopy: 22.0, airTemp: 34.8, feelsLike: 41.0, aqi: 92,  aqiLabel: "Moderate", humidity: 74, windSpeed: 13.5, zoneType: "Suburban Town" }, // Pendurthi
  "w-109": { meanLst: 34.8, maxLst: 37.9, minLst: 30.2, canopy: 35.4, airTemp: 32.4, feelsLike: 37.0, aqi: 45,  aqiLabel: "Good (Sea Breeze)", humidity: 85, windSpeed: 23.0, zoneType: "North Coast" }, // Bheemunipatnam
  "w-110": { meanLst: 33.9, maxLst: 36.8, minLst: 29.5, canopy: 41.2, airTemp: 32.1, feelsLike: 36.5, aqi: 42,  aqiLabel: "Good (Beach)", humidity: 86, windSpeed: 24.5, zoneType: "Coastal Resort" }, // Rushikonda
  "w-111": { meanLst: 41.2, maxLst: 44.8, minLst: 36.0, canopy: 9.8,  airTemp: 36.5, feelsLike: 44.0, aqi: 148, aqiLabel: "Unhealthy Sensitive", humidity: 78, windSpeed: 11.5, zoneType: "Commercial Core" }, // Daba Gardens
  "w-112": { meanLst: 40.1, maxLst: 43.5, minLst: 35.2, canopy: 11.5, airTemp: 35.9, feelsLike: 42.8, aqi: 128, aqiLabel: "Unhealthy Sensitive", humidity: 77, windSpeed: 12.8, zoneType: "Dense Residential" }, // Akkayyapalem
  "w-113": { meanLst: 39.8, maxLst: 42.9, minLst: 34.6, canopy: 15.3, airTemp: 35.5, feelsLike: 42.1, aqi: 115, aqiLabel: "Unhealthy Sensitive", humidity: 76, windSpeed: 13.2, zoneType: "Railway Hub" }, // Marripalem
  "w-114": { meanLst: 42.1, maxLst: 45.8, minLst: 36.8, canopy: 10.2, airTemp: 37.0, feelsLike: 44.8, aqi: 162, aqiLabel: "Unhealthy", humidity: 81, windSpeed: 10.5, zoneType: "Logistics Hub" }, // Sheela Nagar
  "w-115": { meanLst: 42.9, maxLst: 46.5, minLst: 37.5, canopy: 7.5,  airTemp: 37.5, feelsLike: 45.8, aqi: 172, aqiLabel: "Unhealthy", humidity: 83, windSpeed: 9.8,  zoneType: "Industrial Zone" }, // Pedagantyada
  "w-116": { meanLst: 37.5, maxLst: 40.8, minLst: 32.1, canopy: 31.0, airTemp: 34.2, feelsLike: 39.5, aqi: 65,  aqiLabel: "Good", humidity: 73, windSpeed: 14.8, zoneType: "Green Township" }, // Ukkunagaram
  "w-117": { meanLst: 43.2, maxLst: 47.0, minLst: 38.0, canopy: 6.8,  airTemp: 37.8, feelsLike: 46.5, aqi: 185, aqiLabel: "Unhealthy (Heavy Industry)", humidity: 84, windSpeed: 9.0, zoneType: "Steel Plant Sector" }, // Vizag Steel Plant
  "w-118": { meanLst: 33.2, maxLst: 35.9, minLst: 28.8, canopy: 48.5, airTemp: 31.8, feelsLike: 35.8, aqi: 38,  aqiLabel: "Good (Forest)", humidity: 71, windSpeed: 17.5, zoneType: "Reserve Forest" }, // Simhachalam
  "w-119": { meanLst: 37.8, maxLst: 41.0, minLst: 32.9, canopy: 23.4, airTemp: 34.4, feelsLike: 40.2, aqi: 85,  aqiLabel: "Moderate", humidity: 74, windSpeed: 14.0, zoneType: "Suburban Residential" }, // Sujatha Nagar
  "w-120": { meanLst: 38.5, maxLst: 41.7, minLst: 33.4, canopy: 21.6, airTemp: 34.9, feelsLike: 41.2, aqi: 95,  aqiLabel: "Moderate", humidity: 75, windSpeed: 13.8, zoneType: "Suburban Junction" }, // Vepagunta
  "w-121": { meanLst: 41.5, maxLst: 45.0, minLst: 36.2, canopy: 11.0, airTemp: 36.6, feelsLike: 44.1, aqi: 158, aqiLabel: "Unhealthy", humidity: 82, windSpeed: 11.0, zoneType: "Coastal Industrial" }, // Chinna Gantyada
  "w-122": { meanLst: 40.9, maxLst: 44.2, minLst: 35.8, canopy: 13.2, airTemp: 36.1, feelsLike: 43.5, aqi: 138, aqiLabel: "Unhealthy Sensitive", humidity: 81, windSpeed: 12.5, zoneType: "Navy Dockyard" }, // Mulagada
  "w-123": { meanLst: 36.8, maxLst: 39.9, minLst: 32.0, canopy: 26.7, airTemp: 33.9, feelsLike: 39.0, aqi: 76,  aqiLabel: "Moderate", humidity: 76, windSpeed: 15.8, zoneType: "Health City" }, // Arilova
  "w-124": { meanLst: 35.2, maxLst: 38.1, minLst: 30.5, canopy: 32.1, airTemp: 33.1, feelsLike: 37.8, aqi: 52,  aqiLabel: "Good", humidity: 72, windSpeed: 18.0, zoneType: "Northern Valley" }  // Anandapuram
};

const STORAGE_KEY = 'coolspot_vizag_db_v1';

class MockDatabase {
  constructor() {
    this.users = [...INITIAL_USERS];
    this.interventions = [...INITIAL_INTERVENTIONS];
    this.alerts = [...INITIAL_ALERTS];
    this.lastIngestionAt = "2026-07-30T02:15:00Z";
    
    // Initialize Wards
    this.wards = VIZAG_WARDS_GEOJSON.features.map(f => {
      const p = f.properties;
      const metrics = WARD_BASE_METRICS[p.wardId] || { meanLst: 38.0, maxLst: 41.0, minLst: 33.0, canopy: 20.0, airTemp: 34.5, feelsLike: 40.5, aqi: 85, aqiLabel: "Moderate", humidity: 75, windSpeed: 14.0, zoneType: "Urban Zone" };
      return {
        wardId: p.wardId,
        wardName: p.wardName,
        wardNumber: p.wardNumber,
        population: p.population,
        areaSqKm: p.areaSqKm,
        isPilotZone: p.isPilotZone,
        center: p.center,
        boundaryGeojson: f.geometry,
        latestMeanLstCelsius: metrics.meanLst,
        latestCanopyCoverPercentage: metrics.canopy,
        airTemperature: metrics.airTemp,
        feelsLike: metrics.feelsLike,
        aqi: metrics.aqi,
        aqiLabel: metrics.aqiLabel,
        humidity: metrics.humidity,
        windSpeed: metrics.windSpeed,
        zoneType: metrics.zoneType
      };
    });

    // Generate historical heat readings
    this.heatReadings = [];
    this.treeCanopyData = [];

    this.wards.forEach(ward => {
      const base = WARD_BASE_METRICS[ward.wardId] || { meanLst: 38.0, canopy: 20.0 };
      
      CAPTURE_DATES.forEach((date, idx) => {
        // Temperature trend (rising from May to July summer peak)
        const tempVariation = (idx * 0.45) + (Math.sin(idx) * 0.8);
        const meanLst = parseFloat((base.meanLst - 2.5 + tempVariation).toFixed(2));
        const maxLst = parseFloat((meanLst + 3.4).toFixed(2));
        const minLst = parseFloat((meanLst - 4.2).toFixed(2));
        const heatIndexScore = parseFloat((meanLst * 1.05 + 1.2).toFixed(2));

        this.heatReadings.push({
          heatReadingId: `hr-${ward.wardId}-${idx}`,
          wardId: ward.wardId,
          captureDate: date,
          meanLstCelsius: meanLst,
          maxLstCelsius: maxLst,
          minLstCelsius: minLst,
          heatIndexScore: heatIndexScore,
          satelliteSource: idx % 2 === 0 ? "LANDSAT_8" : "LANDSAT_9",
          createdAt: `${date}T02:15:00Z`
        });

        // Canopy trend (subtle changes over time)
        const canopyVal = Math.max(2.0, Math.min(60.0, parseFloat((base.canopy + (Math.cos(idx) * 0.3)).toFixed(2))));
        const canopyArea = parseFloat(((canopyVal / 100) * ward.areaSqKm).toFixed(3));

        this.treeCanopyData.push({
          canopyId: `tc-${ward.wardId}-${idx}`,
          wardId: ward.wardId,
          captureDate: date,
          canopyCoverPercentage: canopyVal,
          canopyAreaSqKm: canopyArea,
          dataSource: "LANDSAT_NDVI",
          createdAt: `${date}T02:15:00Z`
        });
      });
    });

    this.loadState();
  }

  loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (Array.isArray(saved.users)) {
        const seedMap = new Map(INITIAL_USERS.map(u => [u.email.toLowerCase(), u]));
        this.users = saved.users.map(u => {
          const seed = seedMap.get((u.email || '').toLowerCase());
          return u.password ? u : { ...u, password: seed?.password };
        });
      }
      if (Array.isArray(saved.interventions)) this.interventions = saved.interventions;
      if (Array.isArray(saved.alerts)) this.alerts = saved.alerts;
      if (saved.lastIngestionAt) this.lastIngestionAt = saved.lastIngestionAt;
      if (saved.wardLstMap) {
        this.wards.forEach(w => {
          if (saved.wardLstMap[w.wardId] !== undefined) {
            w.latestMeanLstCelsius = saved.wardLstMap[w.wardId];
          }
        });
      }
      if (Array.isArray(saved.extraHeatReadings)) {
        this.heatReadings.push(...saved.extraHeatReadings);
      }
    } catch {
      // Ignore malformed localStorage state and fall back to seed data
    }
  }

  saveState() {
    try {
      const wardLstMap = {};
      this.wards.forEach(w => {
        wardLstMap[w.wardId] = w.latestMeanLstCelsius;
      });
      const extraHeatReadings = this.heatReadings.filter(r => !CAPTURE_DATES.includes(r.captureDate));
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        users: this.users,
        interventions: this.interventions,
        alerts: this.alerts,
        lastIngestionAt: this.lastIngestionAt,
        wardLstMap,
        extraHeatReadings
      }));
    } catch {
      // Ignore storage quota errors
    }
  }

  // --- WARD METHODS ---
  getWards(pilotZoneOnly = true) {
    let list = pilotZoneOnly ? this.wards.filter(w => w.isPilotZone) : this.wards;
    return list.map(w => ({
      wardId: w.wardId,
      wardName: w.wardName,
      wardNumber: w.wardNumber,
      latestMeanLstCelsius: w.latestMeanLstCelsius,
      latestCanopyCoverPercentage: w.latestCanopyCoverPercentage,
      boundaryGeojson: w.boundaryGeojson,
      airTemperature: w.airTemperature,
      feelsLike: w.feelsLike,
      aqi: w.aqi,
      aqiLabel: w.aqiLabel,
      humidity: w.humidity,
      windSpeed: w.windSpeed,
      zoneType: w.zoneType
    }));
  }

  getTopHeatWards(limit = 10) {
    const sorted = [...this.wards].sort((a, b) => b.latestMeanLstCelsius - a.latestMeanLstCelsius);
    return sorted.slice(0, limit).map(w => ({
      wardId: w.wardId,
      wardName: w.wardName,
      wardNumber: w.wardNumber,
      latestMeanLstCelsius: w.latestMeanLstCelsius,
      latestCanopyCoverPercentage: w.latestCanopyCoverPercentage,
      boundaryGeojson: w.boundaryGeojson,
      airTemperature: w.airTemperature,
      feelsLike: w.feelsLike,
      aqi: w.aqi,
      aqiLabel: w.aqiLabel,
      humidity: w.humidity,
      windSpeed: w.windSpeed,
      zoneType: w.zoneType
    }));
  }

  getWardById(wardId) {
    const ward = this.wards.find(w => w.wardId === wardId);
    if (!ward) return null;
    return {
      wardId: ward.wardId,
      wardName: ward.wardName,
      wardNumber: ward.wardNumber,
      population: ward.population,
      areaSqKm: ward.areaSqKm,
      latestMeanLstCelsius: ward.latestMeanLstCelsius,
      latestCanopyCoverPercentage: ward.latestCanopyCoverPercentage,
      airTemperature: ward.airTemperature,
      feelsLike: ward.feelsLike,
      aqi: ward.aqi,
      aqiLabel: ward.aqiLabel,
      humidity: ward.humidity,
      windSpeed: ward.windSpeed,
      zoneType: ward.zoneType
    };
  }

  getWardHeatReadings(wardId, from, to) {
    let readings = this.heatReadings.filter(r => r.wardId === wardId);
    if (from) readings = readings.filter(r => r.captureDate >= from);
    if (to) readings = readings.filter(r => r.captureDate <= to);
    readings.sort((a, b) => a.captureDate.localeCompare(b.captureDate));
    return readings;
  }

  getWardTreeCanopy(wardId) {
    const data = this.treeCanopyData.filter(c => c.wardId === wardId);
    data.sort((a, b) => a.captureDate.localeCompare(b.captureDate));
    return data;
  }

  // --- DASHBOARD SUMMARY ---
  getDashboardSummary() {
    const monitoredCount = this.wards.length;
    const activeAlerts = this.alerts.filter(a => a.status === "OPEN" || a.status === "ACKNOWLEDGED").length;
    const sumLST = this.wards.reduce((acc, w) => acc + w.latestMeanLstCelsius, 0);
    const avgLST = parseFloat((sumLST / monitoredCount).toFixed(1));
    const interventionsInProgress = this.interventions.filter(i => i.status === "IN_PROGRESS" || i.status === "APPROVED").length;

    return {
      summary: {
        wardsMonitored: monitoredCount,
        activeAlertsCount: activeAlerts,
        avgPilotZoneLstCelsius: avgLST,
        interventionsInProgressCount: interventionsInProgress,
        lastIngestionAt: this.lastIngestionAt
      }
    };
  }

  // --- INTERVENTIONS ---
  getInterventions({ wardId, status, interventionType }) {
    let list = [...this.interventions];
    if (wardId) list = list.filter(i => i.wardId === wardId);
    if (status) list = list.filter(i => i.status === status);
    if (interventionType) list = list.filter(i => i.interventionType === interventionType);
    return list;
  }

  createIntervention(data, userId) {
    const newId = `ci-${Date.now().toString().slice(-4)}`;
    const record = {
      interventionId: newId,
      wardId: data.wardId,
      interventionType: data.interventionType,
      status: "PROPOSED",
      plannedUnits: parseInt(data.plannedUnits),
      completedUnits: 0,
      budgetAllocatedInr: parseFloat(data.budgetAllocatedInr),
      startDate: data.startDate,
      targetCompletionDate: data.targetCompletionDate,
      actualCompletionDate: null,
      completionPhotoUrl: null,
      createdBy: userId || "u-502"
    };
    this.interventions.unshift(record);
    this.saveState();
    return record;
  }

  updateIntervention(interventionId, updateData) {
    const index = this.interventions.findIndex(i => i.interventionId === interventionId);
    if (index === -1) return null;

    const current = this.interventions[index];
    const updated = { ...current };

    if (updateData.status) updated.status = updateData.status;
    if (updateData.completedUnits !== undefined) updated.completedUnits = parseInt(updateData.completedUnits);
    if (updateData.completionPhotoUrl) updated.completionPhotoUrl = updateData.completionPhotoUrl;

    if (updated.status === "COMPLETED" && !updated.actualCompletionDate) {
      updated.actualCompletionDate = new Date().toISOString().split('T')[0];
    }

    this.interventions[index] = updated;
    this.saveState();
    return updated;
  }

  // --- ALERTS ---
  getAlerts({ status, severity, wardId, userRole, userWardId }) {
    let list = [...this.alerts];
    
    // Field Officer scoping
    if (userRole === "FIELD_OFFICER" && userWardId) {
      list = list.filter(a => a.wardId === userWardId);
    } else if (wardId) {
      list = list.filter(a => a.wardId === wardId);
    }

    if (status) list = list.filter(a => a.status === status);
    if (severity) list = list.filter(a => a.severity === severity);

    return list;
  }

  acknowledgeAlert(alertId, userId) {
    const alert = this.alerts.find(a => a.alertId === alertId);
    if (!alert) return { error: "Alert not found.", status: 404 };
    if (alert.status === "ACKNOWLEDGED") return { error: "Alert has already been acknowledged.", status: 409 };
    if (alert.status === "RESOLVED") return { error: "Alert is already resolved.", status: 400 };

    alert.status = "ACKNOWLEDGED";
    alert.acknowledgedBy = userId || "u-501";
    alert.acknowledgedAt = new Date().toISOString();
    this.saveState();
    return { alert };
  }

  resolveAlert(alertId) {
    const alert = this.alerts.find(a => a.alertId === alertId);
    if (!alert) return { error: "Alert not found.", status: 404 };
    if (alert.status !== "ACKNOWLEDGED") {
      return { error: "Alert must be acknowledged before it can be resolved.", status: 400 };
    }

    alert.status = "RESOLVED";
    alert.resolvedAt = new Date().toISOString();
    this.saveState();
    return { alert };
  }

  // --- SATELLITE INGESTION PIPELINE SIMULATOR (Google Earth Engine) ---
  triggerSatelliteIngestion() {
    const nowISO = new Date().toISOString();
    this.lastIngestionAt = nowISO;
    const todayDate = nowISO.split('T')[0];

    let newAlertsCount = 0;

    // Simulate small satellite LST shifts for pilot wards
    this.wards.forEach(ward => {
      const tempDelta = parseFloat(((Math.random() * 1.6) - 0.7).toFixed(2));
      let newMeanLst = parseFloat((ward.latestMeanLstCelsius + tempDelta).toFixed(2));
      newMeanLst = Math.max(32.0, Math.min(46.0, newMeanLst));
      
      ward.latestMeanLstCelsius = newMeanLst;

      // Log new heat reading
      this.heatReadings.push({
        heatReadingId: `hr-${ward.wardId}-${Date.now()}`,
        wardId: ward.wardId,
        captureDate: todayDate,
        meanLstCelsius: newMeanLst,
        maxLstCelsius: parseFloat((newMeanLst + 3.2).toFixed(2)),
        minLstCelsius: parseFloat((newMeanLst - 3.8).toFixed(2)),
        heatIndexScore: parseFloat((newMeanLst * 1.05 + 1.2).toFixed(2)),
        satelliteSource: "LANDSAT_9",
        createdAt: nowISO
      });

      // Rule Engine Check for auto-triggering alerts
      if (newMeanLst >= 41.5) {
        const existingOpen = this.alerts.find(a => a.wardId === ward.wardId && a.alertType === "HIGH_HEAT_THRESHOLD" && a.status === "OPEN");
        if (!existingOpen) {
          this.alerts.unshift({
            alertId: `al-${Date.now().toString().slice(-4)}`,
            wardId: ward.wardId,
            alertType: "HIGH_HEAT_THRESHOLD",
            severity: newMeanLst >= 43.0 ? "CRITICAL" : "HIGH",
            message: `Mean LST surged to ${newMeanLst}°C in ${ward.wardName} (above 41.5°C threshold).`,
            status: "OPEN",
            triggeredAt: nowISO,
            acknowledgedBy: null,
            acknowledgedAt: null,
            resolvedAt: null
          });
          newAlertsCount++;
        }
      }
    });

    this.saveState();
    return {
      message: `Google Earth Engine Landsat 8/9 ingestion pipeline completed successfully. Updated 24 wards, generated ${newAlertsCount} new heat alerts.`,
      lastIngestionAt: nowISO
    };
  }
}

export const db = new MockDatabase();
