import { useState, useEffect } from 'react';
import { getSomniaSDK } from '@/lib/somnia-client';
import { resolutionSchema } from '@/lib/schemas';
import { extractValue } from '@/lib/market-utils';

export interface Resolution {
  marketId: string;
  winningOutcome: boolean; // true = FAVOR, false = AGAINST
  resolvedAt: number;
  resolver: string;
  evidence: string;
}

export function useResolution(marketId: string) {
  const [resolution, setResolution] = useState<Resolution | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!marketId) {
      setLoading(false);
      return;
    }

    const loadResolution = async () => {
      try {
        const sdk = getSomniaSDK();
        const schemaId = await sdk.streams.computeSchemaId(resolutionSchema);

        // Get all known publishers (resolvers can publish resolutions)
        const publishers = typeof window !== 'undefined'
          ? JSON.parse(localStorage.getItem('resolverPublishers') || '[]')
          : [];

        if (publishers.length === 0) {
          setLoading(false);
          return;
        }

        // Look for resolution data
        for (const publisher of publishers) {
          try {
            const rows = await sdk.streams.getAllPublisherDataForSchema(schemaId, publisher);

            if (Array.isArray(rows)) {
              for (const row of rows) {
                const rowMarketId = String(extractValue(row[0]));

                if (rowMarketId === marketId) {
                  setResolution({
                    marketId: rowMarketId,
                    winningOutcome: Boolean(extractValue(row[1])),
                    resolvedAt: Number(extractValue(row[2])),
                    resolver: String(extractValue(row[3])),
                    evidence: String(extractValue(row[4])),
                  });
                  setLoading(false);
                  return;
                }
              }
            }
          } catch (err) {
            console.warn('Failed to fetch from resolution publisher:', publisher, err);
          }
        }

        setLoading(false);
      } catch (err) {
        console.error('Failed to load resolution:', err);
        setLoading(false);
      }
    };

    loadResolution();
  }, [marketId]);

  return { resolution, loading };
}
