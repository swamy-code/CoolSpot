import React, { useState, useEffect } from 'react';
import { ApiClient } from '../../api/client.js';
import { HeatTrendChart } from '../../components/charts/HeatTrendChart.jsx';
import { ErrorBanner } from '../../components/common/ErrorBanner.jsx';
import { Modal } from '../../components/common/Modal.jsx';
import { InterventionForm } from '../../components/forms/InterventionForm.jsx';
import { getLSTColor, getCanopyColor, getInterventionStatusBadge } from '../../utils/heatColorScale.js';
import { formatINR, formatDate } from '../../utils/dateFormat.js';
import { 
  ArrowLeft, 
  Flame, 
  TreePine, 
  PlusCircle, 
  Users, 
  Maximize2, 
  CheckCircle2, 
  Clock, 
  Calendar 
} from 'lucide-react';

export const WardDetailScreen = ({ wardId, onBack, onOpenInterventionModal }) => {
  const [ward, setWard] = useState(null);
  const [heatReadings, setHeatReadings] = useState([]);
  const [canopyData, setCanopyData] = useState([]);
  const [interventions, setInterventions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);
  const [showInterventionModal, setShowInterventionModal] = useState(false);
  const [wardsList, setWardsList] = useState([]);

  const loadWardData = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [wRes, hRes, cRes, iRes, allWardsRes] = await Promise.all([
        ApiClient.getWardById(wardId),
        ApiClient.getWardHeatReadings(wardId),
        ApiClient.getWardTreeCanopy(wardId),
        ApiClient.getInterventions({ wardId }),
        ApiClient.getWards()
      ]);
      setWard(wRes.ward);
      setHeatReadings(hRes.heatReadings);
      setCanopyData(cRes.treeCanopyData);
      setInterventions(iRes.interventions);
      setWardsList(allWardsRes.wards);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load ward details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (wardId) loadWardData();
  }, [wardId]);

  if (loading) {
    return (
      <div className="ward-detail-screen">
        <button className="btn btn-secondary mb-4" onClick={onBack}>
          <ArrowLeft size={16} /> Back to Dashboard
        </button>
        <div className="skeleton-card animate-pulse" style={{ height: 300 }}></div>
      </div>
    );
  }

  if (errorMsg || !ward) {
    return (
      <div className="ward-detail-screen">
        <button className="btn btn-secondary mb-4" onClick={onBack}>
          <ArrowLeft size={16} /> Back to Dashboard
        </button>
        <ErrorBanner message={errorMsg || 'Ward not found.'} onRetry={loadWardData} />
      </div>
    );
  }

  const lstColor = getLSTColor(ward.latestMeanLstCelsius, true);

  return (
    <div className="ward-detail-screen">
      {/* Back Button & Actions */}
      <div className="detail-top-nav">
        <button className="btn btn-secondary" onClick={onBack}>
          <ArrowLeft size={16} /> Back to Dashboard
        </button>
        <button 
          className="btn btn-primary"
          onClick={() => setShowInterventionModal(true)}
        >
          <PlusCircle size={16} /> Plan Intervention for Ward {ward.wardNumber}
        </button>
      </div>

      {/* Ward Header Banner */}
      <div className="ward-header-banner">
        <div className="ward-header-main">
          <div className="ward-title-group">
            <span className="ward-badge-pill">Pilot Zone • Ward {ward.wardNumber}</span>
            <h1 className="ward-title-name">{ward.wardName}</h1>
            <p className="ward-meta-sub">
              <Users size={14} /> Population: {ward.population.toLocaleString()} residents | Area: {ward.areaSqKm} km²
            </p>
          </div>
        </div>

        <div className="ward-header-stats">
          <div className="ward-stat-box heat">
            <span className="stat-label">Current Mean LST</span>
            <div className="stat-value-group">
              <Flame size={24} style={{ color: lstColor }} />
              <span className="stat-num" style={{ color: lstColor }}>{ward.latestMeanLstCelsius}°C</span>
            </div>
            <span className="stat-subtext">Landsat 8/9 Thermal Band</span>
          </div>

          <div className="ward-stat-box canopy">
            <span className="stat-label">Tree Canopy Cover</span>
            <div className="stat-value-group">
              <TreePine size={24} style={{ color: getCanopyColor(ward.latestCanopyCoverPercentage) }} />
              <span className="stat-num">{ward.latestCanopyCoverPercentage}%</span>
            </div>
            <span className="stat-subtext">Target floor: 15.0%</span>
          </div>
        </div>
      </div>

      {/* Heat Trend Chart Card */}
      <div className="card trend-chart-card mb-6">
        <div className="card-header flex-between">
          <div>
            <h2 className="card-title">Land Surface Temperature (LST) Trend</h2>
            <p className="card-subtitle">Historical satellite measurements (°C) over time for {ward.wardName}</p>
          </div>
          <span className="sensor-tag">Landsat 8/9 Collection 2 L2</span>
        </div>
        <HeatTrendChart data={heatReadings} criticalThreshold={41.0} />
      </div>

      {/* Ward Interventions List */}
      <div className="card interventions-list-card">
        <div className="card-header flex-between">
          <div>
            <h2 className="card-title">Cooling Interventions for Ward {ward.wardNumber}</h2>
            <p className="card-subtitle">Active and logged shade tree, cool roof, and water feature projects</p>
          </div>
          <button 
            className="btn btn-sm btn-primary"
            onClick={() => setShowInterventionModal(true)}
          >
            <PlusCircle size={14} /> New Intervention
          </button>
        </div>

        {interventions.length === 0 ? (
          <div className="empty-state">
            <TreePine size={40} className="empty-icon" />
            <p className="empty-text">No interventions logged for this ward yet</p>
            <button className="btn btn-sm btn-primary mt-2" onClick={() => setShowInterventionModal(true)}>
              Plan First Intervention
            </button>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Progress (Units)</th>
                  <th>Budget Allocated</th>
                  <th>Target Completion</th>
                  <th>Evidence</th>
                </tr>
              </thead>
              <tbody>
                {interventions.map(i => {
                  const badge = getInterventionStatusBadge(i.status);
                  const pct = Math.min(100, Math.round((i.completedUnits / i.plannedUnits) * 100));
                  return (
                    <tr key={i.interventionId}>
                      <td>
                        <strong>{i.interventionType.replace('_', ' ')}</strong>
                      </td>
                      <td>
                        <span className="status-badge" style={{ backgroundColor: badge.bg, color: badge.color, borderColor: badge.border }}>
                          {badge.label}
                        </span>
                      </td>
                      <td>
                        <div className="progress-cell">
                          <div className="progress-bar-container">
                            <div className="progress-bar-fill" style={{ width: `${pct}%`, backgroundColor: badge.color }}></div>
                          </div>
                          <span className="progress-text">{i.completedUnits} / {i.plannedUnits} ({pct}%)</span>
                        </div>
                      </td>
                      <td>{formatINR(i.budgetAllocatedInr)}</td>
                      <td>{formatDate(i.targetCompletionDate)}</td>
                      <td>
                        {i.completionPhotoUrl ? (
                          <a href={i.completionPhotoUrl} target="_blank" rel="noreferrer" className="photo-link">
                            📷 View Photo
                          </a>
                        ) : (
                          <span className="text-muted">Pending</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* New Intervention Modal */}
      <Modal 
        isOpen={showInterventionModal} 
        onClose={() => setShowInterventionModal(false)}
        title={`Plan Cooling Intervention - Ward ${ward.wardNumber} (${ward.wardName})`}
      >
        <InterventionForm
          wards={wardsList}
          prefillWardId={ward.wardId}
          onSave={() => {
            setShowInterventionModal(false);
            loadWardData();
          }}
          onCancel={() => setShowInterventionModal(false)}
        />
      </Modal>
    </div>
  );
};
