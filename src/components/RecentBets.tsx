import type { BetRecord } from '@/hooks/useBetHistory';
import { formatEther } from 'viem';

interface RecentBetsProps {
  bets: BetRecord[];
  loading?: boolean;
}

export default function RecentBets({ bets, loading }: RecentBetsProps) {
  if (loading) {
    return (
      <div style={{
        background: 'var(--bg-secondary)',
        padding: '32px',
        borderRadius: '16px',
        boxShadow: '0 4px 16px var(--shadow)',
        textAlign: 'center',
      }}>
        <h3 style={{ fontSize: '20px', marginBottom: '12px' }}>Recent Bets</h3>
        <div style={{ color: 'var(--text-tertiary)', fontSize: '14px' }}>Loading bets...</div>
      </div>
    );
  }

  if (bets.length === 0) {
    return (
      <div style={{
        background: 'var(--bg-secondary)',
        padding: '32px',
        borderRadius: '16px',
        boxShadow: '0 4px 16px var(--shadow)',
        textAlign: 'center',
      }}>
        <h3 style={{ fontSize: '20px', marginBottom: '12px' }}>Recent Bets</h3>
        <div style={{ color: 'var(--text-tertiary)', fontSize: '14px' }}>No bets placed yet...</div>
      </div>
    );
  }

  const recentBets = bets.slice(0, 5);

  return (
    <div style={{
      background: 'var(--bg-secondary)',
      padding: '32px',
      borderRadius: '16px',
      boxShadow: '0 4px 16px var(--shadow)',
    }}>
      <h3 style={{ fontSize: '20px', marginBottom: '24px' }}>Recent Bets</h3>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {recentBets.map((bet, index) => {
          const timeAgo = getTimeAgo(bet.timestamp * 1000);
          return (
            <div
              key={index}
              style={{
                padding: '16px',
                background: 'var(--bg-tertiary)',
                borderRadius: '8px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                  <a
                    href={`https://explorer.somnia.network/address/${bet.bettor}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      color: '#667eea',
                      textDecoration: 'none',
                      fontWeight: '600',
                      fontSize: '14px',
                    }}
                    onMouseOver={(e) => e.currentTarget.style.textDecoration = 'underline'}
                    onMouseOut={(e) => e.currentTarget.style.textDecoration = 'none'}
                  >
                    {bet.bettor.slice(0, 6)}...{bet.bettor.slice(-4)}
                  </a>
                  <span style={{
                    fontSize: '12px',
                    padding: '2px 8px',
                    borderRadius: '4px',
                    background: bet.outcome ? '#11998e' : '#eb3349',
                    color: 'white',
                    fontWeight: '600',
                  }}>
                    {bet.outcome ? 'FAVOR' : 'AGAINST'}
                  </span>
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>{timeAgo}</div>
              </div>
              <div style={{
                fontSize: '18px',
                fontWeight: '700',
                color: bet.outcome ? '#11998e' : '#eb3349',
              }}>
                {formatEther(bet.amount)} STT
              </div>
            </div>
          );
        })}
      </div>

      {bets.length > 5 && (
        <div style={{
          marginTop: '16px',
          padding: '12px',
          background: 'var(--bg-tertiary)',
          borderRadius: '8px',
          fontSize: '12px',
          color: 'var(--text-secondary)',
          textAlign: 'center',
        }}>
          Showing 5 of {bets.length} total bets
        </div>
      )}
    </div>
  );
}

function getTimeAgo(timestamp: number): string {
  const now = Date.now();
  const diff = now - timestamp;
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 0) return `${days}d ago`;
  if (hours > 0) return `${hours}h ago`;
  if (minutes > 0) return `${minutes}m ago`;
  return `${seconds}s ago`;
}
