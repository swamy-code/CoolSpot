import React, { useState } from 'react';
import { getLSTColor } from '../../utils/heatColorScale.js';
import { formatINR } from '../../utils/dateFormat.js';
import { 
  Calculator, 
  DollarSign, 
  TrendingDown, 
  HeartPulse, 
  TreePine, 
  Zap, 
  ShieldCheck, 
  PlusCircle,
  Sparkles,
  ArrowRight,
  HelpCircle
} from 'lucide-react';

export const RoiCalculatorCard = ({ wards = [], onApplyIntervention }) => {
  const [selectedWardId, setSelectedWardId] = useState(wards[0]?.wardId || 'w-104');
  const [interventionType, setInterventionType] = useState('SHADE_TREES');
  const [budgetInr, setBudgetInr] = useState(5000000); // Default ₹50 Lakhs (5M INR)
  const [timelineMonths, setTimelineMonths] = useState(24);

  const selectedWard = wards.find(w => w.wardId === selectedWardId) || wards[0] || {
    wardName: "Gajuwaka Industrial Hub",
    wardNumber: 45,
    latestMeanLstCelsius: 41.8,
    population: 84210,
    latestCanopyCoverPercentage: 12.4
  };

  // Dynamic Mathematical Simulation Formulas
  const simulateImpact = () => {
    const budget = Number(budgetInr);
    
    // Cost per unit rates (INR)
    let unitCost = 1500; // Shade trees per unit
    let coolingEfficiencyCoeff = 0.00000036; // LST drop per INR
    let canopyEfficiencyCoeff = 0.0000017;  // Canopy % gain per INR
    let healthSavingsMultiplier = 2.8;       // INR health savings per budget INR spent
    let unitLabel = "Trees Planted";

    if (interventionType === 'COOL_ROOFS') {
      unitCost = 120; // per m²
      coolingEfficiencyCoeff = 0.00000042;
      canopyEfficiencyCoeff = 0.0000004;
      healthSavingsMultiplier = 2.2;
      unitLabel = "m² Cool Roof Coated";
    } else if (interventionType === 'GREEN_CORRIDOR') {
      unitCost = 850; // per m²
      coolingEfficiencyCoeff = 0.00000048;
      canopyEfficiencyCoeff = 0.0000022;
      healthSavingsMultiplier = 3.2;
      unitLabel = "m² Green Corridor";
    } else if (interventionType === 'WATER_FEATURES') {
      unitCost = 450000; // per misting station
      coolingEfficiencyCoeff = 0.00000030;
      canopyEfficiencyCoeff = 0.0;
      healthSavingsMultiplier = 2.5;
      unitLabel = "Misting Hubs";
    }

    const unitsCount = Math.floor(budget / unitCost);
    const lstCoolingDegrees = parseFloat((budget * coolingEfficiencyCoeff).toFixed(2));
    const projectedLST = parseFloat((selectedWard.latestMeanLstCelsius - lstCoolingDegrees).toFixed(2));
    const canopyGainPct = parseFloat((budget * canopyEfficiencyCoeff).toFixed(2));
    const projectedCanopy = parseFloat((selectedWard.latestCanopyCoverPercentage + canopyGainPct).toFixed(2));
    
    const healthCostSavingsInr = Math.round(budget * healthSavingsMultiplier);
    const co2OffsetTonsYear = Math.round((unitsCount * (interventionType === 'SHADE_TREES' ? 0.022 : 0.008)) * 10) / 10;
    const protectedResidentsCount = Math.min(selectedWard.population || 50000, Math.round(unitsCount * 18));

    return {
      unitsCount,
      unitLabel,
      lstCoolingDegrees,
      projectedLST,
      canopyGainPct,
      projectedCanopy,
      healthCostSavingsInr,
      co2OffsetTonsYear,
      protectedResidentsCount
    };
  };

  const impact = simulateImpact();
  const initialLstColor = getLSTColor(selectedWard.latestMeanLstCelsius, true);
  const projectedLstColor = getLSTColor(impact.projectedLST, true);

  return (
    <div className="roi-calculator-card">
      <div className="roi-card-header">
        <div className="roi-header-title">
          <div className="roi-icon-badge">
            <Calculator size={22} />
          </div>
          <div>
            <h2 className="roi-title">GVMC Cooling Budget ROI & Impact Simulator</h2>
            <p className="roi-subtitle">
              Simulate LST surface heat reduction, health cost savings (₹), and canopy gains before committing municipal funds
            </p>
          </div>
        </div>
        <span className="roi-version-tag">
          <Sparkles size={12} /> Predictive Impact Engine
        </span>
      </div>

      <div className="roi-calculator-body">
        {/* Left Inputs Controls Panel */}
        <div className="roi-inputs-panel">
          <h3 className="panel-section-title">1. Select Ward & Intervention Parameters</h3>

          {/* Ward Select */}
          <div className="form-group mb-4">
            <label className="form-label">Target Ward Location</label>
            <select
              className="form-select"
              value={selectedWardId}
              onChange={(e) => setSelectedWardId(e.target.value)}
            >
              {wards.map(w => (
                <option key={w.wardId} value={w.wardId}>
                  Ward {w.wardNumber}: {w.wardName} (Current LST: {w.latestMeanLstCelsius}°C)
                </option>
              ))}
            </select>
          </div>

          {/* Intervention Type Select */}
          <div className="form-group mb-4">
            <label className="form-label">Intervention Type</label>
            <select
              className="form-select"
              value={interventionType}
              onChange={(e) => setInterventionType(e.target.value)}
            >
              <option value="SHADE_TREES">🌳 Dense Shade Trees Plantation (₹1,500/tree)</option>
              <option value="COOL_ROOFS">🏠 High-Albedo Cool Roofs Coating (₹120/m²)</option>
              <option value="GREEN_CORRIDOR">🌿 Green Corridor & Linear Parks (₹850/m²)</option>
              <option value="WATER_FEATURES">💧 Urban Misting & Water Features (₹4,50,000/hub)</option>
            </select>
          </div>

          {/* Budget Interactive Slider */}
          <div className="form-group mb-4">
            <div className="flex-between mb-1">
              <label className="form-label">Municipal Budget Allocation (INR ₹)</label>
              <span className="budget-value-badge">{formatINR(budgetInr)}</span>
            </div>
            <input
              type="range"
              min="500000"
              max="50000000"
              step="500000"
              value={budgetInr}
              onChange={(e) => setBudgetInr(Number(e.target.value))}
              className="roi-slider"
            />
            <div className="slider-ticks">
              <span>₹5 Lakhs</span>
              <span>₹2.5 Crores</span>
              <span>₹5 Crores</span>
            </div>
          </div>

          {/* Timeline Selector */}
          <div className="form-group mb-4">
            <label className="form-label">Project Execution Timeline</label>
            <select
              className="form-select"
              value={timelineMonths}
              onChange={(e) => setTimelineMonths(Number(e.target.value))}
            >
              <option value={12}>12 Months (Rapid Rollout)</option>
              <option value={24}>24 Months (Standard Season)</option>
              <option value={36}>36 Months (Multi-Year Phase)</option>
            </select>
          </div>
        </div>

        {/* Right Output ROI Results Panel */}
        <div className="roi-outputs-panel">
          <h3 className="panel-section-title">2. Projected Micro-Climate & Financial Impact</h3>

          {/* LST Temperature Drop Comparison */}
          <div className="temp-impact-banner mb-4">
            <div className="temp-before-after">
              <div className="temp-box before">
                <span className="temp-box-label">Current Surface LST</span>
                <span className="temp-box-num" style={{ color: initialLstColor }}>{selectedWard.latestMeanLstCelsius}°C</span>
              </div>

              <div className="temp-arrow-divider">
                <TrendingDown size={24} className="text-green-400" />
                <span className="cooling-drop-pill">-{impact.lstCoolingDegrees}°C Drop</span>
              </div>

              <div className="temp-box after">
                <span className="temp-box-label">Projected LST Surface</span>
                <span className="temp-box-num" style={{ color: projectedLstColor }}>{impact.projectedLST}°C</span>
              </div>
            </div>
          </div>

          {/* ROI Metric Grid */}
          <div className="roi-metrics-grid mb-4">
            <div className="roi-metric-box">
              <div className="roi-metric-icon green">
                <HeartPulse size={18} />
              </div>
              <div className="roi-metric-details">
                <span className="roi-metric-val">{formatINR(impact.healthCostSavingsInr)}</span>
                <span className="roi-metric-label">Estimated Health & Energy Savings</span>
              </div>
            </div>

            <div className="roi-metric-box">
              <div className="roi-metric-icon blue">
                <TreePine size={18} />
              </div>
              <div className="roi-metric-details">
                <span className="roi-metric-val">{impact.unitsCount.toLocaleString()} {impact.unitLabel}</span>
                <span className="roi-metric-label">Canopy Gain: +{impact.canopyGainPct}% (To {impact.projectedCanopy}%)</span>
              </div>
            </div>

            <div className="roi-metric-box">
              <div className="roi-metric-icon orange">
                <ShieldCheck size={18} />
              </div>
              <div className="roi-metric-details">
                <span className="roi-metric-val">{impact.protectedResidentsCount.toLocaleString()} Residents</span>
                <span className="roi-metric-label">Outdoor Workers & Elderly Protected</span>
              </div>
            </div>

            <div className="roi-metric-box">
              <div className="roi-metric-icon purple">
                <Zap size={18} />
              </div>
              <div className="roi-metric-details">
                <span className="roi-metric-val">{impact.co2OffsetTonsYear} Tons/Year</span>
                <span className="roi-metric-label">CO₂ Carbon Offsetting Capacity</span>
              </div>
            </div>
          </div>

          {/* Action Button: Apply Calculation to Intervention Form */}
          <button
            className="btn btn-primary btn-block roi-action-btn"
            onClick={() => {
              if (onApplyIntervention) {
                onApplyIntervention({
                  wardId: selectedWardId,
                  interventionType,
                  budgetAllocatedInr: budgetInr,
                  plannedUnits: impact.unitsCount
                });
              }
            }}
          >
            <PlusCircle size={16} /> 
            Apply Simulated Allocation & Plan Intervention ({formatINR(budgetInr)})
            <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
};
