import React from 'react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Cell, 
  ReferenceLine 
} from 'recharts';
import { getCanopyColor } from '../../utils/heatColorScale.js';

export const CanopyBarChart = ({ wards = [] }) => {
  // Take top 10 wards ordered by heat or canopy
  const chartData = wards.slice(0, 10).map(w => ({
    wardName: w.wardName.length > 14 ? w.wardName.substring(0, 12) + '...' : w.wardName,
    fullName: w.wardName,
    wardNumber: w.wardNumber,
    canopyCoverPercentage: w.latestCanopyCoverPercentage,
    meanLst: w.latestMeanLstCelsius
  }));

  return (
    <div className="canopy-bar-chart-container" style={{ width: '100%', height: 280 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 15, right: 15, left: -10, bottom: 25 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.5} />
          <XAxis 
            dataKey="wardName" 
            stroke="#94a3b8" 
            fontSize={11} 
            angle={-20} 
            textAnchor="end"
            interval={0}
          />
          <YAxis stroke="#94a3b8" fontSize={12} unit="%" domain={[0, 50]} />
          <Tooltip 
            contentStyle={{ 
              backgroundColor: '#0f172a', 
              borderColor: '#334155', 
              borderRadius: '8px', 
              color: '#f8fafc' 
            }}
            formatter={(val, name, item) => [
              `${val}% (LST: ${item.payload.meanLst}°C)`, 
              'Tree Canopy Cover'
            ]}
          />
          <ReferenceLine y={15} stroke="#f59e0b" strokeDasharray="3 3" label={{ value: 'Target Floor (15%)', fill: '#f59e0b', fontSize: 10 }} />
          <Bar dataKey="canopyCoverPercentage" radius={[4, 4, 0, 0]}>
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={getCanopyColor(entry.canopyCoverPercentage)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};
