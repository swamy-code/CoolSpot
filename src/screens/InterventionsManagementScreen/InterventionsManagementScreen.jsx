import React, { useState, useEffect } from 'react';
import { ApiClient } from '../../api/client.js';
import { Modal } from '../../components/common/Modal.jsx';
import { InterventionForm } from '../../components/forms/InterventionForm.jsx';
import { ErrorBanner } from '../../components/common/ErrorBanner.jsx';
import { RoiCalculatorCard } from '../../components/common/RoiCalculatorCard.jsx';
import { getInterventionStatusBadge } from '../../utils/heatColorScale.js';
import { formatINR, formatDate } from '../../utils/dateFormat.js';
import { 
  TreePine, 
  PlusCircle, 
  Filter, 
  CheckCircle2, 
  Clock, 
  Image as ImageIcon, 
  Edit3, 
  RotateCcw 
} from 'lucide-react';

export const InterventionsManagementScreen = ({ prefillWardId = null, onNavigateToWard }) => {
  const [interventions, setInterventions] = useState([]);
  const [wards, setWards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);

  // Filters
  const [wardFilter, setWardFilter] = useState(prefillWardId || '');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingIntervention, setEditingIntervention] = useState(null);

  const loadInterventions = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [intRes, wardsRes] = await Promise.all([
        ApiClient.getInterventions({
          wardId: wardFilter,
          status: statusFilter,
          interventionType: typeFilter
        }),
        ApiClient.getWards()
      ]);
      setInterventions(intRes.interventions);
      setWards(wardsRes.wards);
    } catch (err) {
      setErrorMsg(err.message || 'Unable to load cooling interventions.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInterventions();
  }, [wardFilter, statusFilter, typeFilter]);

  const handleOpenNewModal = () => {
    setEditingIntervention(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (item) => {
    setEditingIntervention(item);
    setIsModalOpen(true);
  };

  const handleQuickMarkCompleted = async (item) => {
    try {
      await ApiClient.updateIntervention(item.interventionId, {
        status: 'COMPLETED',
        completedUnits: item.plannedUnits
      });
      loadInterventions();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to update intervention status.');
    }
  };

  const getWardName = (wId) => {
    const found = wards.find(w => w.wardId === wId);
    return found ? `Ward ${found.wardNumber}: ${found.wardName}` : wId;
  };

  return (
    <div className="interventions-screen">
      {/* Page Header */}
      <div className="page-header flex-between">
        <div>
          <h1 className="page-title">Cooling Interventions Management</h1>
          <p className="page-subtitle">
            Log, track, and verify shade trees, cool roofs, and green corridor budgets across Visakhapatnam wards
          </p>
        </div>
        <button className="btn btn-primary" onClick={handleOpenNewModal}>
          <PlusCircle size={16} /> New Cooling Intervention
        </button>
      </div>

      {errorMsg && <ErrorBanner message={errorMsg} />}

      {/* Financial & Cooling ROI Simulator Banner */}
      <RoiCalculatorCard
        wards={wards}
        onApplyIntervention={(allocation) => {
          setEditingIntervention(null);
          setWardFilter(allocation.wardId);
          setIsModalOpen(true);
        }}
      />

      {/* Filter Bar */}
      <div className="filter-bar mb-6">
        <div className="filter-bar-title">
          <Filter size={16} />
          <span>Filter Interventions:</span>
        </div>

        <select 
          className="filter-select"
          value={wardFilter}
          onChange={(e) => setWardFilter(e.target.value)}
        >
          <option value="">All Wards</option>
          {wards.map(w => (
            <option key={w.wardId} value={w.wardId}>Ward {w.wardNumber}: {w.wardName}</option>
          ))}
        </select>

        <select
          className="filter-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="PROPOSED">PROPOSED</option>
          <option value="APPROVED">APPROVED</option>
          <option value="IN_PROGRESS">IN_PROGRESS</option>
          <option value="COMPLETED">COMPLETED</option>
        </select>

        <select
          className="filter-select"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
        >
          <option value="">All Intervention Types</option>
          <option value="SHADE_TREES">🌳 Shade Trees</option>
          <option value="COOL_ROOFS">🏠 Cool Roofs</option>
          <option value="WATER_FEATURES">💧 Water Features</option>
          <option value="GREEN_CORRIDOR">🌿 Green Corridor</option>
        </select>

        {(wardFilter || statusFilter || typeFilter) && (
          <button className="reset-filters-btn" onClick={() => { setWardFilter(''); setStatusFilter(''); setTypeFilter(''); }}>
            <RotateCcw size={14} /> Reset
          </button>
        )}
      </div>

      {/* Interventions Data Table */}
      <div className="card">
        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Ward Location</th>
                <th>Intervention Type</th>
                <th>Status</th>
                <th>Completion Progress</th>
                <th>Budget (INR ₹)</th>
                <th>Target Date</th>
                <th>Completion Evidence</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="8" className="text-center py-6">Loading interventions...</td></tr>
              ) : interventions.length === 0 ? (
                <tr>
                  <td colSpan="8" className="text-center py-8">
                    <TreePine size={32} className="text-muted mb-2" />
                    <p>No interventions logged for this ward yet</p>
                    <button className="btn btn-sm btn-primary mt-2" onClick={handleOpenNewModal}>
                      Create First Intervention
                    </button>
                  </td>
                </tr>
              ) : (
                interventions.map(item => {
                  const badge = getInterventionStatusBadge(item.status);
                  const pct = Math.min(100, Math.round((item.completedUnits / item.plannedUnits) * 100));

                  return (
                    <tr key={item.interventionId} className="table-row-hover">
                      <td>
                        <strong className="ward-name-click" onClick={() => onNavigateToWard(item.wardId)}>
                          {getWardName(item.wardId)}
                        </strong>
                      </td>
                      <td>
                        <span className="type-tag">{item.interventionType.replace('_', ' ')}</span>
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
                          <span className="progress-text">{item.completedUnits} / {item.plannedUnits} ({pct}%)</span>
                        </div>
                      </td>
                      <td><strong>{formatINR(item.budgetAllocatedInr)}</strong></td>
                      <td>{formatDate(item.targetCompletionDate)}</td>
                      <td>
                        {item.completionPhotoUrl ? (
                          <a href={item.completionPhotoUrl} target="_blank" rel="noreferrer" className="photo-evidence-link">
                            <ImageIcon size={14} /> Evidence Photo
                          </a>
                        ) : (
                          <span className="text-muted">No photo</span>
                        )}
                      </td>
                      <td>
                        <div className="action-buttons-cell">
                          <button className="btn btn-sm btn-outline-secondary" onClick={() => handleOpenEditModal(item)} title="Edit Details">
                            <Edit3 size={14} /> Edit
                          </button>
                          {item.status !== 'COMPLETED' && (
                            <button className="btn btn-sm btn-success ml-1" onClick={() => handleQuickMarkCompleted(item)} title="Mark as Completed">
                              <CheckCircle2 size={14} /> Complete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* New / Edit Intervention Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingIntervention ? `Edit Intervention (${editingIntervention.interventionId})` : "Log New Cooling Intervention"}
      >
        <InterventionForm
          wards={wards}
          initialData={editingIntervention}
          prefillWardId={prefillWardId}
          onSave={() => {
            setIsModalOpen(false);
            loadInterventions();
          }}
          onCancel={() => setIsModalOpen(false)}
        />
      </Modal>
    </div>
  );
};
