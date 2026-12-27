import React, { useState, useEffect } from 'react';
import { ApiClient } from '../../api/client.js';
import { ErrorBanner } from '../../components/common/ErrorBanner.jsx';
import {
  UserPlus,
  Sliders,
  CheckCircle2
} from 'lucide-react';

export const AdminUserManagementScreen = () => {
  const [usersList, setUsersList] = useState([]);
  const [wardsList, setWardsList] = useState([]);
  
  // Registration form state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [userRole, setUserRole] = useState('FIELD_OFFICER');
  const [wardId, setWardId] = useState('w-104');
  
  // Threshold settings state
  const [criticalThreshold, setCriticalThreshold] = useState(41.5);
  const [canopyFloor, setCanopyFloor] = useState(15.0);
  const [savingThresholds, setSavingThresholds] = useState(false);

  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadAdminData = async () => {
    try {
      const [usersRes, wardsRes, threshRes] = await Promise.all([
        ApiClient.getUsers(),
        ApiClient.getWards(true),
        ApiClient.getThresholds(),
      ]);
      setUsersList(usersRes.users || []);
      setWardsList(wardsRes.wards || []);
      if (threshRes.thresholds) {
        setCriticalThreshold(threshRes.thresholds.criticalThreshold);
        setCanopyFloor(threshRes.thresholds.canopyFloor);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load admin configuration.');
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const handleRegisterUser = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    if (!fullName || !email || !password) {
      setErrorMsg('Full name, email, and password are required.');
      return;
    }
    if (password.length < 8) {
      setErrorMsg('Password must be at least 8 characters long.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await ApiClient.register({
        fullName,
        email,
        password,
        role: userRole,
        wardId: userRole === 'FIELD_OFFICER' ? wardId : null
      });
      setSuccessMsg(`Account for ${res.user.fullName} (${res.user.role}) created successfully.`);
      const usersRes = await ApiClient.getUsers();
      setUsersList(usersRes.users || []);
      setFullName('');
      setEmail('');
      setPassword('');
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to create user account.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveThresholds = async () => {
    setErrorMsg('');
    setSuccessMsg('');
    setSavingThresholds(true);
    try {
      const res = await ApiClient.updateThresholds({
        criticalThreshold: Number(criticalThreshold),
        canopyFloor: Number(canopyFloor),
      });
      setCriticalThreshold(res.thresholds.criticalThreshold);
      setCanopyFloor(res.thresholds.canopyFloor);
      setSuccessMsg('Alert rule engine thresholds updated and persisted.');
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save thresholds.');
    } finally {
      setSavingThresholds(false);
    }
  };

  return (
    <div className="admin-screen">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Admin Administration & User Provisioning</h1>
          <p className="page-subtitle">
            System administration reserved for GVMC Administrator role (PRD Section 6 & 13.1)
          </p>
        </div>
      </div>

      {errorMsg && <ErrorBanner message={errorMsg} />}

      {successMsg && (
        <div className="toast-success mb-6">
          <CheckCircle2 size={18} />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="dashboard-grid-two">
        {/* User Provisioning Form */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title flex-align">
              <UserPlus size={18} className="mr-2 text-purple-400" /> 
              Provision New GVMC Staff Account
            </h2>
            <p className="card-subtitle">Admin-only registration flow (POST /api/auth/register)</p>
          </div>

          <form onSubmit={handleRegisterUser} className="admin-form">
            <div className="form-group mb-4">
              <label className="form-label">Full Name</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. Anitha Reddy"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>

            <div className="form-group mb-4">
              <label className="form-label">GVMC Official Email</label>
              <input
                type="email"
                className="form-input"
                placeholder="anitha.reddy@gvmc.gov.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group mb-4">
              <label className="form-label">Account Password</label>
              <input
                type="password"
                className="form-input"
                placeholder="Minimum 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                required
              />
            </div>

            <div className="form-group mb-4">
              <label className="form-label">Assigned Role</label>
              <select
                className="form-select"
                value={userRole}
                onChange={(e) => setUserRole(e.target.value)}
              >
                <option value="FIELD_OFFICER">FIELD_OFFICER (Assigned Ward Only)</option>
                <option value="ANALYST">ANALYST (Spatial Analytics & Interventions)</option>
                <option value="SUPERVISOR">SUPERVISOR (Alert Triage & Resolutions)</option>
                <option value="ADMIN">ADMIN (Full System Controls)</option>
              </select>
            </div>

            {userRole === 'FIELD_OFFICER' && (
              <div className="form-group mb-4">
                <label className="form-label">Assigned Ward Territory</label>
                <select
                  className="form-select"
                  value={wardId}
                  onChange={(e) => setWardId(e.target.value)}
                >
                  {wardsList.map(w => (
                    <option key={w.wardId} value={w.wardId}>
                      Ward {w.wardNumber}: {w.wardName}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
              {submitting ? 'Provisioning Account...' : 'Provision Staff Account'}
            </button>
          </form>
        </div>

        {/* Heat Alert Threshold Configuration */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title flex-align">
              <Sliders size={18} className="mr-2 text-orange-400" /> 
              Heat Alert Rule Engine Thresholds
            </h2>
            <p className="card-subtitle">Tune automated alert engine triggers without code changes</p>
          </div>

          <div className="threshold-settings">
            <div className="form-group mb-4">
              <label className="form-label">Critical LST Heat Spike Threshold (°C)</label>
              <input
                type="number"
                className="form-input"
                step="0.5"
                value={criticalThreshold}
                onChange={(e) => setCriticalThreshold(parseFloat(e.target.value))}
              />
              <span className="text-xs text-muted">Triggers CRITICAL severity alert when ward LST exceeds this value</span>
            </div>

            <div className="form-group mb-4">
              <label className="form-label">Minimum Tree Canopy Floor (%)</label>
              <input
                type="number"
                className="form-input"
                step="1"
                value={canopyFloor}
                onChange={(e) => setCanopyFloor(parseFloat(e.target.value))}
              />
              <span className="text-xs text-muted">Triggers LOW_CANOPY_COVERAGE alert when canopy drops below floor</span>
            </div>

            <div className="system-config-box p-3 rounded bg-slate-900 border border-slate-800 mb-4">
              <span className="text-xs text-emerald-400 font-bold">Rule Engine Active</span>
              <p className="text-xs text-slate-400 mt-1">
                Thresholds are evaluated synchronously after each satellite ingestion scene pull.
              </p>
            </div>

            <button
              type="button"
              className="btn btn-primary btn-block"
              onClick={handleSaveThresholds}
              disabled={savingThresholds}
            >
              {savingThresholds ? 'Saving Thresholds...' : 'Save Rule Engine Thresholds'}
            </button>
          </div>
        </div>
      </div>

      {/* Users Accounts Table */}
      <div className="card mt-6">
        <div className="card-header flex-between">
          <h2 className="card-title">Registered GVMC Staff Accounts ({usersList.length})</h2>
          <span className="text-xs text-muted">Role-Based Access Enforced Server-Side</span>
        </div>

        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>User ID</th>
                <th>Full Name</th>
                <th>Email Address</th>
                <th>Role</th>
                <th>Assigned Ward</th>
              </tr>
            </thead>
            <tbody>
              {usersList.map(u => (
                <tr key={u.userId}>
                  <td><code>{u.userId}</code></td>
                  <td><strong>{u.fullName}</strong></td>
                  <td>{u.email}</td>
                  <td>
                    <span className={`status-badge role-${u.role.toLowerCase()}`}>
                      {u.role}
                    </span>
                  </td>
                  <td>{u.wardId ? `Ward ID ${u.wardId}` : <span className="text-muted">City-Wide</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
