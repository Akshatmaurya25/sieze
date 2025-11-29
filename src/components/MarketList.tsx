import { useEffect, useState } from 'react';
import { getSomniaSDK } from '@/lib/somnia-client';
import { marketSchema } from '@/lib/schemas';
import { extractValue } from '@/lib/market-utils';
import MarketCard, { Market } from './MarketCard';

interface MarketListProps {
  selectedCategory?: string;
  limit?: number;
}

export default function MarketList({ selectedCategory = 'All', limit }: MarketListProps) {
  const [markets, setMarkets] = useState<Market[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadMarkets = async () => {
    try {
      const sdk = getSomniaSDK();
      const schemaId = await sdk.streams.computeSchemaId(marketSchema);

      // Get all known market publishers from localStorage
      const publishers = typeof window !== 'undefined'
        ? JSON.parse(localStorage.getItem('marketPublishers') || '[]')
        : [];

      if (publishers.length === 0) {
        setMarkets([]);
        setLoading(false);
        return;
      }

      // Aggregate markets from all publishers
      const allMarkets: Market[] = [];

      for (const publisher of publishers) {
        try {
          const rows = await sdk.streams.getAllPublisherDataForSchema(schemaId, publisher);

          if (Array.isArray(rows) && rows.length > 0) {
            const parsedMarkets: Market[] = rows.map((row: any) => ({
              marketId: String(extractValue(row[0])),
              question: String(extractValue(row[1])),
              category: String(extractValue(row[2])),
              deadline: Number(extractValue(row[3])),
              creator: String(extractValue(row[4])),
              createdAt: Number(extractValue(row[5])),
              resolved: Boolean(extractValue(row[6])),
            }));
            allMarkets.push(...parsedMarkets);
          }
        } catch (err) {
          console.warn('Failed to fetch from publisher:', publisher, err);
        }
      }

      // Sort by creation time (newest first)
      allMarkets.sort((a, b) => b.createdAt - a.createdAt);

      // Filter by category if not 'All'
      let filtered = selectedCategory === 'All'
        ? allMarkets
        : allMarkets.filter(m => m.category === selectedCategory);

      // Apply limit if specified
      if (limit && limit > 0) {
        filtered = filtered.slice(0, limit);
      }

      setMarkets(filtered);
    } catch (err: any) {
      console.error('Failed to load markets:', err);
      setError('Failed to load markets');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMarkets();
  }, [selectedCategory]);

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '60px' }}>
        <div style={{
          width: '60px',
          height: '60px',
          border: '4px solid var(--border-color)',
          borderTop: '4px solid #667eea',
          borderRadius: '50%',
          margin: '0 auto 20px',
          animation: 'spin 1s linear infinite',
        }} />
        <div style={{ fontSize: '18px', color: 'var(--text-secondary)' }}>Loading markets...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ textAlign: 'center', padding: '60px' }}>
        <div style={{ fontSize: '48px', marginBottom: '16px' }}>⚠️</div>
        <div style={{ fontSize: '18px', color: 'crimson', marginBottom: '16px' }}>{error}</div>
        <button
          onClick={loadMarkets}
          style={{
            marginTop: '16px',
            padding: '12px 32px',
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer',
            fontSize: '16px',
            fontWeight: '600',
          }}
        >
          Retry
        </button>
      </div>
    );
  }

  if (markets.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '80px 20px' }}>
        <div style={{ fontSize: '72px', marginBottom: '24px' }}>🎯</div>
        <div style={{ fontSize: '24px', color: 'var(--text-primary)', marginBottom: '12px', fontWeight: '600' }}>
          {selectedCategory === 'All'
            ? 'No Active Markets Yet'
            : `No ${selectedCategory} Markets Yet`
          }
        </div>
        <div style={{ fontSize: '16px', color: 'var(--text-secondary)', marginBottom: '32px', maxWidth: '400px', margin: '0 auto 32px' }}>
          {selectedCategory === 'All'
            ? 'Be the first to create a prediction market! Ask any FAVOR/AGAINST question about the future.'
            : `Be the first to create a ${selectedCategory} prediction market!`
          }
        </div>
        <div style={{
          display: 'inline-block',
          padding: '12px 24px',
          background: 'var(--bg-tertiary)',
          borderRadius: '8px',
          fontSize: '14px',
          color: 'var(--text-secondary)',
        }}>
          💡 Try: &quot;Will Bitcoin hit $100k by December 2025?&quot;
        </div>
      </div>
    );
  }

  return (
    <div style={{
      display: 'flex',
      flexWrap: 'wrap',
      gap: '20px',
      padding: '20px 0',
    }}>
      {markets.map((market) => (
        <div
          key={market.marketId}
          style={{
            flex: '1 1 calc(33.333% - 14px)',
            minWidth: '300px',
            maxWidth: 'calc(33.333% - 14px)',
          }}
        >
          <MarketCard market={market} />
        </div>
      ))}
    </div>
  );
}
