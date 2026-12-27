import React, { useState, useEffect } from 'react';
import { ApiClient } from '../../api/client.js';
import { fetchLiveWardsWeather } from '../../api/weatherApi.js';
import { ErrorBanner } from '../../components/common/ErrorBanner.jsx';
import { getLSTColor, getCanopyColor } from '../../utils/heatColorScale.js';
import { 
  Thermometer, 
  Sun, 
  Wind, 
  Droplets, 
  Flame, 
  TreePine, 
  Search, 
  MapPin, 
  Filter,
  CheckCircle2,
  AlertTriangle,
  Compass
} from 'lucide-react';

export const VizagAreasWeatherScreen = ({ onNavigateToWard }) => {
  const [wards, setWards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);
  
  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [zoneFilter, setZoneFilter] = useState('');

  const loadAllAreas = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await ApiClient.getWards(true);
      const baseWards = res.wards || [];
      const liveMap = await fetchLiveWardsWeather(baseWards);
      const merged = baseWards.map(w => (liveMap[w.wardId] ? { ...w, ...liveMap[w.wardId] } : w));
      setWards(merged);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load Vizag areas weather matrix.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllAreas();
  }, []);

  // Filter logic
  const filteredAreas = wards.filter(w => {
    const matchesSearch = w.wardName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          w.wardNumber.toString().includes(searchQuery);
    const matchesZone = !zoneFilter || (w.zoneType && w.zoneType.toLowerCase().includes(zoneFilter.toLowerCase()));
    return matchesSearch && matchesZone;
  });

  const getAQIBadgeStyle = (aqi) => {
    if (aqi <= 50) return { bg: 'rgba(34, 197, 94, 0.2)', color: '#4ade80', border: '#22c55e', label: 'Good' };
    if (aqi <= 100) return { bg: 'rgba(234, 179, 8, 0.2)', color: '#facc15', border: '#eab308', label: 'Moderate' };
    if (aqi <= 150) return { bg: 'rgba(249, 115, 22, 0.2)', color: '#fb923c', border: '#f97316', label: 'Unhealthy Sensitive' };
    return { bg: 'rgba(239, 68, 68, 0.2)', color: '#f87171', border: '#ef4444', label: 'Unhealthy' };
  };

  return (
    <div className="vizag-weather-screen">
      {/* Page Header */}
      <div className="page-header flex-between">
        <div>
          <h1 className="page-title flex-align">
            <Compass className="mr-2 text-sky-400" size={28} />
            Visakhapatnam All Areas Weather & Air Conditions Matrix
          </h1>
          <p className="page-subtitle">
            Micro-climate breakdown for all 24 wards: Present Air Temp, Feels-Like Heat Index, Air Quality (AQI), Humidity, and Surface LST
          </p>
        </div>
        <button className="btn btn-secondary" onClick={loadAllAreas}>
          Refresh Weather Data
        </button>
      </div>

      {errorMsg && <ErrorBanner message={errorMsg} onRetry={loadAllAreas} />}

      {/* Filter & Search Bar */}
      <div className="filter-bar mb-6">
        <div className="search-input-wrapper" style={{ width: 320 }}>
          <Search size={16} className="search-icon" />
          <input
            type="text"
            placeholder="Search Vizag area (e.g. Gajuwaka, Rushikonda, MVP)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="map-search-input"
          />
        </div>

        <div className="filter-group">
          <select 
            className="filter-select"
            value={zoneFilter}
            onChange={(e) => setZoneFilter(e.target.value)}
          >
            <option value="">All Vizag Zones (24 Areas)</option>
            <option value="Industrial">🏭 Industrial Belts (Gajuwaka, Steel Plant, Pedagantyada)</option>
            <option value="Commercial">🏙️ Commercial Core (Jagadamba, Daba Gardens)</option>
            <option value="Coastal">🏖️ Coastal & Beach Wards (Rushikonda, Bheemili, Maharani Peta)</option>
            <option value="Residential">🏡 Urban Residential (MVP Colony, Madhurawada)</option>
            <option value="Forest">🌲 Reserve Forest & Hills (Simhachalam, Ukkunagaram)</option>
          </select>
        </div>
      </div>

      {/* Grid of All Vizag Areas Cards */}
      <div className="areas-grid">
        {loading ? (
          <div className="skeleton-card animate-pulse" style={{ height: 280, gridColumn: '1 / -1' }}></div>
        ) : filteredAreas.length === 0 ? (
          <div className="empty-state card" style={{ gridColumn: '1 / -1' }}>
            <p className="text-muted">No Visakhapatnam area matches your search or zone filter.</p>
          </div>
        ) : (
          filteredAreas.map(area => {
            const aqiBadge = getAQIBadgeStyle(area.aqi || 85);
            const lstColor = getLSTColor(area.latestMeanLstCelsius, true);

            return (
              <div key={area.wardId} className="area-weather-card">
                <div className="area-card-header">
                  <div className="area-title-group">
                    <span className="area-zone-pill">{area.zoneType || "Urban Area"}</span>
                    <h3 className="area-name-title">{area.wardName}</h3>
                    <span className="area-ward-num">Ward {area.wardNumber}</span>
                  </div>
                  <span 
                    className="aqi-badge-pill"
                    style={{ backgroundColor: aqiBadge.bg, color: aqiBadge.color, borderColor: aqiBadge.border }}
                  >
                    AQI {area.aqi || 85} ({aqiBadge.label})
                  </span>
                </div>

                {/* Primary Temperature Comparison Row */}
                <div className="area-temp-row">
                  <div className="temp-block air">
                    <span className="block-label">Present Air Temp</span>
                    <span className="block-val">{area.airTemperature || 34.5}°C</span>
                  </div>

                  <div className="temp-block feels">
                    <span className="block-label">Feels Like</span>
                    <span className="block-val feels-val">{area.feelsLike || 41.2}°C</span>
                  </div>

                  <div className="temp-block surface">
                    <span className="block-label">Surface LST</span>
                    <span className="block-val" style={{ color: lstColor }}>{area.latestMeanLstCelsius}°C</span>
                  </div>
                </div>

                {/* Secondary Air Condition Metrics */}
                <div className="area-submetrics-grid">
                  <div className="submetric-item">
                    <Droplets size={14} className="text-sky-400" />
                    <span>Humidity: <strong>{area.humidity || 76}%</strong></span>
                  </div>

                  <div className="submetric-item">
                    <Wind size={14} className="text-purple-400" />
                    <span>Wind: <strong>{area.windSpeed || 14.2} km/h</strong></span>
                  </div>

                  <div className="submetric-item">
                    <TreePine size={14} style={{ color: getCanopyColor(area.latestCanopyCoverPercentage) }} />
                    <span>Tree Shade: <strong>{area.latestCanopyCoverPercentage}%</strong></span>
                  </div>
                </div>

                <button 
                  className="btn btn-outline-primary btn-block mt-3"
                  onClick={() => onNavigateToWard(area.wardId)}
                >
                  <MapPin size={14} /> Inspect Area Micro-Climate & Trends
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
