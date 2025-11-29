import { parseEther, formatEther, keccak256, toHex } from 'viem';
import escrowConfig from '../../escrow-config.json';
import escrowAbi from '../../escrow-abi.json';

export const ESCROW_CONTRACT_ADDRESS = escrowConfig.escrowContractAddress as `0x${string}`;
export const ESCROW_ABI = escrowAbi;

export interface MarketTotals {
  favorTotal: bigint;
  againstTotal: bigint;
  resolved: boolean;
  winningOutcome: boolean;
}

export interface UserBet {
  favorBet: bigint;
  againstBet: bigint;
}

/**
 * Generate market ID from market data
 */
export function generateMarketId(marketQuestion: string, createdAt: number): `0x${string}` {
  const data = `${marketQuestion}-${createdAt}`;
  return keccak256(toHex(data));
}

/**
 * Get market totals from escrow contract
 */
export async function getMarketTotals(
  publicClient: any,
  marketId: `0x${string}`
): Promise<MarketTotals> {
  const result = await publicClient.readContract({
    address: ESCROW_CONTRACT_ADDRESS,
    abi: ESCROW_ABI,
    functionName: 'getMarketTotals',
    args: [marketId],
  });

  return {
    favorTotal: result[0],
    againstTotal: result[1],
    resolved: result[2],
    winningOutcome: result[3],
  };
}

/**
 * Get user's bet on a market
 */
export async function getUserBet(
  publicClient: any,
  marketId: `0x${string}`,
  userAddress: `0x${string}`
): Promise<UserBet> {
  const [favorBet, againstBet] = await Promise.all([
    publicClient.readContract({
      address: ESCROW_CONTRACT_ADDRESS,
      abi: ESCROW_ABI,
      functionName: 'getUserBet',
      args: [marketId, userAddress, true],
    }),
    publicClient.readContract({
      address: ESCROW_CONTRACT_ADDRESS,
      abi: ESCROW_ABI,
      functionName: 'getUserBet',
      args: [marketId, userAddress, false],
    }),
  ]);

  return {
    favorBet: favorBet as bigint,
    againstBet: againstBet as bigint,
  };
}

/**
 * Check if user has claimed rewards
 */
export async function hasClaimed(
  publicClient: any,
  marketId: `0x${string}`,
  userAddress: `0x${string}`
): Promise<boolean> {
  return await publicClient.readContract({
    address: ESCROW_CONTRACT_ADDRESS,
    abi: ESCROW_ABI,
    functionName: 'hasClaimed',
    args: [marketId, userAddress],
  });
}

/**
 * Place a bet on the escrow contract
 */
export async function placeBet(
  walletClient: any,
  marketId: `0x${string}`,
  outcome: boolean,
  amount: string
) {
  const hash = await walletClient.writeContract({
    address: ESCROW_CONTRACT_ADDRESS,
    abi: ESCROW_ABI,
    functionName: 'placeBet',
    args: [marketId, outcome],
    value: parseEther(amount),
  });

  return hash;
}

/**
 * Resolve a market (resolver only)
 */
export async function resolveMarket(
  walletClient: any,
  marketId: `0x${string}`,
  winningOutcome: boolean
) {
  const hash = await walletClient.writeContract({
    address: ESCROW_CONTRACT_ADDRESS,
    abi: ESCROW_ABI,
    functionName: 'resolveMarket',
    args: [marketId, winningOutcome],
  });

  return hash;
}

/**
 * Claim rewards from a resolved market
 */
export async function claimRewards(
  walletClient: any,
  marketId: `0x${string}`
) {
  const hash = await walletClient.writeContract({
    address: ESCROW_CONTRACT_ADDRESS,
    abi: ESCROW_ABI,
    functionName: 'claimRewards',
    args: [marketId],
  });

  return hash;
}

/**
 * Calculate potential payout for a user
 */
export function calculatePayout(
  userBet: bigint,
  totalWinning: bigint,
  totalPool: bigint
): bigint {
  if (totalWinning === BigInt(0)) return BigInt(0);

  // 2% fee taken from total pool
  const feeAmount = (totalPool * BigInt(2)) / BigInt(100);
  const winnerPool = totalPool - feeAmount;

  // User's share proportional to their bet
  return (winnerPool * userBet) / totalWinning;
}

/**
 * Format STT amount for display
 */
export function formatSTT(amount: bigint): string {
  return formatEther(amount);
}

/**
 * Parse STT amount from user input
 */
export function parseSTT(amount: string): bigint {
  return parseEther(amount);
}
