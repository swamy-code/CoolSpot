import React, { useState, useEffect } from 'react';
import { ApiClient } from '../../api/client.js';
import { StatCard } from '../../components/common/StatCard.jsx';
import { LiveWeatherCard } from '../../components/common/LiveWeatherCard.jsx';
import { RoiCalculatorCard } from '../../components/common/RoiCalculatorCard.jsx';
import { WardComparisonCard } from '../../components/common/WardComparisonCard.jsx';
import { WardHeatMap } from '../../components/map/WardHeatMap.jsx';
import { CanopyBarChart } from '../../components/charts/CanopyBarChart.jsx';
import { ErrorBanner } from '../../components/common/ErrorBanner.jsx';
import { SkeletonTableRow } from '../../components/common/Skeleton.jsx';
import { getLSTColor, getLSTSeverityLabel } from '../../utils/heatColorScale.js';
import { formatDateTime } from '../../utils/dateFormat.js';
import { 
  Building2, 
  Flame, 
  BellRing, 
  TreePine, 
  PlusCircle, 
  ArrowRight, 
  RefreshCw,
  TrendingUp,
  MapPin
} from 'lucide-react';

export const CommissionerDashboard = ({ onNavigateToWard, onNavigateToIntervention }) => {
  const [summary, setSummary] = useState(null);
  const [wards, setWards] = useState([]);
  const [topWards, setTopWards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);

  const loadDashboardData = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [sumRes, wardsRes, topRes] = await Promise.all([
        ApiClient.getDashboardSummary(),
        ApiClient.getWards(true),
        ApiClient.getTopHeatWards(10)
      ]);
      setSummary(sumRes.summary);
      setWards(wardsRes.wards);
      setTopWards(topRes.wards);
    } catch (err) {
      setErrorMsg(err.message || 'Unable to load commissioner dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  return (
    <div className="dashboard-screen">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Commissioner's Office Dashboard</h1>
          <p className="page-subtitle">
            Visakhapatnam City-Wide Urban Heat Island & Tree Canopy Prioritization Matrix
          </p>
        </div>
        <div className="header-meta">
          <span className="last-ingested-tag">
            <RefreshCw size={12} className="meta-icon" /> 
            Last Landsat Ingestion: {formatDateTime(summary?.lastIngestionAt)}
          </span>
          <button className="btn btn-secondary" onClick={loadDashboardData}>
            Refresh Data
          </button>
        </div>
      </div>

      {errorMsg && <ErrorBanner message={errorMsg} onRetry={loadDashboardData} />}

      {/* Live Present Weather Air Temperature Card */}
      <div className="mb-6">
        <LiveWeatherCard />
      </div>

      {/* Spatial Map & Canopy Distribution Section */}
      <div className="dashboard-grid-two">
        <div className="card map-card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Ward Heat Distribution Map</h2>
              <p className="card-subtitle">
                Color-coded Landsat 8/9 LST (°C) per ward boundary polygon
              </p>
            </div>
          </div>
          <WardHeatMap 
            wards={wards} 
            loading={loading}
            onSelectWard={(wardId) => onNavigateToWard(wardId)} 
          />
        </div>

        <div className="card canopy-card">
          <div className="card-header">
            <h2 className="card-title">Canopy Coverage Deficit (Top Wards)</h2>
            <p className="card-subtitle">NDVI-classified tree canopy percentage vs 15% floor</p>
          </div>
          <CanopyBarChart wards={topWards} />
        </div>
      </div>

      {/* Interactive Cooling Budget ROI & Impact Simulator */}
      <RoiCalculatorCard 
        wards={wards} 
        onApplyIntervention={(allocation) => {
          onNavigateToIntervention(allocation.wardId);
        }} 
      />

      {/* Side-by-Side Ward Comparison (TC-09) */}
      <WardComparisonCard 
        wards={wards}
        onNavigateToWard={onNavigateToWard}
      />

      {/* Top-10 Highest-Heat Wards Table (PRD Section 2.3 & 6.2) */}
      <div className="card top-wards-card">
        <div className="card-header flex-between">
          <div>
            <h2 className="card-title">Top 10 Highest-Heat Wards ("Cool Spot Priority List")</h2>
            <p className="card-subtitle">Ranked by latest Land Surface Temperature (LST °C) descending</p>
          </div>
          <span className="priority-badge">Actionable Interventions Priority</span>
        </div>

        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Rank</th>
                <th>Ward Name & Number</th>
                <th>Latest Mean LST (°C)</th>
                <th>Tree Canopy %</th>
                <th>Thermal Severity</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <>
                  <SkeletonTableRow columns={6} />
                  <SkeletonTableRow columns={6} />
                  <SkeletonTableRow columns={6} />
                </>
              ) : (
                topWards.map((ward, idx) => {
                  const lstColor = getLSTColor(ward.latestMeanLstCelsius, true);
                  return (
                    <tr key={ward.wardId} className="table-row-hover">
                      <td className="rank-cell">
                        <span className={`rank-number ${idx < 3 ? 'top-three' : ''}`}>#{idx + 1}</span>
                      </td>
                      <td className="ward-name-cell">
                        <strong>{ward.wardName}</strong>
                        <span className="ward-number-sub">Ward {ward.wardNumber}</span>
                      </td>
                      <td className="lst-cell">
                        <span className="lst-pill" style={{ backgroundColor: `${lstColor}25`, color: lstColor, borderColor: lstColor }}>
                          <Flame size={14} /> {ward.latestMeanLstCelsius}°C
                        </span>
                      </td>
                      <td className="canopy-cell">
                        <span className="canopy-pill">
                          <TreePine size={14} /> {ward.latestCanopyCoverPercentage}%
                        </span>
                      </td>
                      <td>
                        <span className="severity-text" style={{ color: lstColor }}>
                          ● {getLSTSeverityLabel(ward.latestMeanLstCelsius)}
                        </span>
                      </td>
                      <td className="actions-cell">
                        <button
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => onNavigateToWard(ward.wardId)}
                        >
                          View Detail
                        </button>
                        <button
                          className="btn btn-sm btn-primary ml-2"
                          onClick={() => onNavigateToIntervention(ward.wardId)}
                        >
                          <PlusCircle size={14} /> Plan Intervention
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
