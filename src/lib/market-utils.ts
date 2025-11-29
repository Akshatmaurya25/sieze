import { keccak256, toHex } from 'viem';

// Generate unique market ID from question and creator
export function generateMarketId(question: string, creator: string): `0x${string}` {
  return keccak256(toHex(`${question}-${creator}-${Date.now()}`));
}

// Generate unique bet ID
export function generateBetId(marketId: string, bettor: string): `0x${string}` {
  return keccak256(toHex(`${marketId}-${bettor}-${Date.now()}`));
}

// Calculate odds from bet totals
export interface Odds {
  favorOdds: number;
  againstOdds: number;
  favorTotal: bigint;
  againstTotal: bigint;
}

export function calculateOdds(favorBets: bigint, againstBets: bigint): Odds {
  const total = favorBets + againstBets;

  if (total === BigInt(0)) {
    return {
      favorOdds: 50,
      againstOdds: 50,
      favorTotal: BigInt(0),
      againstTotal: BigInt(0),
    };
  }

  const favorOdds = Number((favorBets * BigInt(10000)) / total) / 100;
  const againstOdds = Number((againstBets * BigInt(10000)) / total) / 100;

  return {
    favorOdds,
    againstOdds,
    favorTotal: favorBets,
    againstTotal: againstBets,
  };
}

// Helper to extract value from Somnia SDK field response
export const extractValue = (field: any): any => {
  return field?.value?.value ?? field?.value ?? field;
};

// Format timestamp to readable date
export function formatDate(timestamp: number): string {
  const ms = String(timestamp).length <= 10 ? timestamp * 1000 : timestamp;
  return new Date(ms).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// Check if market has expired
export function isMarketExpired(deadline: number): boolean {
  const deadlineMs = String(deadline).length <= 10 ? deadline * 1000 : deadline;
  return Date.now() > deadlineMs;
}
