import React from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { 
  LayoutDashboard, 
  Bell, 
  TreePine, 
  MapPin, 
  ShieldCheck, 
  Smartphone,
  Compass
} from 'lucide-react';

export const Sidebar = ({ activeTab, setActiveTab, activeAlertsCount = 0 }) => {
  const { role, wardId } = useAuth();

  const isFieldOfficer = role === 'FIELD_OFFICER';

  return (
    <aside className="app-sidebar">
      <div className="sidebar-nav-group">
        <span className="sidebar-section-title">Navigation</span>
        
        {!isFieldOfficer && (
          <button
            className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveTab('dashboard')}
          >
            <LayoutDashboard className="nav-icon" />
            <span>Commissioner Dashboard</span>
          </button>
        )}

        <button
          className={`nav-item ${activeTab === 'all-areas' ? 'active' : ''}`}
          onClick={() => setActiveTab('all-areas')}
        >
          <Compass className="nav-icon text-sky-400" />
          <span>All Vizag Areas Weather</span>
        </button>

        {isFieldOfficer && (
          <button
            className={`nav-item ${activeTab === 'field-ward' ? 'active' : ''}`}
            onClick={() => setActiveTab('field-ward')}
          >
            <Smartphone className="nav-icon" />
            <span>My Ward (Gajuwaka)</span>
          </button>
        )}

        <button
          className={`nav-item ${activeTab === 'alerts' ? 'active' : ''}`}
          onClick={() => setActiveTab('alerts')}
        >
          <div className="nav-icon-wrapper">
            <Bell className="nav-icon" />
            {activeAlertsCount > 0 && (
              <span className="alert-badge-count">{activeAlertsCount}</span>
            )}
          </div>
          <span>Heat Alerts Triage</span>
        </button>

        {!isFieldOfficer && (
          <button
            className={`nav-item ${activeTab === 'interventions' ? 'active' : ''}`}
            onClick={() => setActiveTab('interventions')}
          >
            <TreePine className="nav-icon" />
            <span>Cooling Interventions</span>
          </button>
        )}

        {role === 'ADMIN' && (
          <button
            className={`nav-item ${activeTab === 'admin-users' ? 'active' : ''}`}
            onClick={() => setActiveTab('admin-users')}
          >
            <ShieldCheck className="nav-icon" />
            <span>User & Threshold Admin</span>
          </button>
        )}
      </div>

      <div className="sidebar-footer">
        <div className="system-status-box">
          <div className="status-indicator live"></div>
          <div className="status-info">
            <span className="status-title">Landsat 8/9 Active</span>
            <span className="status-subtitle">24 Pilot Wards Monitored</span>
          </div>
        </div>
      </div>
    </aside>
  );
};
