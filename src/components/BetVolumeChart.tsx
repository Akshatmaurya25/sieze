import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import type { BetRecord } from '@/hooks/useBetHistory';
import { formatEther } from 'viem';

interface BetVolumeChartProps {
  bets: BetRecord[];
}

export default function BetVolumeChart({ bets }: BetVolumeChartProps) {
  if (bets.length === 0) {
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
        <h3 style={{ fontSize: '18px', marginBottom: '8px', fontWeight: '600' }}>Bet Volume Over Time</h3>
        <div style={{ fontSize: '14px' }}>
          No bets placed yet...
        </div>
      </div>
    );
  }

  // Show all bets in reverse chronological order (oldest to newest for chart)
  const chartData = bets.reverse().map((bet, index) => ({
    time: new Date(bet.timestamp * 1000).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    }),
    favor: bet.outcome ? Number(formatEther(bet.amount)) : 0,
    against: !bet.outcome ? Number(formatEther(bet.amount)) : 0,
    bettor: `${bet.bettor.slice(0, 6)}...${bet.bettor.slice(-4)}`,
  }));

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} barCategoryGap="10%" margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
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
            tickFormatter={(value) => `${value} STT`}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              background: 'rgba(10, 15, 30, 0.95)',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              borderRadius: '8px',
              padding: '8px 12px',
              fontSize: '12px',
              color: 'white',
            }}
            formatter={(value: number) => `${value.toFixed(4)} STT`}
          />
          <Legend
            wrapperStyle={{
              paddingTop: '12px',
              fontSize: '12px',
              color: 'white',
            }}
            iconType="circle"
          />
          <Bar dataKey="favor" fill="#00F5D4" name="FAVOR" radius={[4, 4, 0, 0]} />
          <Bar dataKey="against" fill="#FF47A6" name="AGAINST" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>

      <div style={{
        padding: '8px 12px',
        background: 'rgba(255, 255, 255, 0.05)',
        borderRadius: '6px',
        fontSize: '11px',
        color: 'rgba(255, 255, 255, 0.5)',
        textAlign: 'center',
      }}>
        Showing all {bets.length} bet{bets.length !== 1 ? 's' : ''}
      </div>
    </div>
  );
}
