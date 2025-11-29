import { useState } from 'react';
import { useAccount, useWalletClient } from 'wagmi';
import { SchemaEncoder, zeroBytes32 } from '@somnia-chain/streams';
import { getSomniaSDK } from '@/lib/somnia-client';
import { marketSchema } from '@/lib/schemas';
import { generateMarketId } from '@/lib/market-utils';
import { waitForTransactionReceipt } from 'viem/actions';
import { getPublicClient } from '@/lib/somnia-client';
import { useTheme } from '@/contexts/ThemeContext';

interface CreateMarketFormProps {
  onClose: () => void;
  onSuccess: () => void;
}

const QUESTION_TEMPLATES = [
  'Will [Team A] win against [Team B]?',
  'Will [Event] happen by [Date]?',
  'Will [Asset] reach $[Price] by [Date]?',
  'Will [Person] achieve [Goal] before [Date]?',
];

const MAX_QUESTION_LENGTH = 200;

export default function CreateMarketForm({ onClose, onSuccess }: CreateMarketFormProps) {
  const { isDark } = useTheme();
  const { address } = useAccount();
  const { data: walletClient } = useWalletClient();

  const [currentStep, setCurrentStep] = useState(1);
  const [question, setQuestion] = useState('');
  const [category, setCategory] = useState('Crypto');
  const [deadline, setDeadline] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!address || !walletClient) {
      setError('Please connect your wallet first');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const sdk = getSomniaSDK(walletClient);
      const schemaId = await sdk.streams.computeSchemaId(marketSchema);

      // Register schema if not already registered
      const isRegistered = await sdk.streams.isDataSchemaRegistered(schemaId);
      if (!isRegistered) {
        const regTx = await sdk.streams.registerDataSchemas(
          [{ schemaName: 'market', schema: marketSchema, parentSchemaId: zeroBytes32 }],
          true
        );
        if (regTx) {
          await waitForTransactionReceipt(getPublicClient(), { hash: regTx });
        }
      }

      // Create market
      const marketId = generateMarketId(question, address);
      const deadlineTimestamp = Math.floor(new Date(deadline).getTime() / 1000);
      const encoder = new SchemaEncoder(marketSchema);

      const data = encoder.encodeData([
        { name: 'marketId', value: marketId, type: 'bytes32' },
        { name: 'question', value: question, type: 'string' },
        { name: 'category', value: category, type: 'string' },
        { name: 'deadline', value: deadlineTimestamp.toString(), type: 'uint64' },
        { name: 'creator', value: address, type: 'address' },
        { name: 'createdAt', value: Math.floor(Date.now() / 1000).toString(), type: 'uint64' },
        { name: 'resolved', value: false, type: 'bool' },
      ]);

      const tx = await sdk.streams.set([{ id: marketId, schemaId, data }]);

      // Store this wallet address as a market publisher
      if (typeof window !== 'undefined') {
        const publishers = JSON.parse(localStorage.getItem('marketPublishers') || '[]');
        if (!publishers.includes(address)) {
          publishers.push(address);
          localStorage.setItem('marketPublishers', JSON.stringify(publishers));
        }
      }
      if (tx) {
        await waitForTransactionReceipt(getPublicClient(), { hash: tx });
        onSuccess();
        onClose();
      }
    } catch (err: any) {
      console.error('Failed to create market:', err);
      setError(err.message || 'Failed to create market');
    } finally {
      setLoading(false);
    }
  };

  const handleNextStep = () => {
    if (currentStep === 1 && !question.trim()) {
      setError('Please enter a question');
      return;
    }
    if (currentStep === 2 && !category) {
      setError('Please select a category');
      return;
    }
    if (currentStep < 3) {
      setCurrentStep(currentStep + 1);
      setError('');
    }
  };

  const handlePreviousStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
      setError('');
    }
  };

  const getStepTitle = () => {
    switch (currentStep) {
      case 1: return 'Question';
      case 2: return 'Category';
      case 3: return 'Deadline';
      default: return '';
    }
  };

  const formatDeadlineForDisplay = () => {
    if (!deadline) return 'Not set';
    const date = new Date(deadline);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0, 0, 0, 0.8)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      padding: '20px',
    }}>
      <div style={{
        background: '#0A0F1E',
        borderRadius: '16px',
        maxWidth: '1000px',
        width: '100%',
        maxHeight: '90vh',
        overflow: 'hidden',
        border: '1px solid rgba(255, 255, 255, 0.1)',
        display: 'flex',
        flexDirection: 'column',
      }}>
        {/* Header with Progress */}
        <div style={{
          padding: '24px 32px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '16px',
          }}>
            <h2 style={{
              margin: 0,
              fontSize: '24px',
              fontWeight: '700',
              color: 'white',
            }}>
              Create Prediction Market
            </h2>
            <button
              onClick={onClose}
              disabled={loading}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'rgba(255, 255, 255, 0.5)',
                fontSize: '24px',
                cursor: 'pointer',
                padding: '4px 8px',
              }}
            >
              ✕
            </button>
          </div>

          {/* Step Indicator */}
          <div style={{ marginBottom: '12px' }}>
            <div style={{
              fontSize: '13px',
              color: 'rgba(255, 255, 255, 0.6)',
              marginBottom: '8px',
            }}>
              Step {currentStep} of 3: {getStepTitle()}
            </div>
            <div style={{
              width: '100%',
              height: '6px',
              background: 'rgba(255, 255, 255, 0.1)',
              borderRadius: '3px',
              overflow: 'hidden',
            }}>
              <div style={{
                width: `${(currentStep / 3) * 100}%`,
                height: '100%',
                background: 'linear-gradient(to right, #a78bfa, #d946ef)',
                transition: 'width 0.3s ease',
              }} />
            </div>
          </div>
        </div>

        {/* Content Area */}
        <div style={{
          display: 'flex',
          flex: 1,
          overflow: 'hidden',
        }}>
          {/* Left Side - Form */}
          <div style={{
            flex: 1,
            padding: '32px',
            overflowY: 'auto',
          }}>
            <form onSubmit={handleSubmit}>
              {/* Step 1: Question */}
              {currentStep === 1 && (
                <div>
                  <label style={{
                    display: 'block',
                    marginBottom: '12px',
                    fontWeight: '600',
                    fontSize: '14px',
                    color: 'rgba(255, 255, 255, 0.9)',
                  }}>
                    Market Question
                  </label>
                  <div style={{ position: 'relative', marginBottom: '8px' }}>
                    <textarea
                      value={question}
                      onChange={(e) => {
                        if (e.target.value.length <= MAX_QUESTION_LENGTH) {
                          setQuestion(e.target.value);
                        }
                      }}
                      placeholder="E.g., Will Bitcoin reach $100,000 by December 31, 2025?"
                      required
                      rows={4}
                      style={{
                        width: '100%',
                        padding: '12px',
                        border: '1px solid rgba(255, 255, 255, 0.2)',
                        borderRadius: '8px',
                        fontSize: '14px',
                        background: 'rgba(255, 255, 255, 0.05)',
                        color: 'white',
                        resize: 'none',
                        fontFamily: 'inherit',
                      }}
                    />
                    <div style={{
                      position: 'absolute',
                      bottom: '12px',
                      right: '12px',
                      fontSize: '11px',
                      color: question.length > MAX_QUESTION_LENGTH * 0.9
                        ? '#FF47A6'
                        : 'rgba(255, 255, 255, 0.4)',
                    }}>
                      {question.length}/{MAX_QUESTION_LENGTH}
                    </div>
                  </div>

                  {/* Templates */}
                  <div style={{ marginTop: '24px' }}>
                    <div style={{
                      fontSize: '13px',
                      color: 'rgba(255, 255, 255, 0.6)',
                      marginBottom: '12px',
                    }}>
                      Question Templates:
                    </div>
                    <div style={{
                      display: 'grid',
                      gap: '8px',
                    }}>
                      {QUESTION_TEMPLATES.map((template, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setQuestion(template)}
                          style={{
                            padding: '10px 14px',
                            background: 'rgba(255, 255, 255, 0.05)',
                            border: '1px solid rgba(255, 255, 255, 0.1)',
                            borderRadius: '6px',
                            color: 'rgba(255, 255, 255, 0.7)',
                            fontSize: '13px',
                            cursor: 'pointer',
                            textAlign: 'left',
                            transition: 'all 0.2s ease',
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
                            e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.2)';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
                            e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.1)';
                          }}
                        >
                          {template}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Step 2: Category */}
              {currentStep === 2 && (
                <div>
                  <label style={{
                    display: 'block',
                    marginBottom: '12px',
                    fontWeight: '600',
                    fontSize: '14px',
                    color: 'rgba(255, 255, 255, 0.9)',
                  }}>
                    Select Category
                  </label>
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, 1fr)',
                    gap: '12px',
                  }}>
                    {['Crypto', 'Tech', 'Sports', 'Politics', 'Entertainment', 'Other'].map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategory(cat)}
                        style={{
                          padding: '16px',
                          background: category === cat
                            ? 'rgba(167, 139, 250, 0.2)'
                            : 'rgba(255, 255, 255, 0.05)',
                          border: `2px solid ${category === cat
                            ? '#a78bfa'
                            : 'rgba(255, 255, 255, 0.1)'}`,
                          borderRadius: '8px',
                          color: category === cat ? '#a78bfa' : 'rgba(255, 255, 255, 0.7)',
                          fontSize: '14px',
                          fontWeight: '600',
                          cursor: 'pointer',
                          transition: 'all 0.2s ease',
                        }}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Step 3: Deadline */}
              {currentStep === 3 && (
                <div>
                  <label style={{
                    display: 'block',
                    marginBottom: '12px',
                    fontWeight: '600',
                    fontSize: '14px',
                    color: 'rgba(255, 255, 255, 0.9)',
                  }}>
                    Resolution Deadline
                  </label>
                  <input
                    type="datetime-local"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    required
                    style={{
                      width: '100%',
                      padding: '12px',
                      border: '1px solid rgba(255, 255, 255, 0.2)',
                      borderRadius: '8px',
                      fontSize: '14px',
                      background: 'rgba(255, 255, 255, 0.05)',
                      color: 'white',
                      colorScheme: 'dark',
                    }}
                  />
                  <div style={{
                    marginTop: '12px',
                    fontSize: '13px',
                    color: 'rgba(255, 255, 255, 0.5)',
                  }}>
                    This is when the market will close for new bets. You can resolve the market anytime after this date.
                  </div>
                </div>
              )}

              {error && (
                <div style={{
                  marginTop: '16px',
                  padding: '12px',
                  background: 'rgba(239, 68, 68, 0.1)',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                  borderRadius: '6px',
                  color: '#fca5a5',
                  fontSize: '14px',
                }}>
                  {error}
                </div>
              )}

              {/* Navigation Buttons */}
              <div style={{
                marginTop: '32px',
                display: 'flex',
                gap: '12px',
              }}>
                {currentStep > 1 && (
                  <button
                    type="button"
                    onClick={handlePreviousStep}
                    disabled={loading}
                    style={{
                      flex: 1,
                      padding: '14px',
                      background: 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid rgba(255, 255, 255, 0.2)',
                      borderRadius: '8px',
                      color: 'white',
                      fontSize: '15px',
                      fontWeight: '600',
                      cursor: 'pointer',
                    }}
                  >
                    Previous Step
                  </button>
                )}

                {currentStep < 3 ? (
                  <button
                    type="button"
                    onClick={handleNextStep}
                    style={{
                      flex: 1,
                      padding: '14px',
                      background: 'linear-gradient(135deg, #a78bfa 0%, #d946ef 100%)',
                      border: 'none',
                      borderRadius: '8px',
                      color: 'white',
                      fontSize: '15px',
                      fontWeight: '600',
                      cursor: 'pointer',
                    }}
                  >
                    Next Step →
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={loading}
                    style={{
                      flex: 1,
                      padding: '14px',
                      background: loading
                        ? 'rgba(255, 255, 255, 0.2)'
                        : 'linear-gradient(135deg, #a78bfa 0%, #d946ef 100%)',
                      border: 'none',
                      borderRadius: '8px',
                      color: 'white',
                      fontSize: '15px',
                      fontWeight: '600',
                      cursor: loading ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {loading ? 'Creating...' : 'Create Market'}
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Right Side - Preview */}
          <div style={{
            width: '360px',
            background: 'rgba(255, 255, 255, 0.02)',
            borderLeft: '1px solid rgba(255, 255, 255, 0.1)',
            padding: '32px 24px',
            display: 'flex',
            flexDirection: 'column',
          }}>
            <div style={{
              fontSize: '13px',
              color: 'rgba(255, 255, 255, 0.5)',
              marginBottom: '16px',
              fontWeight: '600',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
            }}>
              Market Preview
            </div>

            <div style={{
              background: 'rgba(255, 255, 255, 0.03)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: '12px',
              padding: '20px',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
            }}>
              {/* Category Tag */}
              <div style={{
                display: 'inline-flex',
                alignSelf: 'flex-start',
                padding: '4px 12px',
                borderRadius: '6px',
                background: 'rgba(138, 43, 226, 0.2)',
                border: '1px solid rgba(138, 43, 226, 0.3)',
              }}>
                <span style={{
                  fontSize: '11px',
                  fontWeight: '600',
                  color: '#a78bfa',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                }}>
                  {category}
                </span>
              </div>

              {/* Question */}
              <h3 style={{
                color: 'white',
                fontSize: '16px',
                fontWeight: '600',
                lineHeight: '1.4',
                margin: 0,
                minHeight: '44px',
              }}>
                {question || 'Your market question will appear here...'}
              </h3>

              {/* Resolution Date */}
              <div style={{
                fontSize: '13px',
                color: 'rgba(255, 255, 255, 0.5)',
                paddingBottom: '12px',
                borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
              }}>
                Resolves: {formatDeadlineForDisplay()}
              </div>

              {/* Progress Bar */}
              <div style={{
                width: '100%',
                height: '6px',
                background: 'rgba(255, 255, 255, 0.05)',
                borderRadius: '3px',
                overflow: 'hidden',
                position: 'relative',
                display: 'flex',
              }}>
                <div style={{
                  height: '100%',
                  width: '50%',
                  background: 'linear-gradient(to right, #00F5D4, #00C4B8)',
                }} />
                <div style={{
                  height: '100%',
                  width: '50%',
                  background: 'linear-gradient(to right, #FF47A6, #D946EF)',
                }} />
              </div>

              {/* Buttons */}
              <div style={{
                display: 'flex',
                gap: '12px',
                marginTop: '4px',
              }}>
                <button style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '6px',
                  background: 'rgba(0, 245, 212, 0.15)',
                  border: '1px solid rgba(0, 245, 212, 0.3)',
                  color: '#00F5D4',
                  fontSize: '14px',
                  fontWeight: '600',
                  cursor: 'default',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '2px',
                }}>
                  <span style={{ fontSize: '11px', opacity: 0.8 }}>Yes</span>
                  <span style={{ fontSize: '15px', fontWeight: '700' }}>$0.50</span>
                </button>

                <button style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '6px',
                  background: 'rgba(255, 71, 166, 0.15)',
                  border: '1px solid rgba(255, 71, 166, 0.3)',
                  color: '#FF47A6',
                  fontSize: '14px',
                  fontWeight: '600',
                  cursor: 'default',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '2px',
                }}>
                  <span style={{ fontSize: '11px', opacity: 0.8 }}>No</span>
                  <span style={{ fontSize: '15px', fontWeight: '700' }}>$0.50</span>
                </button>
              </div>
            </div>

            <div style={{
              marginTop: '16px',
              padding: '12px',
              background: 'rgba(167, 139, 250, 0.1)',
              border: '1px solid rgba(167, 139, 250, 0.2)',
              borderRadius: '8px',
              fontSize: '12px',
              color: 'rgba(255, 255, 255, 0.6)',
              lineHeight: '1.5',
            }}>
              💡 This is how your market will appear to users. Make sure the question is clear and unambiguous.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
