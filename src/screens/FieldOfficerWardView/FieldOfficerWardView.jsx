import React, { useState, useEffect } from 'react';
import { ApiClient } from '../../api/client.js';
import { fetchLiveWardsWeather } from '../../api/weatherApi.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { HeatTrendChart } from '../../components/charts/HeatTrendChart.jsx';
import { ErrorBanner } from '../../components/common/ErrorBanner.jsx';
import { getLSTColor, getCanopyColor, getAlertSeverityBadge } from '../../utils/heatColorScale.js';
import { formatDateTime } from '../../utils/dateFormat.js';
import { 
  Smartphone, 
  Flame, 
  TreePine, 
  BellRing, 
  CheckCircle2, 
  ChevronDown, 
  ChevronUp, 
  MapPin, 
  Activity,
  AlertTriangle
} from 'lucide-react';

export const FieldOfficerWardView = () => {
  const { wardId: assignedWardId, user } = useAuth();
  const targetWardId = assignedWardId || 'w-104'; // Default Gajuwaka Ward 45 for Field Officer

  const [ward, setWard] = useState(null);
  const [heatReadings, setHeatReadings] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);
  
  // Expanded inline chart state
  const [showInlineTrend, setShowInlineTrend] = useState(false);
  const [actionSuccess, setActionSuccess] = useState(null);
  const [processingId, setProcessingId] = useState(null);

  const loadFieldOfficerData = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [wRes, hRes, aRes] = await Promise.all([
        ApiClient.getWardById(targetWardId),
        ApiClient.getWardHeatReadings(targetWardId),
        ApiClient.getAlerts({ wardId: targetWardId })
      ]);
      const liveMap = await fetchLiveWardsWeather([wRes.ward]);
      const mergedWard = liveMap[wRes.ward.wardId]
        ? { ...wRes.ward, ...liveMap[wRes.ward.wardId] }
        : wRes.ward;
      setWard(mergedWard);
      setHeatReadings(hRes.heatReadings);
      setAlerts(aRes.alerts);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load assigned ward data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFieldOfficerData();
  }, [targetWardId]);

  const handleAcknowledge = async (alertId) => {
    setProcessingId(alertId);
    try {
      await ApiClient.acknowledgeAlert(alertId);
      setActionSuccess(`Alert acknowledged successfully.`);
      setTimeout(() => setActionSuccess(null), 3000);
      loadFieldOfficerData();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to acknowledge alert.');
    } finally {
      setProcessingId(null);
    }
  };

  if (loading) {
    return (
      <div className="mobile-ward-container">
        <div className="skeleton-card animate-pulse" style={{ height: 280 }}></div>
      </div>
    );
  }

  if (errorMsg || !ward) {
    return (
      <div className="mobile-ward-container">
        <ErrorBanner message={errorMsg || 'Assigned ward not found.'} onRetry={loadFieldOfficerData} />
      </div>
    );
  }

  const lstColor = getLSTColor(ward.latestMeanLstCelsius, true);
  const openAlerts = alerts.filter(a => a.status === 'OPEN' || a.status === 'ACKNOWLEDGED');

  return (
    <div className="mobile-ward-container">
      {/* Mobile Header Banner */}
      <div className="mobile-ward-header">
        <div className="mobile-badge-row" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span className="mobile-role-pill">
            <Smartphone size={12} /> Field Officer Mobile View
          </span>
          <span className="mobile-ward-num">• Ward {ward.wardNumber}</span>
        </div>

        <h1 className="mobile-ward-title">{ward.wardName}</h1>
        <p className="mobile-ward-subtitle">Assigned Field Territory • Visakhapatnam Urban Forestry</p>
      </div>

      {actionSuccess && (
        <div className="toast-success mb-4">
          <CheckCircle2 size={18} />
          <span>{actionSuccess}</span>
        </div>
      )}

      {/* Primary Current Heat Status Card (Live Air Temp & Satellite LST) */}
      <div className="mobile-status-card heat-accent mb-4">
        <div className="status-card-header">
          <span className="status-card-label">Live Air Temp • Daytime Satellite LST</span>
          <Flame size={28} style={{ color: lstColor }} />
        </div>

        <div className="status-main-val" style={{ color: lstColor, display: 'flex', alignItems: 'baseline', gap: '1rem', flexWrap: 'wrap' }}>
          <span>{ward.airTemperature ?? ward.latestMeanLstCelsius}°C <small style={{ fontSize: '0.9rem', color: '#94a3b8', fontWeight: 500 }}>Live Air</small></span>
          <span style={{ fontSize: '1.35rem', color: '#cbd5e1', fontWeight: 600 }}>{ward.latestMeanLstCelsius}°C <small style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>Surface LST</small></span>
        </div>

        <div className="status-trend-bar">
          <span className="trend-arrow">Feels like {ward.feelsLike ?? ward.airTemperature}°C • Humidity {ward.humidity ?? '--'}%</span>
          <span className="sensor-source">Open-Meteo Live • Landsat 9</span>
        </div>

        <button 
          className="btn btn-outline-primary btn-block mt-3"
          onClick={() => setShowInlineTrend(!showInlineTrend)}
        >
          <Activity size={16} /> 
          {showInlineTrend ? 'Hide Heat History' : 'View Heat History Trend'}
          {showInlineTrend ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>
      </div>

      {/* Expandable Inline Heat History Chart */}
      {showInlineTrend && (
        <div className="card inline-chart-card mb-4">
          <h3 className="card-title text-sm mb-2">Historical Thermal LST (°C)</h3>
          <HeatTrendChart data={heatReadings} criticalThreshold={41.0} />
        </div>
      )}

      {/* Tree Canopy Card */}
      <div className="mobile-status-card canopy-accent mb-4">
        <div className="status-card-header">
          <span className="status-card-label">Tree Canopy Coverage</span>
          <TreePine size={28} style={{ color: getCanopyColor(ward.latestCanopyCoverPercentage) }} />
        </div>

        <div className="status-main-val">
          {ward.latestCanopyCoverPercentage}%
        </div>

        <div className="status-trend-bar">
          <span>Target City Floor: 15.0%</span>
          <span className="canopy-status-text">
            {ward.latestCanopyCoverPercentage < 15 ? '⚠️ Canopy Deficit' : '✅ Nominal Canopy'}
          </span>
        </div>
      </div>

      {/* Open Alerts List Scoped to this Ward */}
      <div className="card open-alerts-mobile-card mb-6">
        <div className="card-header flex-between">
          <h2 className="card-title text-base flex-align">
            <BellRing size={18} className="mr-2 text-red-400" /> 
            Open Ward Alerts ({openAlerts.length})
          </h2>
        </div>

        {openAlerts.length === 0 ? (
          <div className="empty-state py-4">
            <CheckCircle2 size={32} className="text-green-400 mb-2" />
            <p className="text-sm text-muted">No open alerts for Ward {ward.wardNumber}. Status nominal!</p>
          </div>
        ) : (
          <div className="mobile-alerts-list">
            {openAlerts.map(alert => {
              const severityBadge = getAlertSeverityBadge(alert.severity);

              return (
                <div key={alert.alertId} className="mobile-alert-item">
                  <div className="alert-item-header">
                    <span 
                      className="severity-pill"
                      style={{ backgroundColor: severityBadge.bg, color: severityBadge.color, borderColor: severityBadge.border }}
                    >
                      {severityBadge.label}
                    </span>
                    <span className="alert-time">{formatDateTime(alert.triggeredAt)}</span>
                  </div>

                  <p className="alert-item-msg">{alert.message}</p>

                  {alert.status === 'OPEN' ? (
                    <button
                      className="btn btn-sm btn-primary btn-block mt-2"
                      onClick={() => handleAcknowledge(alert.alertId)}
                      disabled={processingId === alert.alertId}
                    >
                      <CheckCircle2 size={14} /> Acknowledge Alert
                    </button>
                  ) : (
                    <div className="alert-acknowledged-tag">
                      ✓ Acknowledged (Action in Progress)
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
