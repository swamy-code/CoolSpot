import React from 'react';
import { Filter, RotateCcw } from 'lucide-react';

export const AlertFilterBar = ({ 
  wards = [], 
  statusFilter, 
  setStatusFilter, 
  severityFilter, 
  setSeverityFilter, 
  wardFilter, 
  setWardFilter,
  onReset
}) => {
  return (
    <div className="filter-bar">
      <div className="filter-bar-title">
        <Filter size={16} />
        <span>Filter Alerts:</span>
      </div>

      <div className="filter-group">
        <select 
          className="filter-select" 
          value={statusFilter} 
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All Statuses (OPEN, ACKNOWLEDGED, RESOLVED)</option>
          <option value="OPEN">🚨 OPEN Alerts</option>
          <option value="ACKNOWLEDGED">⏳ ACKNOWLEDGED Alerts</option>
          <option value="RESOLVED">✅ RESOLVED Alerts</option>
        </select>
      </div>

      <div className="filter-group">
        <select 
          className="filter-select" 
          value={severityFilter} 
          onChange={(e) => setSeverityFilter(e.target.value)}
        >
          <option value="">All Severities</option>
          <option value="CRITICAL">Critical Severity (&gt;43°C Peak)</option>
          <option value="HIGH">High Severity (&gt;41°C LST)</option>
          <option value="MEDIUM">Medium Severity</option>
          <option value="LOW">Low Severity</option>
        </select>
      </div>

      <div className="filter-group">
        <select 
          className="filter-select" 
          value={wardFilter} 
          onChange={(e) => setWardFilter(e.target.value)}
        >
          <option value="">All Pilot Wards</option>
          {wards.map(w => (
            <option key={w.wardId} value={w.wardId}>
              Ward {w.wardNumber}: {w.wardName}
            </option>
          ))}
        </select>
      </div>

      {(statusFilter || severityFilter || wardFilter) && (
        <button className="reset-filters-btn" onClick={onReset} title="Reset Filters">
          <RotateCcw size={14} />
          <span>Reset</span>
        </button>
      )}
    </div>
  );
};
