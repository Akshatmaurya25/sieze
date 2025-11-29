import { useState, useEffect } from 'react';
import { useAccount, usePublicClient, useWalletClient } from 'wagmi';
import { formatEther } from 'viem';
import {
  generateMarketId,
  claimRewards as escrowClaimRewards,
  hasClaimed,
  getUserBet,
  calculatePayout,
  formatSTT,
} from '@/lib/escrow-client';
import { Resolution } from '@/hooks/useResolution';

interface ClaimRewardsProps {
  marketId: string;
  marketQuestion: string;
  createdAt: number;
  resolution: Resolution;
  favorTotal: bigint;
  againstTotal: bigint;
}

export default function ClaimRewards({
  marketId,
  marketQuestion,
  createdAt,
  resolution,
  favorTotal,
  againstTotal,
}: ClaimRewardsProps) {
  const { address } = useAccount();
  const publicClient = usePublicClient();
  const { data: walletClient } = useWalletClient();

  const [claimable, setClaimable] = useState<bigint>(BigInt(0));
  const [loading, setLoading] = useState(false);
  const [claimed, setClaimed] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    checkClaimStatus();
  }, [address, resolution, favorTotal, againstTotal]);

  const checkClaimStatus = async () => {
    if (!address || !publicClient || !resolution) {
      setChecking(false);
      return;
    }

    try {
      setChecking(true);

      // Generate on-chain market ID
      const onChainMarketId = generateMarketId(marketQuestion, createdAt);

      // Check if already claimed
      const alreadyClaimed = await hasClaimed(publicClient, onChainMarketId, address);
      setClaimed(alreadyClaimed);

      if (alreadyClaimed) {
        setChecking(false);
        return;
      }

      // Get user's bet
      const userBet = await getUserBet(publicClient, onChainMarketId, address);
      const winningOutcome = resolution.winningOutcome;

      // Get the user's bet amount on the winning side
      const userWinningBet = winningOutcome ? userBet.favorBet : userBet.againstBet;

      if (userWinningBet === BigInt(0)) {
        setChecking(false);
        return; // User didn't bet on winning side
      }

      // Calculate claimable amount
      const totalPool = favorTotal + againstTotal;
      const winningTotal = winningOutcome ? favorTotal : againstTotal;
      const payout = calculatePayout(userWinningBet, winningTotal, totalPool);

      setClaimable(payout);
    } catch (err) {
      console.error('Failed to check claim status:', err);
    } finally {
      setChecking(false);
    }
  };

  const handleClaim = async () => {
    if (!address || !walletClient || claimable === BigInt(0)) return;

    setLoading(true);

    try {
      // Generate on-chain market ID
      const onChainMarketId = generateMarketId(marketQuestion, createdAt);

      console.log('Claiming rewards from escrow contract:', {
        marketId: onChainMarketId,
        amount: formatSTT(claimable),
        user: address,
      });

      // Call escrow contract to claim rewards
      const hash = await escrowClaimRewards(walletClient, onChainMarketId);

      console.log('Claim transaction submitted:', hash);

      // Wait for transaction confirmation
      if (publicClient) {
        await publicClient.waitForTransactionReceipt({ hash });
      }

      setClaimed(true);
      console.log(`Successfully claimed ${formatSTT(claimable)} STT!`);
    } catch (err: any) {
      console.error('Failed to claim rewards:', err);
      const errorMessage = err.message || 'Failed to claim rewards';
      alert(`Claim failed: ${errorMessage}`);
    } finally {
      setLoading(false);
    }
  };

  // Loading state
  if (checking) {
    return (
      <div style={{
        padding: '20px',
        borderRadius: '12px',
        background: 'rgba(255, 255, 255, 0.03)',
        border: '1px solid rgba(255, 255, 255, 0.1)',
        textAlign: 'center',
        color: 'rgba(255, 255, 255, 0.6)',
      }}>
        Checking rewards...
      </div>
    );
  }

  // Don't show if user didn't win
  if (!address || claimable === BigInt(0)) {
    return null;
  }

  if (claimed) {
    return (
      <div style={{
        padding: '20px',
        borderRadius: '12px',
        background: 'rgba(0, 245, 212, 0.1)',
        border: '1px solid rgba(0, 245, 212, 0.3)',
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
      }}>
        <span style={{ fontSize: '24px' }}>✓</span>
        <div>
          <p style={{ fontSize: '16px', fontWeight: '600', color: '#00F5D4', margin: 0 }}>
            Rewards Claimed!
          </p>
          <p style={{ fontSize: '14px', color: 'rgba(255, 255, 255, 0.6)', margin: '4px 0 0 0' }}>
            You received {formatSTT(claimable)} STT
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      padding: '24px',
      borderRadius: '12px',
      background: 'rgba(255, 255, 255, 0.03)',
      border: '1px solid rgba(255, 255, 255, 0.1)',
      display: 'flex',
      flexDirection: 'column',
      gap: '16px',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <span style={{ fontSize: '32px' }}>🎉</span>
        <div>
          <h3 style={{ fontSize: '20px', fontWeight: '700', color: 'white', margin: 0 }}>
            Congratulations!
          </h3>
          <p style={{ fontSize: '14px', color: 'rgba(255, 255, 255, 0.6)', margin: '4px 0 0 0' }}>
            You predicted correctly
          </p>
        </div>
      </div>

      <div style={{
        padding: '16px',
        borderRadius: '8px',
        background: 'rgba(0, 245, 212, 0.1)',
        border: '1px solid rgba(0, 245, 212, 0.2)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '14px', color: 'rgba(255, 255, 255, 0.7)' }}>
            Your Claimable Rewards
          </span>
          <span style={{ fontSize: '24px', fontWeight: '700', color: '#00F5D4' }}>
            {formatSTT(claimable)} STT
          </span>
        </div>
        <p style={{
          fontSize: '12px',
          color: 'rgba(255, 255, 255, 0.5)',
          margin: '8px 0 0 0',
        }}>
          After 2% fees (1% app + 1% resolver)
        </p>
      </div>

      <button
        onClick={handleClaim}
        disabled={loading}
        style={{
          width: '100%',
          padding: '16px',
          borderRadius: '8px',
          background: loading
            ? 'rgba(0, 245, 212, 0.5)'
            : 'linear-gradient(to right, #00F5D4, #00C4B8)',
          border: 'none',
          color: '#0A0F1E',
          fontSize: '16px',
          fontWeight: '700',
          cursor: loading ? 'not-allowed' : 'pointer',
          transition: 'opacity 0.2s',
        }}
        onMouseEnter={(e) => {
          if (!loading) e.currentTarget.style.opacity = '0.9';
        }}
        onMouseLeave={(e) => {
          if (!loading) e.currentTarget.style.opacity = '1';
        }}
      >
        {loading ? 'Claiming...' : 'Claim Rewards'}
      </button>

      <p style={{
        fontSize: '12px',
        color: 'rgba(255, 255, 255, 0.5)',
        margin: 0,
        textAlign: 'center',
      }}>
        Funds will be transferred from the escrow smart contract
      </p>
    </div>
  );
}
