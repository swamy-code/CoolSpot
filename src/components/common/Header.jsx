import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { ApiClient } from '../../api/client.js';
import { 
  Flame, 
  UserCheck, 
  LogOut, 
  RefreshCw, 
  ShieldAlert, 
  SlidersHorizontal,
  Layers,
  Sparkles,
  CheckCircle2
} from 'lucide-react';

export const Header = ({ onDataIngested }) => {
  const { user, logout, role } = useAuth();
  const [ingesting, setIngesting] = useState(false);
  const [ingestSuccess, setIngestSuccess] = useState(null);

  const handleIngestSatelliteData = async () => {
    setIngesting(true);
    setIngestSuccess(null);
    try {
      const res = await ApiClient.triggerSatelliteIngestion();
      setIngestSuccess(res.message);
      if (onDataIngested) onDataIngested();
      setTimeout(() => setIngestSuccess(null), 4000);
    } catch (err) {
      console.error(err);
    } finally {
      setIngesting(false);
    }
  };

  const getRoleBadgeColor = (userRole) => {
    switch (userRole) {
      case 'ADMIN': return { bg: '#8b5cf6', text: '#ffffff' };
      case 'SUPERVISOR': return { bg: '#3b82f6', text: '#ffffff' };
      case 'ANALYST': return { bg: '#10b981', text: '#ffffff' };
      case 'FIELD_OFFICER': return { bg: '#f59e0b', text: '#ffffff' };
      default: return { bg: '#64748b', text: '#ffffff' };
    }
  };

  const badgeStyle = getRoleBadgeColor(role);

  return (
    <header className="header-bar">
      <div className="header-brand">
        <div className="brand-logo-container">
          <Flame className="brand-icon" />
        </div>
        <div className="brand-titles">
          <span className="brand-title">CoolSpot Vizag</span>
          <span className="brand-subtitle">GVMC Urban Heat & Canopy Intelligence</span>
        </div>
      </div>

      <div className="header-actions">
        {/* Earth Engine Ingestion Simulator Trigger */}
        <button 
          className={`ingest-button ${ingesting ? 'spinning' : ''}`}
          onClick={handleIngestSatelliteData}
          disabled={ingesting}
          title="Simulate Google Earth Engine Landsat 8/9 Thermal & NDVI Ingestion"
        >
          <RefreshCw className={`button-icon ${ingesting ? 'animate-spin' : ''}`} />
          <span>{ingesting ? 'Syncing Earth Engine...' : 'Sync Satellite Data'}</span>
        </button>

        {/* User Info Badge */}
        {user && (
          <div className="user-profile-badge">
            <div className="user-avatar">
              <UserCheck size={16} />
            </div>
            <div className="user-details">
              <span className="user-name">{user.fullName}</span>
              <span className="role-tag" style={{ backgroundColor: badgeStyle.bg, color: badgeStyle.text }}>
                {user.role} {user.wardId ? `(Ward ${user.wardId})` : ''}
              </span>
            </div>
          </div>
        )}

        {/* Logout Button */}
        <button className="logout-button" onClick={logout} title="Sign Out">
          <LogOut size={18} />
          <span className="logout-text">Sign Out</span>
        </button>
      </div>

      {ingestSuccess && (
        <div className="ingest-toast">
          <CheckCircle2 size={16} className="toast-icon" />
          <span>{ingestSuccess}</span>
        </div>
      )}
    </header>
  );
};
