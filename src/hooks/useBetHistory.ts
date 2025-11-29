import { useEffect, useState } from 'react';
import { getSomniaSDK } from '@/lib/somnia-client';
import { betSchema } from '@/lib/schemas';
import { extractValue } from '@/lib/market-utils';

export interface BetRecord {
  bettor: string;
  outcome: boolean;
  amount: bigint;
  timestamp: number;
}

export function useBetHistory(marketId: string) {
  const [bets, setBets] = useState<BetRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const loadBets = async () => {
    if (!marketId) return;

    try {
      const sdk = getSomniaSDK();
      const betSchemaId = await sdk.streams.computeSchemaId(betSchema);

      const betPublishers = typeof window !== 'undefined'
        ? JSON.parse(localStorage.getItem('betPublishers') || '[]')
        : [];

      let allBets: BetRecord[] = [];

      for (const publisher of betPublishers) {
        try {
          const rows = await sdk.streams.getAllPublisherDataForSchema(betSchemaId, publisher);
          if (Array.isArray(rows)) {
            rows.forEach((row: any) => {
              const betMarketId = String(extractValue(row[0]));
              if (betMarketId === marketId) {
                allBets.push({
                  bettor: String(extractValue(row[1])),
                  outcome: Boolean(extractValue(row[2])),
                  amount: BigInt(extractValue(row[3])),
                  timestamp: Number(extractValue(row[4])),
                });
              }
            });
          }
        } catch (err) {
          console.warn('Failed to fetch bets from publisher:', publisher);
        }
      }

      // Sort by timestamp (newest first)
      allBets.sort((a, b) => b.timestamp - a.timestamp);

      setBets(allBets);
      setLoading(false);
    } catch (err) {
      console.error('Failed to load bet history:', err);
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBets();

  
    const interval = setInterval(loadBets, 3000);

    return () => clearInterval(interval);
  }, [marketId]);

  return { bets, loading, refresh: loadBets };
}
