import React, { useState } from 'react';
import { ApiClient } from '../../api/client.js';
import { Upload, Image as ImageIcon, Calendar, DollarSign, Layers, CheckCircle2, AlertCircle } from 'lucide-react';
import { ErrorBanner } from '../common/ErrorBanner.jsx';

export const InterventionForm = ({ wards = [], initialData = null, onSave, onCancel, prefillWardId = null }) => {
  const [wardId, setWardId] = useState(initialData?.wardId || prefillWardId || (wards[0]?.wardId || 'w-104'));
  const [interventionType, setInterventionType] = useState(initialData?.interventionType || 'SHADE_TREES');
  const [plannedUnits, setPlannedUnits] = useState(initialData?.plannedUnits || 200);
  const [completedUnits, setCompletedUnits] = useState(initialData?.completedUnits || 0);
  const [budgetAllocatedInr, setBudgetAllocatedInr] = useState(initialData?.budgetAllocatedInr || 450000);
  const [startDate, setStartDate] = useState(initialData?.startDate || new Date().toISOString().split('T')[0]);
  const [targetCompletionDate, setTargetCompletionDate] = useState(initialData?.targetCompletionDate || '2026-10-30');
  const [status, setStatus] = useState(initialData?.status || 'PROPOSED');
  const [completionPhotoUrl, setCompletionPhotoUrl] = useState(initialData?.completionPhotoUrl || '');

  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setErrorMsg('');
    try {
      const res = await ApiClient.uploadFile(file);
      setCompletionPhotoUrl(res.fileUrl);
    } catch (err) {
      setErrorMsg('Photo upload failed. Use JPG or PNG.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    // Validations per Section 6.5 & Section 9
    if (!wardId || !interventionType || !plannedUnits) {
      setErrorMsg('Ward, intervention type, and planned units are required.');
      return;
    }
    if (Number(budgetAllocatedInr) <= 0) {
      setErrorMsg('Budget allocated must be a positive number.');
      return;
    }
    if (new Date(targetCompletionDate) < new Date(startDate)) {
      setErrorMsg('Target completion date must be on or after start date.');
      return;
    }
    if (Number(completedUnits) > Number(plannedUnits)) {
      setErrorMsg('Completed units cannot exceed planned units.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        wardId,
        interventionType,
        plannedUnits: parseInt(plannedUnits),
        completedUnits: parseInt(completedUnits),
        budgetAllocatedInr: parseFloat(budgetAllocatedInr),
        startDate,
        targetCompletionDate,
        status,
        completionPhotoUrl
      };

      if (initialData?.interventionId) {
        await ApiClient.updateIntervention(initialData.interventionId, payload);
      } else {
        await ApiClient.createIntervention(payload);
      }
      if (onSave) onSave();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save cooling intervention.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="intervention-form">
      {errorMsg && <ErrorBanner message={errorMsg} />}

      <div className="form-grid">
        {/* Ward Selection */}
        <div className="form-group">
          <label className="form-label">Target Ward</label>
          <select 
            className="form-select"
            value={wardId}
            onChange={(e) => setWardId(e.target.value)}
            required
          >
            {wards.map(w => (
              <option key={w.wardId} value={w.wardId}>
                Ward {w.wardNumber}: {w.wardName} (LST: {w.latestMeanLstCelsius}°C)
              </option>
            ))}
          </select>
        </div>

        {/* Intervention Type */}
        <div className="form-group">
          <label className="form-label">Cooling Intervention Type</label>
          <select
            className="form-select"
            value={interventionType}
            onChange={(e) => setInterventionType(e.target.value)}
            required
          >
            <option value="SHADE_TREES">🌳 Dense Shade Trees Plantation</option>
            <option value="COOL_ROOFS">🏠 High-Albedo Cool Roofs Coating</option>
            <option value="WATER_FEATURES">💧 Urban Misting & Water Features</option>
            <option value="GREEN_CORRIDOR">🌿 Linear Park & Green Corridor</option>
          </select>
        </div>

        {/* Planned Units */}
        <div className="form-group">
          <label className="form-label">Planned Units (e.g. Trees/m²)</label>
          <input
            type="number"
            className="form-input"
            value={plannedUnits}
            onChange={(e) => setPlannedUnits(e.target.value)}
            min="1"
            required
          />
        </div>

        {/* Completed Units */}
        <div className="form-group">
          <label className="form-label">Completed Units Progress</label>
          <input
            type="number"
            className="form-input"
            value={completedUnits}
            onChange={(e) => setCompletedUnits(e.target.value)}
            min="0"
            max={plannedUnits}
          />
        </div>

        {/* Budget Allocated INR */}
        <div className="form-group">
          <label className="form-label">Budget Allocated (INR ₹)</label>
          <input
            type="number"
            className="form-input"
            value={budgetAllocatedInr}
            onChange={(e) => setBudgetAllocatedInr(e.target.value)}
            min="1000"
            step="5000"
            required
          />
        </div>

        {/* Status */}
        <div className="form-group">
          <label className="form-label">Execution Status</label>
          <select
            className="form-select"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="PROPOSED">PROPOSED</option>
            <option value="APPROVED">APPROVED</option>
            <option value="IN_PROGRESS">IN_PROGRESS</option>
            <option value="COMPLETED">COMPLETED</option>
            <option value="CANCELLED">CANCELLED</option>
          </select>
        </div>

        {/* Start Date */}
        <div className="form-group">
          <label className="form-label">Start Date</label>
          <input
            type="date"
            className="form-input"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            required
          />
        </div>

        {/* Target Completion Date */}
        <div className="form-group">
          <label className="form-label">Target Completion Date</label>
          <input
            type="date"
            className="form-input"
            value={targetCompletionDate}
            onChange={(e) => setTargetCompletionDate(e.target.value)}
            required
          />
        </div>
      </div>

      {/* Completion Photo Evidence Upload Field */}
      <div className="photo-upload-section">
        <label className="form-label">Completion Evidence Photo (Required for COMPLETED status)</label>
        
        <div className="photo-upload-box">
          {completionPhotoUrl ? (
            <div className="photo-preview-container">
              <img src={completionPhotoUrl} alt="Completion Evidence" className="photo-preview" />
              <button 
                type="button" 
                className="photo-remove-btn" 
                onClick={() => setCompletionPhotoUrl('')}
              >
                Change Photo
              </button>
            </div>
          ) : (
            <label className="upload-dropzone">
              <Upload size={24} className="upload-icon" />
              <span>{uploading ? 'Uploading Photo...' : 'Upload Site Photo Evidence (JPG/PNG)'}</span>
              <input 
                type="file" 
                accept="image/png, image/jpeg" 
                onChange={handlePhotoUpload} 
                className="hidden-file-input"
              />
            </label>
          )}
        </div>
      </div>

      {/* Form Action Buttons */}
      <div className="form-actions">
        <button type="button" className="btn btn-secondary" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={submitting || uploading}>
          {submitting ? 'Saving...' : initialData ? 'Update Intervention' : 'Save & Track Intervention'}
        </button>
      </div>
    </form>
  );
};
