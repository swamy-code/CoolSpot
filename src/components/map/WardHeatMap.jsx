import React, { useState } from 'react';
import { MapContainer, TileLayer, Polygon, Tooltip } from 'react-leaflet';
import { getLSTColor, getCanopyColor, getLSTSeverityLabel } from '../../utils/heatColorScale.js';
import { MapSpinner } from '../common/Skeleton.jsx';
import { 
  Flame, 
  TreePine, 
  Search, 
  Thermometer,
  Wind
} from 'lucide-react';

export const WardHeatMap = ({ wards = [], onSelectWard, loading = false }) => {
  const [showCanopyOverlay, setShowCanopyOverlay] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [hoveredWard, setHoveredWard] = useState(null);
  const [selectedWardId, setSelectedWardId] = useState(null);

  // Filter wards by search query
  const filteredWards = wards.filter(w => 
    w.wardName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    w.wardNumber.toString().includes(searchQuery)
  );

  const handleWardClick = (ward) => {
    setSelectedWardId(ward.wardId);
    if (onSelectWard) onSelectWard(ward.wardId);
  };

  return (
    <div className="ward-heat-map-container">
      {/* Map Control Bar */}
      <div className="map-toolbar">
        <div className="map-toolbar-left">
          <div className="search-input-wrapper">
            <Search size={16} className="search-icon" />
            <input
              type="text"
              placeholder="Search Vizag ward (e.g. Gajuwaka, 45)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="map-search-input"
            />
          </div>
        </div>

        <div className="map-toolbar-right">
          {/* Canopy Overlay Toggle */}
          <button
            className={`canopy-toggle-btn ${showCanopyOverlay ? 'active' : ''}`}
            onClick={() => setShowCanopyOverlay(!showCanopyOverlay)}
            title="Toggle Landsat NDVI Tree Canopy Layer"
          >
            <TreePine size={16} />
            <span>{showCanopyOverlay ? 'Tree Canopy View (NDVI)' : 'Heat Map View (LST °C)'}</span>
          </button>
        </div>
      </div>

      {/* Interactive Leaflet GIS Map */}
      <div className="map-canvas-wrapper" style={{ position: 'relative', height: '420px', borderRadius: '10px', overflow: 'hidden' }}>
        {loading && <MapSpinner text="Loading Landsat thermal raster data..." />}

        <MapContainer
          center={[17.72, 83.26]}
          zoom={11}
          scrollWheelZoom={true}
          style={{ height: '100%', width: '100%', background: '#0f172a', zIndex: 1 }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {filteredWards.map(ward => {
            const coords = ward.boundaryGeojson?.coordinates?.[0] || [];
            if (!coords.length) return null;

            // Convert GeoJSON [lon, lat] to Leaflet [lat, lon]
            const positions = coords.map(([lon, lat]) => [lat, lon]);

            const lst = ward.latestMeanLstCelsius;
            const canopy = ward.latestCanopyCoverPercentage;
            const fillColor = showCanopyOverlay
              ? getCanopyColor(canopy)
              : getLSTColor(lst, true);

            const isHovered = hoveredWard?.wardId === ward.wardId;
            const isSelected = selectedWardId === ward.wardId;

            return (
              <Polygon
                key={ward.wardId}
                positions={positions}
                pathOptions={{
                  fillColor,
                  fillOpacity: isHovered || isSelected ? 0.85 : 0.62,
                  color: isSelected ? '#ffffff' : isHovered ? '#fbbf24' : '#0f172a',
                  weight: isSelected ? 3 : isHovered ? 2.5 : 1.5
                }}
                eventHandlers={{
                  mouseover: () => setHoveredWard(ward),
                  mouseout: () => setHoveredWard(prev => (prev?.wardId === ward.wardId ? null : prev)),
                  click: () => handleWardClick(ward)
                }}
              >
                <Tooltip sticky>
                  <div style={{ fontSize: '12px', lineHeight: 1.4 }}>
                    <strong>{ward.wardName}</strong> (Ward {ward.wardNumber})<br />
                    LST: <strong>{lst}°C</strong> · Canopy: <strong>{canopy}%</strong>
                  </div>
                </Tooltip>
              </Polygon>
            );
          })}
        </MapContainer>

        {/* Hover Summary Card Overlay */}
        {hoveredWard && (
          <div className="map-tooltip" style={{ zIndex: 500, pointerEvents: 'none' }}>
            <div className="tooltip-header">
              <span className="tooltip-title">{hoveredWard.wardName}</span>
              <span className="tooltip-badge">Ward {hoveredWard.wardNumber}</span>
            </div>
            <div className="tooltip-metrics">
              <div className="tooltip-metric">
                <Thermometer size={14} className="text-orange-400" />
                <span>Present Air Temp: <strong>{hoveredWard.airTemperature || 34.5}°C</strong> (Feels {hoveredWard.feelsLike || 41.2}°C)</span>
              </div>
              <div className="tooltip-metric">
                <Flame size={14} className="metric-icon heat" />
                <span>Surface LST: <strong>{hoveredWard.latestMeanLstCelsius}°C</strong></span>
              </div>
              <div className="tooltip-metric">
                <Wind size={14} className="text-purple-400" />
                <span>Air Quality (AQI): <strong>{hoveredWard.aqi || 85}</strong> ({hoveredWard.aqiLabel || "Moderate"})</span>
              </div>
              <div className="tooltip-metric">
                <TreePine size={14} className="metric-icon canopy" />
                <span>Tree Canopy: <strong>{hoveredWard.latestCanopyCoverPercentage}%</strong></span>
              </div>
              <div className="tooltip-category" style={{ color: getLSTColor(hoveredWard.latestMeanLstCelsius, true) }}>
                ● {getLSTSeverityLabel(hoveredWard.latestMeanLstCelsius)} ({hoveredWard.zoneType || "Urban Area"})
              </div>
            </div>
            <div className="tooltip-prompt">Click polygon to view complete micro-climate breakdown</div>
          </div>
        )}
      </div>

      {/* Map Legend Footer */}
      <div className="map-legend">
        <div className="legend-title">
          {showCanopyOverlay ? 'Tree Canopy Cover % (NDVI)' : 'Land Surface Temperature LST (°C)'}
        </div>

        {!showCanopyOverlay ? (
          <div className="legend-gradient-bar">
            <div className="legend-step cool"><span className="legend-val">&lt; 35°C</span> Cool</div>
            <div className="legend-step warm"><span className="legend-val">35-38°C</span> Moderate</div>
            <div className="legend-step high"><span className="legend-val">38-41°C</span> High</div>
            <div className="legend-step critical"><span className="legend-val">41-43°C</span> Critical</div>
            <div className="legend-step hazardous"><span className="legend-val">&gt; 43°C</span> Hazardous</div>
          </div>
        ) : (
          <div className="legend-gradient-bar canopy">
            <div className="legend-step canopy-high"><span className="legend-val">&gt; 30%</span> Dense Canopy</div>
            <div className="legend-step canopy-med"><span className="legend-val">18-30%</span> Moderate</div>
            <div className="legend-step canopy-low"><span className="legend-val">12-18%</span> Low Canopy</div>
            <div className="legend-step canopy-critical"><span className="legend-val">&lt; 12%</span> Deforested</div>
          </div>
        )}
      </div>
    </div>
  );
};
