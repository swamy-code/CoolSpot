// Client API dispatcher connecting to FastAPI Backend (with automatic local mock fallback)
import { db } from '../data/mockDatabase.js';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api';
const delay = (ms = 120) => new Promise(resolve => setTimeout(resolve, ms));

async function requestFastAPI(path, options = {}, fallbackFn) {
  try {
    const token = localStorage.getItem('coolspot_token');
    const res = await fetch(`${API_BASE}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
      ...options,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw { status: res.status, message: data.detail || data.message || 'API error' };
    }
    return data;
  } catch (err) {
    // Only fall back to in-memory mockDatabase on network/connection errors
    if (err && err.status) throw err;
    return fallbackFn();
  }
}

export class ApiClient {
  static getAuthToken() {
    return localStorage.getItem('coolspot_token') || null;
  }

  static getCurrentUser() {
    const u = localStorage.getItem('coolspot_user');
    return u ? JSON.parse(u) : null;
  }

  static setSession(user, token) {
    if (user) localStorage.setItem('coolspot_user', JSON.stringify(user));
    if (token) localStorage.setItem('coolspot_token', token);
  }

  static clearSession() {
    localStorage.removeItem('coolspot_user');
    localStorage.removeItem('coolspot_token');
  }

  // Auth: Register (Admin only)
  static async register(data) {
    return requestFastAPI(
      '/auth/register',
      { method: 'POST', body: JSON.stringify(data) },
      async () => {
        await delay();
        const existing = db.users.find(u => u.email === data.email);
        if (existing) throw { status: 400, message: 'Email is already registered.' };
        if (!data.password || data.password.length < 8) {
          throw { status: 400, message: 'Password must be at least 8 characters long.' };
        }
        const newUser = {
          userId: `u-${Date.now().toString().slice(-4)}`,
          fullName: data.fullName,
          email: data.email,
          role: data.role || 'FIELD_OFFICER',
          wardId: data.wardId || null,
          password: data.password,
        };
        db.users.push(newUser);
        db.saveState();
        return { user: newUser };
      }
    );
  }

  // Auth: Login
  static async login(email, password) {
    const res = await requestFastAPI(
      '/auth/login',
      { method: 'POST', body: JSON.stringify({ email, password }) },
      async () => {
        await delay();
        const user = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());
        if (!user || user.password !== password) {
          throw { status: 401, message: 'Invalid email or password.' };
        }
        const safeUser = {
          userId: user.userId,
          fullName: user.fullName,
          email: user.email,
          role: user.role,
          wardId: user.wardId,
        };
        const token = `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.user_${user.userId}`;
        return { user: safeUser, token };
      }
    );
    this.setSession(res.user, res.token);
    return res;
  }

  // Auth: Logout
  static async logout() {
    await delay();
    this.clearSession();
    return { message: 'Logged out successfully.' };
  }

  // Auth: Get Me
  static async getMe() {
    return requestFastAPI('/auth/me', {}, async () => {
      await delay();
      const user = this.getCurrentUser();
      if (!user) throw { status: 401, message: 'Invalid or expired token.' };
      return { user };
    });
  }

  // Wards: List
  static async getWards(pilotZoneOnly = true) {
    return requestFastAPI(`/wards?pilotZoneOnly=${pilotZoneOnly}`, {}, async () => {
      await delay();
      const list = db.getWards(pilotZoneOnly);
      return { wards: list, page: 1, pageSize: list.length, total: list.length };
    });
  }

  // Wards: Top Heat Ranking
  static async getTopHeatWards(limit = 10) {
    return requestFastAPI(`/wards/top-heat?limit=${limit}`, {}, async () => {
      await delay();
      const list = db.getTopHeatWards(limit);
      return { wards: list, page: 1, pageSize: list.length, total: list.length };
    });
  }

  // Wards: Single Ward Detail
  static async getWardById(wardId) {
    return requestFastAPI(`/wards/${wardId}`, {}, async () => {
      await delay();
      const ward = db.getWardById(wardId);
      if (!ward) throw { status: 404, message: 'Ward not found.' };
      return { ward };
    });
  }

  // Wards: Heat Readings History
  static async getWardHeatReadings(wardId, from, to) {
    const qs = new URLSearchParams();
    if (from) qs.set('from', from);
    if (to) qs.set('to', to);
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return requestFastAPI(`/wards/${wardId}/heat-readings${query}`, {}, async () => {
      await delay();
      const ward = db.getWardById(wardId);
      if (!ward) throw { status: 404, message: 'Ward not found.' };
      const readings = db.getWardHeatReadings(wardId, from, to);
      return { heatReadings: readings, page: 1, pageSize: readings.length, total: readings.length };
    });
  }

  // Wards: Tree Canopy History
  static async getWardTreeCanopy(wardId) {
    return requestFastAPI(`/wards/${wardId}/tree-canopy`, {}, async () => {
      await delay();
      const ward = db.getWardById(wardId);
      if (!ward) throw { status: 404, message: 'Ward not found.' };
      const canopyData = db.getWardTreeCanopy(wardId);
      return { treeCanopyData: canopyData, page: 1, pageSize: canopyData.length, total: canopyData.length };
    });
  }

  // Dashboard Summary
  static async getDashboardSummary() {
    return requestFastAPI('/dashboard/summary', {}, async () => {
      await delay();
      return db.getDashboardSummary();
    });
  }

  // Interventions: List
  static async getInterventions(params = {}) {
    const qs = new URLSearchParams();
    if (params.wardId) qs.set('wardId', params.wardId);
    if (params.status) qs.set('status', params.status);
    if (params.interventionType) qs.set('interventionType', params.interventionType);
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return requestFastAPI(`/interventions${query}`, {}, async () => {
      await delay();
      const list = db.getInterventions(params);
      return { interventions: list, page: 1, pageSize: list.length, total: list.length };
    });
  }

  // Interventions: Create
  static async createIntervention(data) {
    const currentUser = this.getCurrentUser();
    return requestFastAPI(
      '/interventions',
      { method: 'POST', body: JSON.stringify({ ...data, createdBy: currentUser?.userId || 'u-502' }) },
      async () => {
        await delay();
        const created = db.createIntervention(data, currentUser?.userId);
        return { intervention: created };
      }
    );
  }

  // Interventions: Update (PATCH)
  static async updateIntervention(interventionId, updateData) {
    return requestFastAPI(
      `/interventions/${interventionId}`,
      { method: 'PATCH', body: JSON.stringify(updateData) },
      async () => {
        await delay();
        const updated = db.updateIntervention(interventionId, updateData);
        if (!updated) throw { status: 404, message: 'Intervention not found.' };
        return { intervention: updated };
      }
    );
  }

  // File Upload
  static async uploadFile(file) {
    const readAsBase64 = (f) =>
      new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsDataURL(f);
      });

    const contentBase64 = file ? await readAsBase64(file) : '';
    return requestFastAPI(
      '/uploads',
      {
        method: 'POST',
        body: JSON.stringify({
          filename: file?.name || 'evidence.jpg',
          contentBase64,
        }),
      },
      async () => {
        await delay(250);
        const demoPhotos = [
          'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=800&q=80',
          'https://images.unsplash.com/photo-1588880331179-bc9b93a8cb5e?auto=format&fit=crop&w=800&q=80',
          'https://images.unsplash.com/photo-1513836279014-a89f7a76ae86?auto=format&fit=crop&w=800&q=80',
        ];
        return { fileUrl: demoPhotos[Math.floor(Math.random() * demoPhotos.length)] };
      }
    );
  }

  // Alerts: List
  static async getAlerts(params = {}) {
    const currentUser = this.getCurrentUser();
    const qs = new URLSearchParams();
    if (params.status) qs.set('status', params.status);
    if (params.severity) qs.set('severity', params.severity);
    if (params.wardId) qs.set('wardId', params.wardId);
    if (currentUser?.role) qs.set('userRole', currentUser.role);
    if (currentUser?.wardId) qs.set('userWardId', currentUser.wardId);
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return requestFastAPI(`/alerts${query}`, {}, async () => {
      await delay();
      const list = db.getAlerts({
        ...params,
        userRole: currentUser?.role,
        userWardId: currentUser?.wardId,
      });
      return { alerts: list, page: 1, pageSize: list.length, total: list.length };
    });
  }

  // Alerts: Acknowledge (PATCH)
  static async acknowledgeAlert(alertId) {
    const currentUser = this.getCurrentUser();
    return requestFastAPI(
      `/alerts/${alertId}/acknowledge`,
      { method: 'PATCH', body: JSON.stringify({ userId: currentUser?.userId || 'u-501' }) },
      async () => {
        await delay();
        const result = db.acknowledgeAlert(alertId, currentUser?.userId);
        if (result.error) throw { status: result.status, message: result.error };
        return result;
      }
    );
  }

  // Alerts: Resolve (PATCH)
  static async resolveAlert(alertId) {
    return requestFastAPI(
      `/alerts/${alertId}/resolve`,
      { method: 'PATCH' },
      async () => {
        await delay();
        const result = db.resolveAlert(alertId);
        if (result.error) throw { status: result.status, message: result.error };
        return result;
      }
    );
  }

  // Earth Engine Satellite Ingestion Trigger
  static async triggerSatelliteIngestion() {
    return requestFastAPI(
      '/satellite/ingest',
      { method: 'POST' },
      async () => {
        await delay(500);
        return db.triggerSatelliteIngestion();
      }
    );
  }

  // Admin: List Users
  static async getUsers() {
    return requestFastAPI('/users', {}, async () => {
      await delay();
      return { users: [...db.users], total: db.users.length };
    });
  }

  // Admin: Get Alert Thresholds
  static async getThresholds() {
    return requestFastAPI('/settings/thresholds', {}, async () => {
      await delay();
      return {
        thresholds: {
          criticalThreshold: db.criticalThreshold ?? 41.5,
          canopyFloor: db.canopyFloor ?? 15.0,
        },
      };
    });
  }

  // Admin: Update Alert Thresholds
  static async updateThresholds(thresholds) {
    return requestFastAPI(
      '/settings/thresholds',
      { method: 'PUT', body: JSON.stringify(thresholds) },
      async () => {
        await delay();
        db.criticalThreshold = thresholds.criticalThreshold;
        db.canopyFloor = thresholds.canopyFloor;
        db.saveState();
        return { thresholds: { criticalThreshold: db.criticalThreshold, canopyFloor: db.canopyFloor } };
      }
    );
  }
}
