import React from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { LayoutDashboard, Bell, TreePine, Smartphone } from 'lucide-react';

export const BottomTabBar = ({ activeTab, setActiveTab, activeAlertsCount = 0 }) => {
  const { role } = useAuth();
  const isFieldOfficer = role === 'FIELD_OFFICER';

  return (
    <nav className="bottom-tab-bar">
      {!isFieldOfficer && (
        <button
          className={`bottom-tab ${activeTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => setActiveTab('dashboard')}
        >
          <LayoutDashboard size={20} />
          <span>Dashboard</span>
        </button>
      )}

      {isFieldOfficer && (
        <button
          className={`bottom-tab ${activeTab === 'field-ward' ? 'active' : ''}`}
          onClick={() => setActiveTab('field-ward')}
        >
          <Smartphone size={20} />
          <span>My Ward</span>
        </button>
      )}

      <button
        className={`bottom-tab ${activeTab === 'alerts' ? 'active' : ''}`}
        onClick={() => setActiveTab('alerts')}
      >
        <div className="icon-badge-wrapper">
          <Bell size={20} />
          {activeAlertsCount > 0 && <span className="tab-badge">{activeAlertsCount}</span>}
        </div>
        <span>Alerts</span>
      </button>

      {!isFieldOfficer && (
        <button
          className={`bottom-tab ${activeTab === 'interventions' ? 'active' : ''}`}
          onClick={() => setActiveTab('interventions')}
        >
          <TreePine size={20} />
          <span>Interventions</span>
        </button>
      )}
    </nav>
  );
};
