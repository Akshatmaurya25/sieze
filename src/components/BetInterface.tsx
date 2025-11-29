import { useState } from 'react';
import { useAccount, useWalletClient } from 'wagmi';
import { SchemaEncoder, zeroBytes32 } from '@somnia-chain/streams';
import { getSomniaSDK, getPublicClient } from '@/lib/somnia-client';
import { betSchema } from '@/lib/schemas';
import { generateBetId } from '@/lib/market-utils';
import { waitForTransactionReceipt } from 'viem/actions';
import { parseEther } from 'viem';
import { useTheme } from '@/contexts/ThemeContext';

interface BetInterfaceProps {
  marketId: string;
  favorOdds?: number;
  againstOdds?: number;
  onBetPlaced: () => void;
}

type BetOutcome = 'FAVOR' | 'AGAINST' | null;
type TransactionStatus = 'idle' | 'confirming' | 'loading' | 'success' | 'error';

export default function BetInterface({
  marketId,
  favorOdds = 50,
  againstOdds = 50,
  onBetPlaced
}: BetInterfaceProps) {
  const { isDark } = useTheme();
  const { address } = useAccount();
  const { data: walletClient } = useWalletClient();

  const [amount, setAmount] = useState('10.00');
  const [selectedOutcome, setSelectedOutcome] = useState<BetOutcome>(null);
  const [status, setStatus] = useState<TransactionStatus>('idle');
  const [error, setError] = useState('');
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // Calculate odds multiplier (simplified - actual implementation may differ)
  const calculateOdds = (outcome: BetOutcome) => {
    if (outcome === 'FAVOR') {
      return favorOdds > 0 ? (100 / favorOdds).toFixed(2) : '1.00';
    } else {
      return againstOdds > 0 ? (100 / againstOdds).toFixed(2) : '1.00';
    }
  };

  const calculatePayout = () => {
    if (!selectedOutcome) return '0.00';
    const odds = parseFloat(calculateOdds(selectedOutcome));
    const stake = parseFloat(amount) || 0;
    return (stake * odds).toFixed(2);
  };

  const handleBetClick = (outcome: BetOutcome) => {
    if (!address) {
      setError('Please connect your wallet');
      return;
    }
    setSelectedOutcome(outcome);
    setShowConfirmModal(true);
    setError('');
  };

  const placeBet = async () => {
    if (!address || !walletClient || !selectedOutcome) return;

    setShowConfirmModal(false);
    setStatus('loading');
    setError('');

    try {
      const sdk = getSomniaSDK(walletClient);
      const schemaId = await sdk.streams.computeSchemaId(betSchema);

      // Register bet schema if needed
      const isRegistered = await sdk.streams.isDataSchemaRegistered(schemaId);
      if (!isRegistered) {
        const regTx = await sdk.streams.registerDataSchemas(
          [{ schemaName: 'bet', schema: betSchema, parentSchemaId: zeroBytes32 }],
          true
        );
        if (regTx) {
          await waitForTransactionReceipt(getPublicClient(), { hash: regTx });
        }
      }

      const betId = generateBetId(marketId, address);
      const amountWei = parseEther(amount);
      const encoder = new SchemaEncoder(betSchema);

      const data = encoder.encodeData([
        { name: 'marketId', value: marketId, type: 'bytes32' },
        { name: 'bettor', value: address, type: 'address' },
        { name: 'outcome', value: selectedOutcome === 'FAVOR', type: 'bool' },
        { name: 'amount', value: amountWei.toString(), type: 'uint256' },
        { name: 'timestamp', value: Math.floor(Date.now() / 1000).toString(), type: 'uint64' },
      ]);

      const tx = await sdk.streams.set([{ id: betId, schemaId, data }]);

      // Store this wallet address as a bet publisher
      if (typeof window !== 'undefined') {
        const publishers = JSON.parse(localStorage.getItem('betPublishers') || '[]');
        if (!publishers.includes(address)) {
          publishers.push(address);
          localStorage.setItem('betPublishers', JSON.stringify(publishers));
        }
      }

      if (tx) {
        await waitForTransactionReceipt(getPublicClient(), { hash: tx });
        setStatus('success');
        setTimeout(() => {
          onBetPlaced();
          setAmount('10.00');
          setSelectedOutcome(null);
          setStatus('idle');
        }, 2000);
      }
    } catch (err: any) {
      console.error('Failed to place bet:', err);
      setError(err.message || 'Failed to place bet');
      setStatus('error');
      setTimeout(() => setStatus('idle'), 3000);
    }
  };

  return (
    <>
      <div style={{
        background: isDark ? 'rgba(30, 30, 30, 0.8)' : 'rgba(255, 255, 255, 0.8)',
        backdropFilter: 'blur(8px)',
        border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'}`,
        padding: '32px',
        borderRadius: '12px',
        boxShadow: isDark
          ? '0 8px 32px rgba(0, 0, 0, 0.5)'
          : '0 8px 32px rgba(0, 0, 0, 0.1)',
      }}>
        {/* Current Odds Display */}
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <h3 style={{
            color: isDark ? '#a0a0a0' : '#666',
            fontSize: '16px',
            fontWeight: '700',
            letterSpacing: '-0.015em',
            marginBottom: '8px',
          }}>
            Current Odds
          </h3>
          <p style={{
            color: 'var(--text-primary)',
            fontSize: '56px',
            fontWeight: '700',
            letterSpacing: '-0.02em',
            margin: 0,
          }}>
            {selectedOutcome ? calculateOdds(selectedOutcome) : '1.00'}x
          </p>
        </div>

        {/* FAVOR/AGAINST Buttons */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
          marginBottom: '24px',
        }}>
          <div style={{ display: 'flex', gap: '16px' }}>
            <button
              onClick={() => handleBetClick('FAVOR')}
              disabled={status === 'loading' || !address}
              style={{
                flex: 1,
                height: '56px',
                padding: '0 20px',
                background: 'linear-gradient(to right, #00A7FF, #32CD32)',
                color: 'white',
                border: 'none',
                borderRadius: '12px',
                fontSize: '16px',
                fontWeight: '700',
                letterSpacing: '0.015em',
                cursor: status === 'loading' || !address ? 'not-allowed' : 'pointer',
                transition: 'transform 0.2s ease',
                opacity: status === 'loading' || !address ? 0.5 : 1,
              }}
              onMouseEnter={(e) => {
                if (status !== 'loading' && address) {
                  e.currentTarget.style.transform = 'scale(1.05)';
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'scale(1)';
              }}
            >
              FAVOR
            </button>

            <button
              onClick={() => handleBetClick('AGAINST')}
              disabled={status === 'loading' || !address}
              style={{
                flex: 1,
                height: '56px',
                padding: '0 20px',
                background: 'linear-gradient(to right, #FF416C, #FF8C00)',
                color: 'white',
                border: 'none',
                borderRadius: '12px',
                fontSize: '16px',
                fontWeight: '700',
                letterSpacing: '0.015em',
                cursor: status === 'loading' || !address ? 'not-allowed' : 'pointer',
                transition: 'transform 0.2s ease',
                opacity: status === 'loading' || !address ? 0.5 : 1,
              }}
              onMouseEnter={(e) => {
                if (status !== 'loading' && address) {
                  e.currentTarget.style.transform = 'scale(1.05)';
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'scale(1)';
              }}
            >
              AGAINST
            </button>
          </div>
        </div>

        {/* Your Stake Input */}
        <div style={{ marginBottom: '16px' }}>
          <label style={{
            display: 'block',
            color: isDark ? '#a0a0a0' : '#666',
            fontSize: '16px',
            fontWeight: '500',
            marginBottom: '8px',
            textAlign: 'left',
          }}>
            Your Stake
          </label>
          <div style={{ position: 'relative' }}>
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              disabled={status === 'loading'}
              placeholder="Enter amount"
              style={{
                width: '100%',
                height: '56px',
                padding: '16px',
                paddingRight: '56px',
                border: `1px solid ${isDark ? '#3b4b54' : '#ddd'}`,
                borderRadius: '12px',
                fontSize: '16px',
                fontWeight: '400',
                background: isDark ? '#1c2327' : 'white',
                color: isDark ? '#f1f5f9' : '#000',
                outline: 'none',
              }}
            />
            <span style={{
              position: 'absolute',
              right: '16px',
              top: '50%',
              transform: 'translateY(-50%)',
              fontSize: '14px',
              fontWeight: '700',
              color: isDark ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.5)',
            }}>
              STT
            </span>
          </div>
        </div>

        {/* Potential Payout */}
        <div style={{
          textAlign: 'left',
          padding: '8px 0',
          marginBottom: '16px',
        }}>
          <p style={{
            color: isDark ? '#a0a0a0' : '#666',
            fontSize: '14px',
            margin: 0,
          }}>
            Potential Payout:{' '}
            <span style={{
              fontWeight: '700',
              color: 'var(--text-primary)',
            }}>
              {calculatePayout()} STT
            </span>
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <div style={{
            color: '#ff416c',
            fontSize: '14px',
            marginBottom: '16px',
            textAlign: 'center',
          }}>
            {error}
          </div>
        )}

        {/* Connect Wallet Message */}
        {!address && (
          <div style={{
            color: 'var(--text-secondary)',
            fontSize: '14px',
            textAlign: 'center',
            marginTop: '16px',
          }}>
            Connect your wallet to place bets
          </div>
        )}
      </div>

      {/* Confirmation Modal */}
      {showConfirmModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'rgba(0, 0, 0, 0.6)',
          backdropFilter: 'blur(8px)',
          zIndex: 1000,
        }}>
          <div style={{
            width: '90%',
            maxWidth: '448px',
            background: isDark ? '#1E1E1E' : '#ffffff',
            border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'}`,
            borderRadius: '12px',
            padding: '32px',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)',
          }}>
            <h2 style={{
              color: 'var(--text-primary)',
              fontSize: '24px',
              fontWeight: '700',
              letterSpacing: '-0.015em',
              textAlign: 'center',
              marginBottom: '24px',
            }}>
              Confirm Your Bet
            </h2>

            <div style={{
              background: isDark ? '#1c2327' : '#f9fafb',
              padding: '16px',
              borderRadius: '8px',
              border: `1px solid ${isDark ? '#3b4b54' : '#e5e7eb'}`,
              marginBottom: '16px',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <p style={{ color: isDark ? '#a0a0a0' : '#666', margin: 0 }}>Outcome:</p>
                <p style={{ color: 'var(--text-primary)', fontWeight: '700', margin: 0 }}>{selectedOutcome}</p>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <p style={{ color: isDark ? '#a0a0a0' : '#666', margin: 0 }}>Stake:</p>
                <p style={{ color: 'var(--text-primary)', fontWeight: '700', margin: 0 }}>{amount} STT</p>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <p style={{ color: isDark ? '#a0a0a0' : '#666', margin: 0 }}>Odds:</p>
                <p style={{ color: 'var(--text-primary)', fontWeight: '700', margin: 0 }}>{calculateOdds(selectedOutcome)}x</p>
              </div>
              <div style={{
                borderTop: `1px solid ${isDark ? '#3b4b54' : '#e5e7eb'}`,
                margin: '8px 0',
              }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <p style={{ color: isDark ? '#a0a0a0' : '#666', margin: 0 }}>Potential Payout:</p>
                <p style={{
                  color: 'var(--text-primary)',
                  fontWeight: '700',
                  fontSize: '18px',
                  margin: 0,
                }}>
                  {calculatePayout()} STT
                </p>
              </div>
            </div>

            <p style={{
              fontSize: '12px',
              color: isDark ? '#a0a0a0' : '#666',
              textAlign: 'center',
              marginBottom: '24px',
            }}>
              Transactions on the blockchain are final. Gas fees will apply.
            </p>

            <div style={{ display: 'flex', gap: '16px' }}>
              <button
                onClick={() => {
                  setShowConfirmModal(false);
                  setSelectedOutcome(null);
                }}
                style={{
                  flex: 1,
                  height: '48px',
                  background: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)',
                  color: 'var(--text-primary)',
                  border: 'none',
                  borderRadius: '12px',
                  fontSize: '16px',
                  fontWeight: '700',
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                onClick={placeBet}
                style={{
                  flex: 1,
                  height: '48px',
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '12px',
                  fontSize: '16px',
                  fontWeight: '700',
                  cursor: 'pointer',
                }}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Loading State */}
      {status === 'loading' && (
        <div style={{
          position: 'fixed',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'rgba(0, 0, 0, 0.6)',
          backdropFilter: 'blur(8px)',
          zIndex: 1000,
        }}>
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '16px',
            padding: '32px',
            background: isDark ? 'rgba(30, 30, 30, 0.9)' : 'rgba(255, 255, 255, 0.9)',
            borderRadius: '12px',
            border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'}`,
          }}>
            <div style={{
              width: '48px',
              height: '48px',
              border: '4px solid rgba(103, 126, 234, 0.3)',
              borderTop: '4px solid #667eea',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite',
            }} />
            <p style={{
              fontWeight: '700',
              fontSize: '18px',
              color: 'var(--text-primary)',
              margin: 0,
            }}>
              Processing Transaction...
            </p>
          </div>
        </div>
      )}

      {/* Success State */}
      {status === 'success' && (
        <div style={{
          position: 'fixed',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'rgba(0, 0, 0, 0.6)',
          backdropFilter: 'blur(8px)',
          zIndex: 1000,
        }}>
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '16px',
            padding: '32px',
            background: isDark ? 'rgba(30, 30, 30, 0.9)' : 'rgba(255, 255, 255, 0.9)',
            borderRadius: '12px',
            border: '2px solid rgba(34, 197, 94, 0.5)',
          }}>
            <div style={{
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              background: 'rgba(34, 197, 94, 0.2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <span style={{ fontSize: '32px', color: '#22c55e' }}>✓</span>
            </div>
            <p style={{
              fontWeight: '700',
              fontSize: '18px',
              color: '#22c55e',
              margin: 0,
            }}>
              Bet Placed Successfully!
            </p>
          </div>
        </div>
      )}

      {/* Error State */}
      {status === 'error' && (
        <div style={{
          position: 'fixed',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'rgba(0, 0, 0, 0.6)',
          backdropFilter: 'blur(8px)',
          zIndex: 1000,
        }}>
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '16px',
            padding: '32px',
            background: isDark ? 'rgba(30, 30, 30, 0.9)' : 'rgba(255, 255, 255, 0.9)',
            borderRadius: '12px',
            border: '2px solid rgba(255, 65, 108, 0.5)',
          }}>
            <div style={{
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              background: 'rgba(255, 65, 108, 0.2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <span style={{ fontSize: '32px', color: '#ff416c' }}>✕</span>
            </div>
            <p style={{
              fontWeight: '700',
              fontSize: '18px',
              color: '#ff416c',
              margin: 0,
            }}>
              Transaction Failed
            </p>
            <p style={{
              fontSize: '14px',
              color: isDark ? '#a0a0a0' : '#666',
              margin: 0,
            }}>
              {error || 'Please try again.'}
            </p>
          </div>
        </div>
      )}
    </>
  );
}
