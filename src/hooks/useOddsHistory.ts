import { useEffect, useState } from 'react';
import type { Odds } from '@/lib/market-utils';
import type { BetRecord } from './useBetHistory';

export interface OddsHistoryPoint {
  timestamp: number;
  favorOdds: number;
  againstOdds: number;
  favorTotal: string;
  againstTotal: string;
}

function calculateOddsFromBets(bets: BetRecord[]): { favorOdds: number; againstOdds: number } {
  let favorTotal = BigInt(0);
  let againstTotal = BigInt(0);

  bets.forEach(bet => {
    if (bet.outcome) {
      favorTotal += bet.amount;
    } else {
      againstTotal += bet.amount;
    }
  });

  const total = favorTotal + againstTotal;
  if (total === BigInt(0)) {
    return { favorOdds: 50, againstOdds: 50 };
  }

  const favorOdds = Number((favorTotal * BigInt(10000)) / total) / 100;
  const againstOdds = Number((againstTotal * BigInt(10000)) / total) / 100;

  return { favorOdds, againstOdds };
}

export function useOddsHistory(odds: Odds, bets?: BetRecord[]) {
  const [history, setHistory] = useState<OddsHistoryPoint[]>([]);
  const [initialized, setInitialized] = useState(false);

  // Build initial history from bet history
  useEffect(() => {
    if (!bets || bets.length === 0 || initialized) return;

    // Sort bets by timestamp (oldest first)
    const sortedBets = [...bets].sort((a, b) => a.timestamp - b.timestamp);

    const historicalPoints: OddsHistoryPoint[] = [];
    let runningBets: BetRecord[] = [];

    sortedBets.forEach(bet => {
      runningBets.push(bet);

      // Calculate odds after this bet
      const { favorOdds, againstOdds } = calculateOddsFromBets(runningBets);

      // Only add if odds changed
      const lastPoint = historicalPoints[historicalPoints.length - 1];
      if (!lastPoint ||
          lastPoint.favorOdds !== favorOdds ||
          lastPoint.againstOdds !== againstOdds) {

        let favorTotal = BigInt(0);
        let againstTotal = BigInt(0);
        runningBets.forEach(b => {
          if (b.outcome) favorTotal += b.amount;
          else againstTotal += b.amount;
        });

        historicalPoints.push({
          timestamp: bet.timestamp * 1000, // Convert to milliseconds
          favorOdds,
          againstOdds,
          favorTotal: favorTotal.toString(),
          againstTotal: againstTotal.toString(),
        });
      }
    });

    if (historicalPoints.length > 0) {
      setHistory(historicalPoints);
      setInitialized(true);
    }
  }, [bets, initialized]);

  // Continue tracking real-time changes
  useEffect(() => {
    if (!initialized) return;

    // Add new data point when odds change
    const newPoint: OddsHistoryPoint = {
      timestamp: Date.now(),
      favorOdds: odds.favorOdds,
      againstOdds: odds.againstOdds,
      favorTotal: odds.favorTotal.toString(),
      againstTotal: odds.againstTotal.toString(),
    };

    setHistory((prev) => {
      // Only add if odds actually changed
      const lastPoint = prev[prev.length - 1];
      if (lastPoint &&
          lastPoint.favorOdds === newPoint.favorOdds &&
          lastPoint.againstOdds === newPoint.againstOdds) {
        return prev;
      }

      return [...prev, newPoint];
    });
  }, [odds.favorOdds, odds.againstOdds, odds.favorTotal, odds.againstTotal, initialized]);

  return history;
}
