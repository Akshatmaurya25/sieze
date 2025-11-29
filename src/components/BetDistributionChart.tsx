import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';
import type { Odds } from '@/lib/market-utils';
import { formatEther } from 'viem';

interface BetDistributionChartProps {
  odds: Odds;
}

const COLORS = {
  favor: '#00F5D4',
  against: '#FF47A6',
};

export default function BetDistributionChart({ odds }: BetDistributionChartProps) {
  const hasData = odds.favorTotal > BigInt(0) || odds.againstTotal > BigInt(0);

  const data = [
    { name: 'FAVOR', value: Number(formatEther(odds.favorTotal)), percentage: odds.favorOdds },
    { name: 'AGAINST', value: Number(formatEther(odds.againstTotal)), percentage: odds.againstOdds },
  ];

  if (!hasData) {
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
        <h3 style={{ fontSize: '18px', marginBottom: '8px', fontWeight: '600' }}>Bet Distribution</h3>
        <div style={{ fontSize: '14px' }}>
          No bets placed yet...
        </div>
      </div>
    );
  }

  const renderCustomLabel = (entry: any) => {
    return `${entry.percentage.toFixed(1)}%`;
  };

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <ResponsiveContainer width="100%" height="80%">
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            labelLine={false}
            label={(entry: any) => `${entry.percentage.toFixed(1)}%`}
            outerRadius="80%"
            dataKey="value"
            style={{ fontSize: '14px', fontWeight: '700' }}
          >
            <Cell fill={COLORS.favor} stroke={COLORS.favor} strokeWidth={3} />
            <Cell fill={COLORS.against} stroke={COLORS.against} strokeWidth={3} />
          </Pie>
          <Tooltip
            contentStyle={{
              background: 'rgba(10, 15, 30, 0.95)',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              borderRadius: '8px',
              padding: '8px 12px',
              fontSize: '12px',
            }}
            itemStyle={{
              color: 'white',
            }}
            labelStyle={{
              color: 'rgba(255, 255, 255, 0.7)',
            }}
            formatter={(value: number, name: string, props: any) => [
              <span key={name} style={{ color: 'white' }}>
                {value.toFixed(4)} STT ({props.payload.percentage.toFixed(1)}%)
              </span>,
              <span key={`${name}-label`} style={{ color: name === 'FAVOR' ? '#00F5D4' : '#FF47A6' }}>
                {name}
              </span>
            ]}
          />
          <Legend
            verticalAlign="bottom"
            height={36}
            iconType="circle"
            formatter={(value: string) => (
              <span style={{ color: 'rgba(255, 255, 255, 0.8)', fontSize: '13px' }}>{value}</span>
            )}
          />
        </PieChart>
      </ResponsiveContainer>

      <div style={{
        display: 'flex',
        justifyContent: 'space-around',
        padding: '12px 16px',
        background: 'rgba(255, 255, 255, 0.05)',
        borderRadius: '8px',
        gap: '16px',
      }}>
        <div style={{ textAlign: 'center', flex: 1 }}>
          <div style={{ fontSize: '11px', color: 'rgba(255, 255, 255, 0.5)', marginBottom: '4px' }}>FAVOR</div>
          <div style={{ fontSize: '14px', fontWeight: '600', color: COLORS.favor }}>
            {formatEther(odds.favorTotal)} STT
          </div>
        </div>
        <div style={{ width: '1px', background: 'rgba(255, 255, 255, 0.1)' }} />
        <div style={{ textAlign: 'center', flex: 1 }}>
          <div style={{ fontSize: '11px', color: 'rgba(255, 255, 255, 0.5)', marginBottom: '4px' }}>AGAINST</div>
          <div style={{ fontSize: '14px', fontWeight: '600', color: COLORS.against }}>
            {formatEther(odds.againstTotal)} STT
          </div>
        </div>
      </div>
    </div>
  );
}
