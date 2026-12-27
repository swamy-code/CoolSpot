import React, { useState, useEffect } from 'react';
import { ApiClient } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { AlertFilterBar } from '../../components/forms/AlertFilterBar.jsx';
import { ErrorBanner } from '../../components/common/ErrorBanner.jsx';
import { getAlertSeverityBadge } from '../../utils/heatColorScale.js';
import { formatDateTime } from '../../utils/dateFormat.js';
import { 
  BellRing, 
  CheckCircle2, 
  CheckCheck, 
  AlertTriangle, 
  Clock, 
  MapPin, 
  ShieldAlert,
  Inbox
} from 'lucide-react';

export const AlertsScreen = ({ onNavigateToWard }) => {
  const { role, wardId: userWardId } = useAuth();
  const [alerts, setAlerts] = useState([]);
  const [wards, setWards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);
  const [actionSuccess, setActionSuccess] = useState(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');
  const [wardFilter, setWardFilter] = useState('');

  // Selected Alert for Detail Panel
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [processingId, setProcessingId] = useState(null);

  const loadAlerts = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [alertsRes, wardsRes] = await Promise.all([
        ApiClient.getAlerts({
          status: statusFilter,
          severity: severityFilter,
          wardId: wardFilter
        }),
        ApiClient.getWards()
      ]);
      setAlerts(alertsRes.alerts);
      setWards(wardsRes.wards);
      if (alertsRes.alerts.length > 0 && !selectedAlert) {
        setSelectedAlert(alertsRes.alerts[0]);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Unable to load heat alerts.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAlerts();
  }, [statusFilter, severityFilter, wardFilter]);

  const handleAcknowledge = async (alertId) => {
    setProcessingId(alertId);
    setErrorMsg(null);
    try {
      const res = await ApiClient.acknowledgeAlert(alertId);
      setActionSuccess(`Alert ${alertId} marked as ACKNOWLEDGED.`);
      setTimeout(() => setActionSuccess(null), 3000);
      loadAlerts();
      if (selectedAlert?.alertId === alertId) {
        setSelectedAlert(res.alert);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to acknowledge alert.');
    } finally {
      setProcessingId(null);
    }
  };

  const handleResolve = async (alertId) => {
    setProcessingId(alertId);
    setErrorMsg(null);
    try {
      const res = await ApiClient.resolveAlert(alertId);
      setActionSuccess(`Alert ${alertId} marked as RESOLVED.`);
      setTimeout(() => setActionSuccess(null), 3000);
      loadAlerts();
      if (selectedAlert?.alertId === alertId) {
        setSelectedAlert(res.alert);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to resolve alert.');
    } finally {
      setProcessingId(null);
    }
  };

  const resetFilters = () => {
    setStatusFilter('');
    setSeverityFilter('');
    setWardFilter('');
  };

  const getWardName = (wId) => {
    const found = wards.find(w => w.wardId === wId);
    return found ? `${found.wardName} (Ward ${found.wardNumber})` : wId;
  };

  return (
    <div className="alerts-screen">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Automatic Heat Alerts Triage</h1>
          <p className="page-subtitle">
            Real-time notifications triggered when satellite thermal LST or tree canopy thresholds cross configured rules
          </p>
        </div>
      </div>

      {errorMsg && <ErrorBanner message={errorMsg} />}

      {actionSuccess && (
        <div className="toast-success">
          <CheckCircle2 size={18} />
          <span>{actionSuccess}</span>
        </div>
      )}

      {/* Filter Bar */}
      <AlertFilterBar
        wards={wards}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        severityFilter={severityFilter}
        setSeverityFilter={setSeverityFilter}
        wardFilter={wardFilter}
        setWardFilter={setWardFilter}
        onReset={resetFilters}
      />

      {/* Triage Layout: Left List + Right Detail Panel */}
      <div className="alerts-triage-grid">
        {/* Alerts List (Cards) */}
        <div className="alerts-list-column">
          {loading ? (
            <div className="skeleton-card animate-pulse" style={{ height: 200 }}></div>
          ) : alerts.length === 0 ? (
            <div className="empty-state card">
              <Inbox size={48} className="empty-icon text-muted" />
              <h3>No open alerts — all wards nominal</h3>
              <p className="text-muted">No heat or canopy threshold breaches match your active filters.</p>
            </div>
          ) : (
            alerts.map(alert => {
              const severityBadge = getAlertSeverityBadge(alert.severity);
              const isSelected = selectedAlert?.alertId === alert.alertId;

              return (
                <div
                  key={alert.alertId}
                  className={`alert-card ${isSelected ? 'selected' : ''}`}
                  onClick={() => setSelectedAlert(alert)}
                >
                  <div className="alert-card-header">
                    <span 
                      className="severity-pill" 
                      style={{ backgroundColor: severityBadge.bg, color: severityBadge.color, borderColor: severityBadge.border }}
                    >
                      {severityBadge.label} Severity
                    </span>
                    <span className={`alert-status-badge ${alert.status.toLowerCase()}`}>
                      {alert.status}
                    </span>
                  </div>

                  <h3 className="alert-card-title">{alert.message}</h3>

                  <div className="alert-card-footer">
                    <span className="alert-ward-link" onClick={(e) => { e.stopPropagation(); onNavigateToWard(alert.wardId); }}>
                      <MapPin size={14} /> {getWardName(alert.wardId)}
                    </span>
                    <span className="alert-time">
                      <Clock size={12} /> {formatDateTime(alert.triggeredAt)}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Selected Alert Detail Panel */}
        <div className="alert-detail-panel card">
          {selectedAlert ? (
            <div className="detail-panel-content">
              <div className="detail-panel-header">
                <span 
                  className="severity-pill large"
                  style={{ 
                    backgroundColor: getAlertSeverityBadge(selectedAlert.severity).bg, 
                    color: getAlertSeverityBadge(selectedAlert.severity).color,
                    borderColor: getAlertSeverityBadge(selectedAlert.severity).border 
                  }}
                >
                  {selectedAlert.severity} Severity Alert
                </span>
                <span className={`alert-status-badge ${selectedAlert.status.toLowerCase()}`}>
                  Status: {selectedAlert.status}
                </span>
              </div>

              <h2 className="detail-alert-title">{selectedAlert.message}</h2>

              <div className="detail-meta-grid">
                <div className="meta-box">
                  <span className="meta-label">Target Ward</span>
                  <span className="meta-value ward-click" onClick={() => onNavigateToWard(selectedAlert.wardId)}>
                    <MapPin size={14} /> {getWardName(selectedAlert.wardId)}
                  </span>
                </div>

                <div className="meta-box">
                  <span className="meta-label">Trigger Rule</span>
                  <span className="meta-value">{selectedAlert.alertType.replace(/_/g, ' ')}</span>
                </div>

                <div className="meta-box">
                  <span className="meta-label">Triggered At</span>
                  <span className="meta-value">{formatDateTime(selectedAlert.triggeredAt)}</span>
                </div>

                {selectedAlert.acknowledgedAt && (
                  <div className="meta-box">
                    <span className="meta-label">Acknowledged At</span>
                    <span className="meta-value">{formatDateTime(selectedAlert.acknowledgedAt)}</span>
                  </div>
                )}
              </div>

              {/* Action Buttons with Validation (Cannot resolve before acknowledging) */}
              <div className="detail-action-buttons">
                {selectedAlert.status === 'OPEN' && (
                  <button
                    className="btn btn-primary btn-block"
                    onClick={() => handleAcknowledge(selectedAlert.alertId)}
                    disabled={processingId === selectedAlert.alertId}
                  >
                    <CheckCircle2 size={16} /> Acknowledge Alert (Mark as Actioned)
                  </button>
                )}

                {selectedAlert.status === 'ACKNOWLEDGED' && (role === 'SUPERVISOR' || role === 'ADMIN') && (
                  <button
                    className="btn btn-success btn-block"
                    onClick={() => handleResolve(selectedAlert.alertId)}
                    disabled={processingId === selectedAlert.alertId}
                  >
                    <CheckCheck size={16} /> Mark Alert RESOLVED (Field Issue Addressed)
                  </button>
                )}

                {selectedAlert.status === 'ACKNOWLEDGED' && role === 'ANALYST' && (
                  <div className="analyst-notice p-3 bg-amber-950/40 border border-amber-800/60 rounded text-amber-300 text-xs">
                    ⚠️ Alert resolution requires SUPERVISOR or ADMIN privilege (PRD Section 13.18). Logged in as ANALYST.
                  </div>
                )}

                {selectedAlert.status === 'RESOLVED' && (
                  <div className="resolved-notice">
                    <CheckCircle2 size={18} className="text-green-400" />
                    <span>This alert was verified and resolved on {formatDateTime(selectedAlert.resolvedAt)}.</span>
                  </div>
                )}

                {/* Validation note for RESOLVE button if still OPEN */}
                {selectedAlert.status === 'OPEN' && (
                  <button
                    className="btn btn-secondary btn-block disabled-resolve-btn"
                    disabled
                    title="Alert must be acknowledged before it can be resolved"
                  >
                    Resolve Alert (Acknowledge First)
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="empty-detail-state">
              <ShieldAlert size={40} className="text-muted mb-2" />
              <p>Select an alert from the list to view detailed triage actions</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
