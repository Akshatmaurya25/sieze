import { useEffect, useState, useCallback, useRef } from 'react';
import { getSomniaSDK, getSomniaWebSocketSDK } from '@/lib/somnia-client';
import { betSchema, BET_PLACED_EVENT_ID } from '@/lib/schemas';
import { extractValue, calculateOdds, type Odds } from '@/lib/market-utils';

interface UseMarketWebSocketProps {
  marketId: string;
  enabled?: boolean;
}

export function useMarketWebSocket({ marketId, enabled = true }: UseMarketWebSocketProps) {
  const [odds, setOdds] = useState<Odds>({
    favorOdds: 50,
    againstOdds: 50,
    favorTotal: BigInt(0),
    againstTotal: BigInt(0),
  });
  const [isSubscribed, setIsSubscribed] = useState(false);
  const unsubscribeRef = useRef<(() => Promise<any>) | null>(null);

  const loadBets = useCallback(async () => {
    if (!marketId) return;

    try {
      const sdk = getSomniaSDK();
      const betSchemaId = await sdk.streams.computeSchemaId(betSchema);

      // Get all known bet publishers
      const betPublishers = typeof window !== 'undefined'
        ? JSON.parse(localStorage.getItem('betPublishers') || '[]')
        : [];

      let betRows: any[] = [];
      for (const publisher of betPublishers) {
        try {
          const rows = await sdk.streams.getAllPublisherDataForSchema(betSchemaId, publisher);
          if (Array.isArray(rows)) {
            betRows.push(...rows);
          }
        } catch (err) {
          console.warn('Failed to fetch bets from publisher:', publisher);
        }
      }

      let favorTotal = BigInt(0);
      let againstTotal = BigInt(0);

      betRows.forEach((row: any) => {
        const betMarketId = String(extractValue(row[0]));
        if (betMarketId === marketId) {
          const outcome = Boolean(extractValue(row[2]));
          const amount = BigInt(extractValue(row[3]));

          if (outcome) {
            favorTotal += amount;
          } else {
            againstTotal += amount;
          }
        }
      });

      const calculatedOdds = calculateOdds(favorTotal, againstTotal);
      setOdds(calculatedOdds);
    } catch (err) {
      console.error('Failed to load bets:', err);
    }
  }, [marketId]);

  // Set up real-time subscription
  const setupSubscription = useCallback(async () => {
    if (!marketId || !enabled) return;

    try {
      // Try to get WebSocket-enabled SDK
      const wsSDK = getSomniaWebSocketSDK();
      if (!wsSDK) {
        console.log('WebSocket SDK not available, falling back to polling');
        return false;
      }

      console.log('Setting up real-time subscription for BetPlaced events...');

      // Subscribe to BetPlaced events
      const result = await wsSDK.streams.subscribe({
        somniaStreamsEventId: BET_PLACED_EVENT_ID,
        ethCalls: [], // No additional ETH calls needed
        onData: (data: any) => {
          console.log('Received real-time bet event:', data);
          // When we receive a bet event, refresh the odds
          loadBets();
        },
        onError: (error: Error) => {
          console.error('Subscription error:', error);
        },
        onlyPushChanges: true,
      });

      if (result && 'subscriptionId' in result) {
        console.log('Subscribed to BetPlaced events:', result.subscriptionId);
        unsubscribeRef.current = result.unsubscribe;
        setIsSubscribed(true);
        return true;
      } else {
        console.warn('Failed to subscribe:', result);
        return false;
      }
    } catch (err) {
      console.error('Failed to setup subscription:', err);
      return false;
    }
  }, [marketId, enabled, loadBets]);

  useEffect(() => {
    if (!enabled || !marketId) return;

    // Initial load
    loadBets();

    let pollInterval: NodeJS.Timeout | null = null;

    // Try to set up real-time subscription
    const initSubscription = async () => {
      const subscribed = await setupSubscription();

      if (!subscribed) {
        // Fallback to polling if subscription fails
        console.log('Using polling fallback (every 3 seconds)');
        pollInterval = setInterval(() => {
          loadBets();
        }, 3000);
      }
    };

    initSubscription();

    // Cleanup
    return () => {
      if (pollInterval) {
        clearInterval(pollInterval);
      }
      if (unsubscribeRef.current) {
        unsubscribeRef.current().catch(console.error);
        unsubscribeRef.current = null;
        setIsSubscribed(false);
      }
    };
  }, [marketId, enabled, loadBets, setupSubscription]);

  return {
    odds,
    refresh: loadBets,
    isSubscribed, // Expose subscription status
  };
}
