import { useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import type { OddsHistoryPoint } from '@/hooks/useOddsHistory';

interface OddsChartProps {
  history: OddsHistoryPoint[];
}

const DISPLAY_OPTIONS = [
  { value: 10, label: 'Last 10' },
  { value: 20, label: 'Last 20' },
  { value: 50, label: 'Last 50' },
  { value: 100, label: 'Last 100' },
  { value: -1, label: 'All' },
];

export default function OddsChart({ history }: OddsChartProps) {
  const [displayLimit, setDisplayLimit] = useState(-1); // Default to "All"

  if (history.length === 0) {
    return (
      <div style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'rgba(255, 255, 255, 0.5)',
      }}>
        <h3 style={{ fontSize: '18px', marginBottom: '8px', fontWeight: '600' }}>Odds History</h3>
        <div style={{ fontSize: '14px' }}>
          Waiting for bet activity to show chart...
        </div>
      </div>
    );
  }

  // Apply display limit
  const displayedHistory = displayLimit === -1
    ? history
    : history.slice(-displayLimit);

  // Format data for Recharts
  const chartData = displayedHistory.map((point) => ({
    time: new Date(point.timestamp).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    }),
    favor: point.favorOdds,
    against: point.againstOdds,
  }));

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
          <defs>
            <linearGradient id="favorGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#00F5D4" stopOpacity={0.2} />
              <stop offset="100%" stopColor="#00F5D4" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="againstGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FF47A6" stopOpacity={0.2} />
              <stop offset="100%" stopColor="#FF47A6" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.1)" />
          <XAxis
            dataKey="time"
            stroke="rgba(255, 255, 255, 0.5)"
            style={{ fontSize: '11px', fill: 'rgba(255, 255, 255, 0.5)' }}
            tickLine={false}
          />
          <YAxis
            stroke="rgba(255, 255, 255, 0.5)"
            style={{ fontSize: '11px', fill: 'rgba(255, 255, 255, 0.5)' }}
            domain={[0, 100]}
            tickFormatter={(value) => `${value}%`}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              background: 'rgba(10, 15, 30, 0.95)',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              borderRadius: '8px',
              padding: '8px 12px',
              fontSize: '12px',
            }}
            labelStyle={{ color: 'rgba(255, 255, 255, 0.7)', marginBottom: '4px' }}
            itemStyle={{ color: 'white' }}
            formatter={(value: number, name: string) => [
              `${value.toFixed(1)}%`,
              name === 'favor' ? 'FAVOR' : 'AGAINST'
            ]}
          />
          <Legend
            wrapperStyle={{
              paddingTop: '12px',
              fontSize: '12px',
            }}
            iconType="circle"
            formatter={(value) => value === 'favor' ? 'FAVOR' : 'AGAINST'}
          />
          <Line
            type="monotone"
            dataKey="favor"
            stroke="#00F5D4"
            strokeWidth={2}
            name="favor"
            dot={{ fill: '#00F5D4', r: 3 }}
            activeDot={{ r: 5, fill: '#00F5D4' }}
          />
          <Line
            type="monotone"
            dataKey="against"
            stroke="#FF47A6"
            strokeWidth={2}
            name="against"
            dot={{ fill: '#FF47A6', r: 3 }}
            activeDot={{ r: 5, fill: '#FF47A6' }}
          />
        </LineChart>
      </ResponsiveContainer>

      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '8px 12px',
        background: 'rgba(255, 255, 255, 0.05)',
        borderRadius: '6px',
        fontSize: '11px',
        color: 'rgba(255, 255, 255, 0.5)',
      }}>
        <div>
          Showing {displayLimit === -1 ? history.length : Math.min(displayLimit, history.length)} of {history.length} update{history.length !== 1 ? 's' : ''} 
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '11px', color: 'rgba(255, 255, 255, 0.6)' }}>Display:</span>
          <select
            value={displayLimit}
            onChange={(e) => setDisplayLimit(Number(e.target.value))}
            style={{
              padding: '4px 8px',
              borderRadius: '4px',
              background: 'rgba(255, 255, 255, 0.1)',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              color: 'white',
              fontSize: '11px',
              cursor: 'pointer',
              outline: 'none',
            }}
          >
            {DISPLAY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value} style={{ background: '#0A0F1E' }}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
