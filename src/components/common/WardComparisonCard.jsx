import React, { useState, useEffect } from 'react';
import { GitCompare, Flame, TreePine, Wind, Users, ArrowUpRight } from 'lucide-react';
import { getLSTColor, getLSTSeverityLabel } from '../../utils/heatColorScale.js';

export const WardComparisonCard = ({ wards = [], onNavigateToWard }) => {
  const [wardAId, setWardAId] = useState('');
  const [wardBId, setWardBId] = useState('');

  useEffect(() => {
    if (wards.length >= 2 && !wardAId && !wardBId) {
      const sorted = [...wards].sort((a, b) => b.latestMeanLstCelsius - a.latestMeanLstCelsius);
      setWardAId(sorted[0].wardId); // Hottest ward
      setWardBId(sorted[sorted.length - 1].wardId); // Coolest ward
    }
  }, [wards, wardAId, wardBId]);

  if (wards.length < 2) return null;

  const wardA = wards.find(w => w.wardId === wardAId) || wards[0];
  const wardB = wards.find(w => w.wardId === wardBId) || wards[1];

  const lstDiff = (wardA.latestMeanLstCelsius - wardB.latestMeanLstCelsius).toFixed(2);
  const canopyDiff = (wardA.latestCanopyCoverPercentage - wardB.latestCanopyCoverPercentage).toFixed(1);

  const renderWardColumn = (ward, label, selectedId, onChange) => {
    const lstColor = getLSTColor(ward.latestMeanLstCelsius, true);
    return (
      <div
        style={{
          flex: 1,
          minWidth: '240px',
          background: 'rgba(15, 23, 42, 0.55)',
          border: '1px solid rgba(148, 163, 184, 0.16)',
          borderRadius: '10px',
          padding: '16px'
        }}
      >
        <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '6px' }}>
          {label}
        </label>
        <select
          value={selectedId}
          onChange={(e) => onChange(e.target.value)}
          style={{
            width: '100%',
            padding: '8px 10px',
            borderRadius: '8px',
            background: '#0f172a',
            color: '#f8fafc',
            border: '1px solid rgba(148, 163, 184, 0.25)',
            marginBottom: '14px'
          }}
        >
          {wards.map(w => (
            <option key={w.wardId} value={w.wardId}>
              Ward {w.wardNumber}: {w.wardName} ({w.latestMeanLstCelsius}°C)
            </option>
          ))}
        </select>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '13px' }}>
          <div>
            <div style={{ color: '#94a3b8', fontSize: '11px' }}>Mean Surface LST</div>
            <div style={{ color: lstColor, fontWeight: 700, fontSize: '18px', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Flame size={15} /> {ward.latestMeanLstCelsius}°C
            </div>
            <div style={{ color: lstColor, fontSize: '11px' }}>{getLSTSeverityLabel(ward.latestMeanLstCelsius)}</div>
          </div>
          <div>
            <div style={{ color: '#94a3b8', fontSize: '11px' }}>Tree Canopy (NDVI)</div>
            <div style={{ color: '#10b981', fontWeight: 700, fontSize: '18px', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <TreePine size={15} /> {ward.latestCanopyCoverPercentage}%
            </div>
            <div style={{ color: '#94a3b8', fontSize: '11px' }}>{ward.zoneType || 'Urban Zone'}</div>
          </div>
          <div>
            <div style={{ color: '#94a3b8', fontSize: '11px' }}>Air Quality (AQI)</div>
            <div style={{ color: '#e2e8f0', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Wind size={14} /> {ward.aqi || 85} ({ward.aqiLabel || 'Moderate'})
            </div>
          </div>
          <div>
            <div style={{ color: '#94a3b8', fontSize: '11px' }}>Population</div>
            <div style={{ color: '#e2e8f0', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Users size={14} /> {(ward.population || 0).toLocaleString('en-IN')}
            </div>
          </div>
        </div>

        {onNavigateToWard && (
          <button
            className="btn btn-sm btn-outline-primary"
            style={{ marginTop: '12px', width: '100%', justifyContent: 'center' }}
            onClick={() => onNavigateToWard(ward.wardId)}
          >
            Inspect Ward <ArrowUpRight size={14} />
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="card" style={{ marginBottom: '24px' }}>
      <div className="card-header flex-between" style={{ flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <GitCompare size={18} /> Ward-to-Ward Heat & Canopy Comparison
          </h2>
          <p className="card-subtitle">
            Compare Land Surface Temperature (LST) and NDVI vegetation cover between any two Visakhapatnam wards
          </p>
        </div>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', fontSize: '13px' }}>
          <span style={{ padding: '6px 12px', borderRadius: '999px', background: 'rgba(249, 115, 22, 0.15)', color: '#fb923c', fontWeight: 600 }}>
            Δ LST: {Number(lstDiff) > 0 ? `+${lstDiff}` : lstDiff}°C
          </span>
          <span style={{ padding: '6px 12px', borderRadius: '999px', background: 'rgba(16, 185, 129, 0.15)', color: '#34d399', fontWeight: 600 }}>
            Δ Canopy: {Number(canopyDiff) > 0 ? `+${canopyDiff}` : canopyDiff}%
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
        {renderWardColumn(wardA, 'Hot Zone / Ward A', wardA.wardId, setWardAId)}
        {renderWardColumn(wardB, 'Cool Spot / Ward B', wardB.wardId, setWardBId)}
      </div>
    </div>
  );
};
