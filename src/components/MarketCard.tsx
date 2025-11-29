import Link from 'next/link';
import { useEffect, useState } from 'react';
import { isMarketExpired } from '@/lib/market-utils';
import { getSomniaSDK } from '@/lib/somnia-client';
import { betSchema } from '@/lib/schemas';
import { extractValue } from '@/lib/market-utils';

export interface Market {
  marketId: string;
  question: string;
  category: string;
  deadline: number;
  creator: string;
  createdAt: number;
  resolved: boolean;
}

interface MarketCardProps {
  market: Market;
}

interface BetStats {
  favorOdds: number;
  againstOdds: number;
  totalVolume: number;
  bettorCount: number;
}

function formatTimeRemaining(deadline: number): string {
  const now = Math.floor(Date.now() / 1000);
  const difference = deadline - now;

  if (difference <= 0) return 'Ended';

  const days = Math.floor(difference / (60 * 60 * 24));
  const hours = Math.floor((difference % (60 * 60 * 24)) / (60 * 60));

  if (days > 0) return `Ends in ${days}d`;
  if (hours > 0) return `Ends in ${hours}h`;
  return 'Ends soon';
}

export default function MarketCard({ market }: MarketCardProps) {
  const expired = isMarketExpired(market.deadline);

  const [betStats, setBetStats] = useState<BetStats>({
    favorOdds: 50,
    againstOdds: 50,
    totalVolume: 0,
    bettorCount: 0,
  });
  const [loadingStats, setLoadingStats] = useState(true);

  useEffect(() => {
    const loadBetStats = async () => {
      try {
        const sdk = getSomniaSDK();
        const schemaId = await sdk.streams.computeSchemaId(betSchema);

        // Get all known bet publishers from localStorage
        const publishers = typeof window !== 'undefined'
          ? JSON.parse(localStorage.getItem('betPublishers') || '[]')
          : [];

        if (publishers.length === 0) {
          setLoadingStats(false);
          return;
        }

        let favorTotal = 0;
        let againstTotal = 0;
        const uniqueBettors = new Set<string>();

        for (const publisher of publishers) {
          try {
            const rows = await sdk.streams.getAllPublisherDataForSchema(schemaId, publisher);

            if (Array.isArray(rows)) {
              for (const row of rows) {
                const rowMarketId = String(extractValue(row[0]));
                if (rowMarketId !== market.marketId) continue;

                const bettor = String(extractValue(row[1]));
                const outcome = Boolean(extractValue(row[2]));
                const amount = BigInt(extractValue(row[3]));

                uniqueBettors.add(bettor);

                if (outcome) {
                  favorTotal += Number(amount) / 1e18;
                } else {
                  againstTotal += Number(amount) / 1e18;
                }
              }
            }
          } catch (err) {
            console.warn('Failed to fetch from bet publisher:', publisher, err);
          }
        }

        const total = favorTotal + againstTotal;
        const favorOdds = total > 0 ? Math.round((favorTotal / total) * 100) : 50;
        const againstOdds = 100 - favorOdds;

        setBetStats({
          favorOdds,
          againstOdds,
          totalVolume: total,
          bettorCount: uniqueBettors.size,
        });
      } catch (err) {
        console.error('Failed to load bet stats:', err);
      } finally {
        setLoadingStats(false);
      }
    };

    loadBetStats();
  }, [market.marketId]);

  const calculateOdds = (outcome: 'FAVOR' | 'AGAINST') => {
    if (outcome === 'FAVOR') {
      return betStats.favorOdds > 0 ? (betStats.favorOdds / 100).toFixed(2) : '0.50';
    } else {
      return betStats.againstOdds > 0 ? (betStats.againstOdds / 100).toFixed(2) : '0.50';
    }
  };

  return (
    <Link href={`/market/${market.marketId}`} style={{ textDecoration: 'none' }}>
      <div style={{
        position: 'relative',
        background: 'rgba(255, 255, 255, 0.03)',
        border: '1px solid rgba(255, 255, 255, 0.1)',
        borderRadius: '12px',
        overflow: 'hidden',
        cursor: 'pointer',
        transition: 'all 0.2s ease',
        padding: '20px',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.2)';
        e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.1)';
        e.currentTarget.style.background = 'rgba(255, 255, 255, 0.03)';
      }}
      >
        {/* Category Tag */}
        <div style={{
          display: 'inline-flex',
          alignSelf: 'flex-start',
          padding: '4px 12px',
          borderRadius: '6px',
          background: 'rgba(138, 43, 226, 0.2)',
          border: '1px solid rgba(138, 43, 226, 0.3)',
        }}>
          <span style={{
            fontSize: '11px',
            fontWeight: '600',
            color: '#a78bfa',
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
          }}>
            {market.category}
          </span>
        </div>

        {/* Question */}
        <h3 style={{
          color: 'white',
          fontSize: '16px',
          fontWeight: '600',
          lineHeight: '1.4',
          margin: 0,
          minHeight: '44px',
        }}>
          {market.question}
        </h3>

        {/* Volume and Ends In */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: '13px',
          color: 'rgba(255, 255, 255, 0.5)',
          paddingBottom: '12px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
        }}>
          <span>Volume: ${loadingStats ? '...' : betStats.totalVolume.toFixed(2)}</span>
          <span>{formatTimeRemaining(market.deadline)}</span>
        </div>

        {/* Progress Bar */}
        <div style={{
          width: '100%',
          height: '6px',
          background: 'rgba(255, 255, 255, 0.05)',
          borderRadius: '3px',
          overflow: 'hidden',
          position: 'relative',
          display: 'flex',
        }}>
          {/* FAVOR portion (cyan) */}
          <div style={{
            height: '100%',
            width: `${betStats.favorOdds}%`,
            background: 'linear-gradient(to right, #00F5D4, #00C4B8)',
            transition: 'width 0.3s ease',
          }} />
          {/* AGAINST portion (pink) */}
          <div style={{
            height: '100%',
            width: `${betStats.againstOdds}%`,
            background: 'linear-gradient(to right, #FF47A6, #D946EF)',
            transition: 'width 0.3s ease',
          }} />
        </div>

        {/* Buttons */}
        <div style={{
          display: 'flex',
          gap: '12px',
          marginTop: '4px',
        }}>
          <button style={{
            flex: 1,
            padding: '10px',
            borderRadius: '6px',
            background: 'rgba(0, 245, 212, 0.15)',
            border: '1px solid rgba(0, 245, 212, 0.3)',
            color: '#00F5D4',
            fontSize: '14px',
            fontWeight: '600',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '2px',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'rgba(0, 245, 212, 0.25)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'rgba(0, 245, 212, 0.15)';
          }}>
            <span style={{ fontSize: '11px', opacity: 0.8 }}>Yes</span>
            <span style={{ fontSize: '15px', fontWeight: '700' }}>${calculateOdds('FAVOR')}</span>
          </button>

          <button style={{
            flex: 1,
            padding: '10px',
            borderRadius: '6px',
            background: 'rgba(255, 71, 166, 0.15)',
            border: '1px solid rgba(255, 71, 166, 0.3)',
            color: '#FF47A6',
            fontSize: '14px',
            fontWeight: '600',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '2px',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'rgba(255, 71, 166, 0.25)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'rgba(255, 71, 166, 0.15)';
          }}>
            <span style={{ fontSize: '11px', opacity: 0.8 }}>No</span>
            <span style={{ fontSize: '15px', fontWeight: '700' }}>${calculateOdds('AGAINST')}</span>
          </button>
        </div>
      </div>
    </Link>
  );
}
