import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { ApiClient } from '../../api/client.js';
import { Flame, Lock, Mail, ArrowRight, User, Shield, MapPin } from 'lucide-react';
import { ErrorBanner } from '../common/ErrorBanner.jsx';

export const LoginForm = ({ onSuccess }) => {
  const { login, loading, error } = useAuth();
  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('FIELD_OFFICER');
  const [wardId, setWardId] = useState('w-104');
  const [wards, setWards] = useState([]);
  const [localError, setLocalError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (mode === 'signup' && wards.length === 0) {
      ApiClient.getWards(true)
        .then(res => setWards(res.wards || []))
        .catch(() => {});
    }
  }, [mode, wards.length]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');
    if (!email || !password || (mode === 'signup' && !fullName)) {
      setLocalError('All required fields must be filled.');
      return;
    }
    if (password.length < 8) {
      setLocalError('Password must be at least 8 characters long.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'signup') {
        await ApiClient.register({
          fullName,
          email,
          password,
          role,
          wardId: role === 'FIELD_OFFICER' ? wardId : null,
        });
      }
      const user = await login(email, password);
      if (onSuccess) onSuccess(user);
    } catch (err) {
      setLocalError(err.message || (mode === 'signup' ? 'Registration failed.' : 'Invalid credentials.'));
    } finally {
      setSubmitting(false);
    }
  };

  const isBusy = loading || submitting;

  return (
    <div className="login-card">
      <div className="login-header">
        <div className="login-logo">
          <Flame size={32} />
        </div>
        <h2 className="login-title">CoolSpot Vizag</h2>
        <p className="login-subtitle">
          Greater Visakhapatnam Municipal Corporation <br />
          Urban Forestry & Town Planning Decision Support System
        </p>
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem' }}>
        <button
          type="button"
          className={`btn ${mode === 'signin' ? 'btn-primary' : 'btn-outline'}`}
          style={{ flex: 1 }}
          onClick={() => { setMode('signin'); setLocalError(''); }}
        >
          Sign In
        </button>
        <button
          type="button"
          className={`btn ${mode === 'signup' ? 'btn-primary' : 'btn-outline'}`}
          style={{ flex: 1 }}
          onClick={() => { setMode('signup'); setLocalError(''); }}
        >
          Create Account
        </button>
      </div>

      {(localError || error) && (
        <ErrorBanner message={localError || error} />
      )}

      <form onSubmit={handleSubmit} className="login-form">
        {mode === 'signup' && (
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <div className="input-icon-wrapper">
              <User className="input-icon" size={18} />
              <input
                type="text"
                className="form-input"
                placeholder="e.g. Anitha Reddy"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>
          </div>
        )}

        <div className="form-group">
          <label className="form-label">GVMC Official Email</label>
          <div className="input-icon-wrapper">
            <Mail className="input-icon" size={18} />
            <input
              type="email"
              className="form-input"
              placeholder="officer@gvmc.gov.in"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Password</label>
          <div className="input-icon-wrapper">
            <Lock className="input-icon" size={18} />
            <input
              type="password"
              className="form-input"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              required
            />
          </div>
        </div>

        {mode === 'signup' && (
          <>
            <div className="form-group">
              <label className="form-label">Role</label>
              <div className="input-icon-wrapper">
                <Shield className="input-icon" size={18} />
                <select
                  className="form-select"
                  style={{ paddingLeft: '2.5rem' }}
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                >
                  <option value="FIELD_OFFICER">FIELD_OFFICER (Assigned Ward)</option>
                  <option value="ANALYST">ANALYST (Town Planning)</option>
                  <option value="SUPERVISOR">SUPERVISOR (Alert Triage)</option>
                  <option value="ADMIN">ADMIN (System Admin)</option>
                </select>
              </div>
            </div>

            {role === 'FIELD_OFFICER' && (
              <div className="form-group">
                <label className="form-label">Assigned Ward</label>
                <div className="input-icon-wrapper">
                  <MapPin className="input-icon" size={18} />
                  <select
                    className="form-select"
                    style={{ paddingLeft: '2.5rem' }}
                    value={wardId}
                    onChange={(e) => setWardId(e.target.value)}
                  >
                    {wards.length > 0 ? (
                      wards.map(w => (
                        <option key={w.wardId} value={w.wardId}>
                          Ward {w.wardNumber}: {w.wardName}
                        </option>
                      ))
                    ) : (
                      <option value="w-104">Ward 45: Gajuwaka</option>
                    )}
                  </select>
                </div>
              </div>
            )}
          </>
        )}

        <button
          type="submit"
          className="btn btn-primary login-submit-btn"
          disabled={isBusy || !email || !password || (mode === 'signup' && !fullName)}
        >
          {isBusy
            ? (mode === 'signup' ? 'Creating Account...' : 'Authenticating...')
            : (mode === 'signup' ? 'Create Account & Sign In' : 'Sign In to Dashboard')}
          <ArrowRight size={18} />
        </button>
      </form>
    </div>
  );
};
