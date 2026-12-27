import React from 'react';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ReferenceLine 
} from 'recharts';
import { formatDate } from '../../utils/dateFormat.js';

export const HeatTrendChart = ({ data = [], criticalThreshold = 41.0 }) => {
  const formattedData = data.map(item => ({
    ...item,
    formattedDate: formatDate(item.captureDate)
  }));

  return (
    <div className="heat-trend-chart-container" style={{ width: '100%', height: 320 }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={formattedData} margin={{ top: 15, right: 25, left: 0, bottom: 25 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.5} />
          <XAxis 
            dataKey="formattedDate" 
            stroke="#94a3b8" 
            fontSize={12} 
            tickMargin={10} 
          />
          <YAxis 
            stroke="#94a3b8" 
            fontSize={12} 
            domain={['auto', 'auto']}
            unit="°C" 
          />
          <Tooltip 
            contentStyle={{ 
              backgroundColor: '#0f172a', 
              borderColor: '#334155', 
              borderRadius: '8px',
              color: '#f8fafc' 
            }}
            formatter={(value, name) => [
              `${value}°C`, 
              name === 'meanLstCelsius' ? 'Mean LST' : name === 'maxLstCelsius' ? 'Max LST' : 'Min LST'
            ]}
          />
          <Legend wrapperStyle={{ paddingTop: 10 }} />
          
          {/* Critical Threshold Line */}
          <ReferenceLine 
            y={criticalThreshold} 
            stroke="#ef4444" 
            strokeDasharray="4 4" 
            label={{ value: `Critical Threshold (${criticalThreshold}°C)`, fill: '#ef4444', fontSize: 11, position: 'top' }} 
          />

          <Line 
            type="monotone" 
            dataKey="meanLstCelsius" 
            name="Mean LST (°C)" 
            stroke="#f97316" 
            strokeWidth={3}
            activeDot={{ r: 7 }} 
          />
          <Line 
            type="monotone" 
            dataKey="maxLstCelsius" 
            name="Max Thermal Peak (°C)" 
            stroke="#ef4444" 
            strokeWidth={2}
            strokeDasharray="2 2" 
          />
          <Line 
            type="monotone" 
            dataKey="minLstCelsius" 
            name="Min LST (°C)" 
            stroke="#10b981" 
            strokeWidth={2}
            strokeDasharray="2 2" 
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};
