import React from 'react';

export const SkeletonCard = () => (
  <div className="skeleton-card animate-pulse">
    <div className="skeleton-line short"></div>
    <div className="skeleton-line large"></div>
    <div className="skeleton-line medium"></div>
  </div>
);

export const SkeletonTableRow = ({ columns = 5 }) => (
  <tr className="skeleton-table-row animate-pulse">
    {Array.from({ length: columns }).map((_, idx) => (
      <td key={idx}>
        <div className="skeleton-line full"></div>
      </td>
    ))}
  </tr>
);

export const MapSpinner = ({ text = "Loading ward data..." }) => (
  <div className="map-spinner-overlay">
    <div className="spinner"></div>
    <span className="spinner-label">{text}</span>
  </div>
);
