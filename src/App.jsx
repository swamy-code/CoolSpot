import React, { useState, useEffect, useCallback } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { ApiClient } from './api/client.js';
import { Header } from './components/common/Header.jsx';
import { Sidebar } from './components/common/Sidebar.jsx';
import { BottomTabBar } from './components/common/BottomTabBar.jsx';
import { LoginForm } from './components/forms/LoginForm.jsx';
import { CommissionerDashboard } from './screens/CommissionerDashboard/CommissionerDashboard.jsx';
import { WardDetailScreen } from './screens/WardDetailScreen/WardDetailScreen.jsx';
import { AlertsScreen } from './screens/AlertsScreen/AlertsScreen.jsx';
import { InterventionsManagementScreen } from './screens/InterventionsManagementScreen/InterventionsManagementScreen.jsx';
import { FieldOfficerWardView } from './screens/FieldOfficerWardView/FieldOfficerWardView.jsx';
import { AdminUserManagementScreen } from './screens/AdminUserManagement/AdminUserManagementScreen.jsx';
import { VizagAreasWeatherScreen } from './screens/VizagAreasWeatherScreen/VizagAreasWeatherScreen.jsx';

const AppContent = () => {
  const { isAuthenticated, role, wardId } = useAuth();
  
  // Navigation State
  const [activeTab, setActiveTab] = useState(role === 'FIELD_OFFICER' ? 'field-ward' : 'dashboard');
  const [selectedWardId, setSelectedWardId] = useState(null);
  const [prefillWardForIntervention, setPrefillWardForIntervention] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [openAlertsCount, setOpenAlertsCount] = useState(0);

  const refreshOpenAlertsCount = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const res = await ApiClient.getAlerts({
        status: 'OPEN',
        userRole: role,
        userWardId: wardId
      });
      setOpenAlertsCount((res.alerts || []).length);
    } catch {
      // Keep previous count on transient errors
    }
  }, [isAuthenticated, role, wardId]);

  useEffect(() => {
    if (role === 'FIELD_OFFICER' && (activeTab === 'dashboard' || activeTab === 'interventions' || activeTab === 'admin-users')) {
      setActiveTab('field-ward');
    }
  }, [role, activeTab]);

  useEffect(() => {
    refreshOpenAlertsCount();
  }, [refreshOpenAlertsCount, activeTab, refreshKey]);

  if (!isAuthenticated) {
    return (
      <div className="login-page-container">
        <LoginForm onSuccess={(user) => {
          if (user.role === 'FIELD_OFFICER') {
            setActiveTab('field-ward');
          } else {
            setActiveTab('dashboard');
          }
        }} />
      </div>
    );
  }

  // Navigation Helpers
  const handleNavigateToWard = (wId) => {
    setSelectedWardId(wId);
    setActiveTab('ward-detail');
  };

  const handleNavigateToIntervention = (wId) => {
    setPrefillWardForIntervention(wId);
    setActiveTab('interventions');
  };

  return (
    <div className="app-layout">
      <Header onDataIngested={() => {
        setRefreshKey(prev => prev + 1);
      }} />

      <div className="app-body">
        <Sidebar 
          activeTab={activeTab} 
          setActiveTab={(tab) => {
            setActiveTab(tab);
            if (tab !== 'ward-detail') setSelectedWardId(null);
          }}
          activeAlertsCount={openAlertsCount}
        />

        <main className="main-content">
          {/* Role-based Route Guards & Outlet */}
          {role === 'FIELD_OFFICER' && activeTab === 'field-ward' && (
            <FieldOfficerWardView key={`field-${refreshKey}`} />
          )}

          {activeTab === 'all-areas' && (
            <VizagAreasWeatherScreen 
              key={`areas-${refreshKey}`}
              onNavigateToWard={handleNavigateToWard}
            />
          )}

          {activeTab === 'dashboard' && role !== 'FIELD_OFFICER' && (
            <CommissionerDashboard 
              key={`dash-${refreshKey}`}
              onNavigateToWard={handleNavigateToWard}
              onNavigateToIntervention={handleNavigateToIntervention}
            />
          )}

          {activeTab === 'ward-detail' && selectedWardId && (
            <WardDetailScreen 
              key={`ward-${selectedWardId}-${refreshKey}`}
              wardId={selectedWardId} 
              onBack={() => setActiveTab(role === 'FIELD_OFFICER' ? 'field-ward' : 'dashboard')}
              onOpenInterventionModal={() => handleNavigateToIntervention(selectedWardId)}
            />
          )}

          {activeTab === 'alerts' && (
            <AlertsScreen 
              key={`alerts-${refreshKey}`}
              onNavigateToWard={handleNavigateToWard}
            />
          )}

          {activeTab === 'interventions' && role !== 'FIELD_OFFICER' && (
            <InterventionsManagementScreen 
              key={`interventions-${refreshKey}`}
              prefillWardId={prefillWardForIntervention}
              onNavigateToWard={handleNavigateToWard}
            />
          )}

          {activeTab === 'admin-users' && role === 'ADMIN' && (
            <AdminUserManagementScreen key={`admin-${refreshKey}`} />
          )}
        </main>
      </div>

      <BottomTabBar 
        activeTab={activeTab} 
        setActiveTab={(tab) => {
          setActiveTab(tab);
          if (tab !== 'ward-detail') setSelectedWardId(null);
        }}
        activeAlertsCount={openAlertsCount}
      />
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}