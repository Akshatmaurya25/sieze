import resolversConfig from '../../resolvers.json';

export interface PayoutCalculation {
  totalPool: bigint;
  appFee: bigint;
  resolverFee: bigint;
  winnerPool: bigint;
  winnerShare: bigint; // For specific bettor
}

export function isResolver(address: string): boolean {
  return resolversConfig.resolvers
    .map(addr => addr.toLowerCase())
    .includes(address.toLowerCase());
}

export function getAppWallet(): string {
  return resolversConfig.appWallet;
}

export function calculatePayout(
  totalPool: bigint,
  bettorAmount: bigint,
  winningTotal: bigint
): PayoutCalculation {
  // Calculate fees
  const appFee = (totalPool * BigInt(resolversConfig.appFeePercent)) / BigInt(100);
  const resolverFee = (totalPool * BigInt(resolversConfig.resolverFeePercent)) / BigInt(100);
  const winnerPool = totalPool - appFee - resolverFee;

  // Calculate bettor's proportional share
  const winnerShare = winningTotal > BigInt(0)
    ? (winnerPool * bettorAmount) / winningTotal
    : BigInt(0);

  return {
    totalPool,
    appFee,
    resolverFee,
    winnerPool,
    winnerShare,
  };
}

export function getResolverWallet(): string {
  // For now, same as app wallet, but could be different per market
  return resolversConfig.appWallet;
}

export function getResolvers(): string[] {
  return resolversConfig.resolvers;
}
