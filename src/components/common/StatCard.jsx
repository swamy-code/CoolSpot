import React from 'react';

export const StatCard = ({ title, value, unit, subtitle, icon: Icon, trend, colorScheme = 'blue', onClick }) => {
  return (
    <div className={`stat-card ${colorScheme}`} onClick={onClick} style={{ cursor: onClick ? 'pointer' : 'default' }}>
      <div className="stat-card-header">
        <span className="stat-card-title">{title}</span>
        {Icon && (
          <div className="stat-card-icon-wrapper">
            <Icon size={20} className="stat-card-icon" />
          </div>
        )}
      </div>

      <div className="stat-card-body">
        <div className="stat-value-container">
          <span className="stat-value">{value}</span>
          {unit && <span className="stat-unit">{unit}</span>}
        </div>
      </div>

      {(subtitle || trend) && (
        <div className="stat-card-footer">
          {trend && (
            <span className={`stat-trend ${trend.type}`}>
              {trend.type === 'up' ? '▲' : trend.type === 'down' ? '▼' : '●'} {trend.text}
            </span>
          )}
          {subtitle && <span className="stat-subtitle">{subtitle}</span>}
        </div>
      )}
    </div>
  );
};
