import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export const ErrorBanner = ({ message, onRetry }) => {
  return (
    <div className="error-banner">
      <div className="error-banner-content">
        <AlertTriangle size={20} className="error-icon" />
        <span className="error-message">{message || "An unexpected error occurred."}</span>
      </div>
      {onRetry && (
        <button className="error-retry-btn" onClick={onRetry}>
          <RefreshCw size={14} />
          <span>Retry</span>
        </button>
      )}
    </div>
  );
};
