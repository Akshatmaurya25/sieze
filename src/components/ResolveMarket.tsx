import { useState } from 'react';
import { useAccount, useWalletClient } from 'wagmi';
import { getSomniaSDK } from '@/lib/somnia-client';
import { getPublicClient } from '@/lib/somnia-client';
import { resolutionSchema } from '@/lib/schemas';
import { SchemaEncoder, zeroBytes32 } from '@somnia-chain/streams';
import { waitForTransactionReceipt } from 'viem/actions';
import { keccak256, toHex } from 'viem';
import { isResolver } from '@/lib/payout-utils';
import { generateMarketId, resolveMarket as escrowResolveMarket } from '@/lib/escrow-client';

interface ResolveMarketProps {
  marketId: string;
  question: string;
  createdAt: number;
  onResolved: () => void;
}

export default function ResolveMarket({ marketId, question, createdAt, onResolved }: ResolveMarketProps) {
  const { address } = useAccount();
  const { data: walletClient } = useWalletClient();

  const [showModal, setShowModal] = useState(false);
  const [outcome, setOutcome] = useState<'FAVOR' | 'AGAINST' | null>(null);
  const [evidence, setEvidence] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Only show to resolvers
  if (!address || !isResolver(address)) {
    return null;
  }

  const handleResolve = async () => {
    if (!walletClient || !outcome || !evidence.trim()) {
      setError('Please select an outcome and provide evidence');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Step 1: Resolve market in escrow contract (distributes fees automatically)
      console.log('Resolving market in escrow contract...');
      const onChainMarketId = generateMarketId(question, createdAt);
      const winningOutcome = outcome === 'FAVOR';

      const escrowTxHash = await escrowResolveMarket(walletClient, onChainMarketId, winningOutcome);
      console.log('Escrow resolution transaction:', escrowTxHash);

      // Wait for escrow transaction to confirm
      await waitForTransactionReceipt(getPublicClient(), { hash: escrowTxHash });
      console.log('Market resolved in escrow! Fees distributed.');

      // Step 2: Record resolution in Somnia Streams for display
      console.log('Recording resolution in Somnia Streams...');
      const sdk = getSomniaSDK(walletClient);
      const schemaId = await sdk.streams.computeSchemaId(resolutionSchema);

      // Register resolution schema if needed
      const isRegistered = await sdk.streams.isDataSchemaRegistered(schemaId);
      if (!isRegistered) {
        const regTx = await sdk.streams.registerDataSchemas(
          [{ schemaName: 'resolution', schema: resolutionSchema, parentSchemaId: zeroBytes32 }],
          true
        );
        if (regTx) {
          await waitForTransactionReceipt(getPublicClient(), { hash: regTx });
        }
      }

      // Generate unique resolution ID
      const resolutionId = keccak256(toHex(`resolution-${marketId}-${Date.now()}`));
      const encoder = new SchemaEncoder(resolutionSchema);

      const data = encoder.encodeData([
        { name: 'marketId', value: marketId, type: 'bytes32' },
        { name: 'winningOutcome', value: winningOutcome, type: 'bool' },
        { name: 'resolvedAt', value: Math.floor(Date.now() / 1000).toString(), type: 'uint64' },
        { name: 'resolver', value: address, type: 'address' },
        { name: 'evidence', value: evidence.trim(), type: 'string' },
      ]);

      const streamTx = await sdk.streams.set([{ id: resolutionId, schemaId, data }]);

      // Store resolver address as publisher
      if (typeof window !== 'undefined') {
        const publishers = JSON.parse(localStorage.getItem('resolverPublishers') || '[]');
        if (!publishers.includes(address)) {
          publishers.push(address);
          localStorage.setItem('resolverPublishers', JSON.stringify(publishers));
        }
      }

      if (streamTx) {
        await waitForTransactionReceipt(getPublicClient(), { hash: streamTx });
      }

      console.log('✅ Market resolved successfully!');
      setShowModal(false);
      onResolved();
    } catch (err: any) {
      console.error('Failed to resolve market:', err);
      setError(err.message || 'Failed to resolve market');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setShowModal(true)}
        style={{
          padding: '12px 24px',
          borderRadius: '8px',
          background: 'linear-gradient(to right, #00F5D4, #FF47A6)',
          color: 'white',
          border: 'none',
          fontSize: '14px',
          fontWeight: '600',
          cursor: 'pointer',
          transition: 'opacity 0.2s',
        }}
        onMouseEnter={(e) => e.currentTarget.style.opacity = '0.9'}
        onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
      >
        Resolve Market
      </button>

      {/* Resolution Modal */}
      {showModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          zIndex: 100,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'rgba(0, 0, 0, 0.7)',
          backdropFilter: 'blur(8px)',
        }}>
          <div style={{
            width: '90%',
            maxWidth: '500px',
            padding: '32px',
            margin: '16px',
            borderRadius: '12px',
            background: '#0A0F1E',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            display: 'flex',
            flexDirection: 'column',
            gap: '24px',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontSize: '20px', fontWeight: '700', color: 'white', margin: 0 }}>
                Resolve Market
              </h2>
              <button
                onClick={() => setShowModal(false)}
                disabled={loading}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'rgba(255, 255, 255, 0.5)',
                  fontSize: '24px',
                  cursor: 'pointer',
                  transition: 'color 0.2s',
                }}
                onMouseEnter={(e) => e.currentTarget.style.color = 'white'}
                onMouseLeave={(e) => e.currentTarget.style.color = 'rgba(255, 255, 255, 0.5)'}
              >
                ×
              </button>
            </div>

            <div style={{
              padding: '16px',
              borderRadius: '8px',
              background: 'rgba(255, 255, 255, 0.05)',
            }}>
              <p style={{
                fontSize: '14px',
                color: 'rgba(255, 255, 255, 0.7)',
                margin: 0,
                lineHeight: '1.5',
              }}>
                {question}
              </p>
            </div>

            {/* Outcome Selection */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <label style={{ fontSize: '14px', fontWeight: '600', color: 'white' }}>
                Select Winning Outcome *
              </label>
              <div style={{ display: 'flex', gap: '12px' }}>
                <button
                  onClick={() => setOutcome('FAVOR')}
                  disabled={loading}
                  style={{
                    flex: 1,
                    padding: '16px',
                    borderRadius: '8px',
                    background: outcome === 'FAVOR' ? '#00F5D4' : 'rgba(0, 245, 212, 0.1)',
                    border: `2px solid ${outcome === 'FAVOR' ? '#00F5D4' : 'rgba(0, 245, 212, 0.3)'}`,
                    color: outcome === 'FAVOR' ? '#0A0F1E' : '#00F5D4',
                    fontSize: '16px',
                    fontWeight: '700',
                    cursor: loading ? 'not-allowed' : 'pointer',
                    transition: 'all 0.2s',
                  }}
                >
                  FAVOR
                </button>
                <button
                  onClick={() => setOutcome('AGAINST')}
                  disabled={loading}
                  style={{
                    flex: 1,
                    padding: '16px',
                    borderRadius: '8px',
                    background: outcome === 'AGAINST' ? '#FF47A6' : 'rgba(255, 71, 166, 0.1)',
                    border: `2px solid ${outcome === 'AGAINST' ? '#FF47A6' : 'rgba(255, 71, 166, 0.3)'}`,
                    color: outcome === 'AGAINST' ? 'white' : '#FF47A6',
                    fontSize: '16px',
                    fontWeight: '700',
                    cursor: loading ? 'not-allowed' : 'pointer',
                    transition: 'all 0.2s',
                  }}
                >
                  AGAINST
                </button>
              </div>
            </div>

            {/* Evidence Input */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ fontSize: '14px', fontWeight: '600', color: 'white' }}>
                Evidence / Source *
              </label>
              <textarea
                value={evidence}
                onChange={(e) => setEvidence(e.target.value)}
                placeholder="Provide a link or description explaining how the outcome was determined..."
                disabled={loading}
                rows={4}
                style={{
                  width: '100%',
                  padding: '12px',
                  borderRadius: '8px',
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  color: 'white',
                  fontSize: '14px',
                  outline: 'none',
                  resize: 'vertical',
                  fontFamily: 'inherit',
                }}
              />
              <p style={{ fontSize: '12px', color: 'rgba(255, 255, 255, 0.5)', margin: 0 }}>
                Example: &quot;Bitcoin reached $100k on CoinGecko: https://coingecko.com/...&quot;
              </p>
            </div>

            {error && (
              <div style={{
                padding: '12px',
                borderRadius: '8px',
                background: 'rgba(255, 65, 108, 0.1)',
                border: '1px solid rgba(255, 65, 108, 0.3)',
                color: '#ff416c',
                fontSize: '14px',
              }}>
                {error}
              </div>
            )}

            {/* Action Buttons */}
            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                onClick={() => setShowModal(false)}
                disabled={loading}
                style={{
                  flex: 1,
                  padding: '12px',
                  borderRadius: '8px',
                  background: 'rgba(255, 255, 255, 0.1)',
                  border: 'none',
                  color: 'white',
                  fontSize: '14px',
                  fontWeight: '600',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  opacity: loading ? 0.5 : 1,
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleResolve}
                disabled={loading || !outcome || !evidence.trim()}
                style={{
                  flex: 1,
                  padding: '12px',
                  borderRadius: '8px',
                  background: loading || !outcome || !evidence.trim()
                    ? 'rgba(255, 255, 255, 0.1)'
                    : 'linear-gradient(to right, #00F5D4, #FF47A6)',
                  border: 'none',
                  color: 'white',
                  fontSize: '14px',
                  fontWeight: '600',
                  cursor: loading || !outcome || !evidence.trim() ? 'not-allowed' : 'pointer',
                  opacity: loading || !outcome || !evidence.trim() ? 0.5 : 1,
                }}
              >
                {loading ? 'Resolving...' : 'Confirm Resolution'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
