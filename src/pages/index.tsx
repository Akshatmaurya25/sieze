import { ConnectButton } from '@rainbow-me/rainbowkit';
import type { NextPage } from 'next';
import Head from 'next/head';
import Link from 'next/link';
import { useState } from 'react';
import styles from '../styles/Home.module.css';
import CreateMarketForm from '@/components/CreateMarketForm';
import MarketList from '@/components/MarketList';

const Home: NextPage = () => {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const categories = ['All', 'Crypto', 'Sports', 'Tech', 'Politics', 'Entertainment', 'Other'];

  return (
    <div className={styles.container}>
      <Head>
        <title>Seize - Real-Time Prediction Markets</title>
        <meta
          content="Decentralized prediction markets with live odds on Somnia"
          name="description"
        />
        <link href="/favicon.ico" rel="icon" />
      </Head>

      <main className={styles.main}>
        {/* Top Nav Bar */}
        <header style={{
          position: 'sticky',
          top: '20px',
          zIndex: 50,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          background: 'rgba(30, 41, 59, 0.5)',
          backdropFilter: 'blur(12px)',
          borderRadius: '12px',
          padding: '12px 24px',
          maxWidth: '1200px',
          margin: '0 auto 40px',
          width: '100%',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '32px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: 'white' }}>
              <svg width="24" height="24" viewBox="0 0 48 48" fill="currentColor" style={{ color: '#8B5CF6' }}>
                <path d="M4 42.4379C4 42.4379 14.0962 36.0744 24 41.1692C35.0664 46.8624 44 42.2078 44 42.2078L44 7.01134C44 7.01134 35.068 11.6577 24.0031 5.96913C14.0971 0.876274 4 7.27094 4 7.27094L4 42.4379Z"></path>
              </svg>
              <h2 style={{ fontSize: '18px', fontWeight: '700', margin: 0 }}>Seize</h2>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <ConnectButton />
          </div>
        </header>

        {/* Hero Section */}
        <div style={{
          position: 'relative',
          minHeight: '480px',
          display: 'flex',
          flexDirection: 'column',
          gap: '24px',
          overflow: 'hidden',
          backgroundImage: 'url(https://images.unsplash.com/photo-1639762681485-074b7f938ba0?w=1600&q=80)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          borderRadius: '24px',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '40px',
          textAlign: 'center',
          marginBottom: '80px',
        }}>
          <div style={{
            position: 'absolute',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.85)',
            backdropFilter: 'blur(2px)',
            zIndex: 0,
          }} />

          <div style={{ position: 'relative', zIndex: 10, display: 'flex', flexDirection: 'column', gap: '16px', alignItems: 'center', maxWidth: '800px' }}>
            <h1 style={{
              color: 'white',
              fontSize: '56px',
              fontWeight: '900',
              lineHeight: '1.1',
              margin: 0,
            }}>
              Shape the Future. Seize the Opportunity.
            </h1>
            <h2 style={{
              color: '#cbd5e1',
              fontSize: '18px',
              fontWeight: '400',
              lineHeight: '1.6',
              maxWidth: '600px',
              margin: 0,
            }}>
              Engage in a decentralized, real-time prediction market built on the Somnia Testnet. Your insight is your advantage.
            </h2>
          </div>

          <button
            onClick={() => setShowCreateModal(true)}
            style={{
              position: 'relative',
              zIndex: 10,
              background: 'linear-gradient(to right, #33D7D1, #8B5CF6)',
              color: 'white',
              padding: '16px 32px',
              border: 'none',
              borderRadius: '8px',
              fontSize: '16px',
              fontWeight: '700',
              cursor: 'pointer',
              transition: 'all 0.3s ease',
              boxShadow: '0 0 15px rgba(139, 92, 246, 0.5)',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 0 25px rgba(139, 92, 246, 0.7)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 0 15px rgba(139, 92, 246, 0.5)';
            }}
          >
            Create Market
          </button>
        </div>

        {/* Feature Cards */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: '24px',
          marginBottom: '80px',
        }}>
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
            padding: '24px',
            background: '#10213b',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: '12px',
            transition: 'background 0.2s',
          }}
          onMouseEnter={(e) => e.currentTarget.style.background = '#152c4f'}
          onMouseLeave={(e) => e.currentTarget.style.background = '#10213b'}
          >
            <div style={{ fontSize: '32px', color: '#8B5CF6' }}>🔒</div>
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: 'white', margin: 0 }}>
              Decentralization & Security
            </h3>
            <p style={{ fontSize: '14px', color: '#9ca3af', lineHeight: '1.6', margin: 0 }}>
              Built on the secure and scalable Somnia Testnet, ensuring transparent and tamper-proof outcomes.
            </p>
          </div>

          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
            padding: '24px',
            background: '#10213b',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: '12px',
            transition: 'background 0.2s',
          }}
          onMouseEnter={(e) => e.currentTarget.style.background = '#152c4f'}
          onMouseLeave={(e) => e.currentTarget.style.background = '#10213b'}
          >
            <div style={{ fontSize: '32px', color: '#8B5CF6' }}>⚡</div>
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: 'white', margin: 0 }}>
              Real-time Data & Payouts
            </h3>
            <p style={{ fontSize: '14px', color: '#9ca3af', lineHeight: '1.6', margin: 0 }}>
              Get instant access to market data and receive payouts immediately as events conclude.
            </p>
          </div>

          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
            padding: '24px',
            background: '#10213b',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: '12px',
            transition: 'background 0.2s',
          }}
          onMouseEnter={(e) => e.currentTarget.style.background = '#152c4f'}
          onMouseLeave={(e) => e.currentTarget.style.background = '#10213b'}
          >
            <div style={{ fontSize: '32px', color: '#8B5CF6' }}>👥</div>
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: 'white', margin: 0 }}>
              Community-Driven Markets
            </h3>
            <p style={{ fontSize: '14px', color: '#9ca3af', lineHeight: '1.6', margin: 0 }}>
              Propose and participate in markets created by a global community of forward-thinkers.
            </p>
          </div>
        </div>

        {/* Category Filters + Active Markets Header */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '16px',
          marginBottom: '24px',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <h2 style={{ fontSize: '22px', fontWeight: '700', color: 'white', margin: 0 }}>
              Live Markets
            </h2>
            <Link
              href="/markets"
              style={{
                fontSize: '14px',
                color: '#8B5CF6',
                textDecoration: 'none',
                fontWeight: '500',
                padding: '6px 12px',
                borderRadius: '6px',
                background: 'rgba(139, 92, 246, 0.1)',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(139, 92, 246, 0.2)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(139, 92, 246, 0.1)';
              }}
            >
              View All →
            </Link>
          </div>
          <div style={{
            display: 'flex',
            gap: '8px',
            flexWrap: 'wrap',
            padding: '4px',
          }}>
            {categories.map((category) => (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                style={{
                  height: '36px',
                  padding: '0 16px',
                  borderRadius: '8px',
                  background: selectedCategory === category ? 'rgba(139, 92, 246, 0.2)' : '#1c2a44',
                  color: selectedCategory === category ? '#8B5CF6' : '#9ca3af',
                  border: 'none',
                  fontSize: '14px',
                  fontWeight: '500',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                }}
                onMouseEnter={(e) => {
                  if (selectedCategory !== category) {
                    e.currentTarget.style.background = 'rgba(139, 92, 246, 0.1)';
                    e.currentTarget.style.color = '#8B5CF6';
                  }
                }}
                onMouseLeave={(e) => {
                  if (selectedCategory !== category) {
                    e.currentTarget.style.background = '#1c2a44';
                    e.currentTarget.style.color = '#9ca3af';
                  }
                }}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        {/* Market Cards Grid */}
        <div style={{ marginBottom: '80px' }}>
          <MarketList key={`${refreshKey}-${selectedCategory}`} selectedCategory={selectedCategory} limit={6} />
        </div>

        {/* How It Works Section */}
        <div style={{
          marginTop: '80px',
          marginBottom: '80px',
          textAlign: 'center',
        }}>
          <h2 style={{
            fontSize: '36px',
            fontWeight: '700',
            color: 'white',
            marginBottom: '12px',
          }}>
            How It Works
          </h2>
          <p style={{
            fontSize: '16px',
            color: 'rgba(255, 255, 255, 0.6)',
            marginBottom: '48px',
          }}>
            A simple, four-step process to start predicting the future.
          </p>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
            gap: '40px',
            maxWidth: '1100px',
            margin: '0 auto',
          }}>
            {/* Step 1 */}
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '20px',
            }}>
              <div style={{
                width: '80px',
                height: '80px',
                borderRadius: '16px',
                background: 'rgba(138, 43, 226, 0.15)',
                border: '1px solid rgba(138, 43, 226, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
              }}>
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#a78bfa" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"></circle>
                  <path d="M12 16v-4"></path>
                  <path d="M12 8h.01"></path>
                </svg>
                <div style={{
                  position: 'absolute',
                  top: '-8px',
                  right: '-8px',
                  width: '28px',
                  height: '28px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #a78bfa, #8b5cf6)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'white',
                  fontSize: '14px',
                  fontWeight: '700',
                }}>
                  1
                </div>
              </div>
              <div>
                <h4 style={{
                  fontSize: '18px',
                  fontWeight: '600',
                  color: 'white',
                  marginBottom: '8px',
                }}>
                  Create a Market
                </h4>
                <p style={{
                  fontSize: '14px',
                  color: 'rgba(255, 255, 255, 0.6)',
                  lineHeight: '1.6',
                  margin: 0,
                }}>
                  Pose any FAVOR/AGAINST question about future events. Set a deadline and category.
                </p>
              </div>
            </div>

            {/* Step 2 */}
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '20px',
            }}>
              <div style={{
                width: '80px',
                height: '80px',
                borderRadius: '16px',
                background: 'rgba(0, 245, 212, 0.15)',
                border: '1px solid rgba(0, 245, 212, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
              }}>
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#00F5D4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M7 10l5 5 5-5"></path>
                  <path d="M7 14l5 5 5-5"></path>
                </svg>
                <div style={{
                  position: 'absolute',
                  top: '-8px',
                  right: '-8px',
                  width: '28px',
                  height: '28px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #00F5D4, #00C4B8)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#0A0F1E',
                  fontSize: '14px',
                  fontWeight: '700',
                }}>
                  2
                </div>
              </div>
              <div>
                <h4 style={{
                  fontSize: '18px',
                  fontWeight: '600',
                  color: 'white',
                  marginBottom: '8px',
                }}>
                  Place Bets
                </h4>
                <p style={{
                  fontSize: '14px',
                  color: 'rgba(255, 255, 255, 0.6)',
                  lineHeight: '1.6',
                  margin: 0,
                }}>
                  Connect your wallet and bet STT tokens on FAVOR or AGAINST. Watch odds shift live.
                </p>
              </div>
            </div>

            {/* Step 3 */}
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '20px',
            }}>
              <div style={{
                width: '80px',
                height: '80px',
                borderRadius: '16px',
                background: 'rgba(255, 71, 166, 0.15)',
                border: '1px solid rgba(255, 71, 166, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
              }}>
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#FF47A6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
                </svg>
                <div style={{
                  position: 'absolute',
                  top: '-8px',
                  right: '-8px',
                  width: '28px',
                  height: '28px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #FF47A6, #D946EF)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'white',
                  fontSize: '14px',
                  fontWeight: '700',
                }}>
                  3
                </div>
              </div>
              <div>
                <h4 style={{
                  fontSize: '18px',
                  fontWeight: '600',
                  color: 'white',
                  marginBottom: '8px',
                }}>
                  Track in Real-Time
                </h4>
                <p style={{
                  fontSize: '14px',
                  color: 'rgba(255, 255, 255, 0.6)',
                  lineHeight: '1.6',
                  margin: 0,
                }}>
                  See live odds charts, bet volume, and distribution. All updates happen instantly via Somnia Data Streams.
                </p>
              </div>
            </div>

            {/* Step 4 */}
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '20px',
            }}>
              <div style={{
                width: '80px',
                height: '80px',
                borderRadius: '16px',
                background: 'rgba(251, 191, 36, 0.15)',
                border: '1px solid rgba(251, 191, 36, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
              }}>
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#fbbf24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"></path>
                  <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"></path>
                  <path d="M4 22h16"></path>
                  <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"></path>
                  <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"></path>
                  <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"></path>
                </svg>
                <div style={{
                  position: 'absolute',
                  top: '-8px',
                  right: '-8px',
                  width: '28px',
                  height: '28px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #fbbf24, #f59e0b)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#0A0F1E',
                  fontSize: '14px',
                  fontWeight: '700',
                }}>
                  4
                </div>
              </div>
              <div>
                <h4 style={{
                  fontSize: '18px',
                  fontWeight: '600',
                  color: 'white',
                  marginBottom: '8px',
                }}>
                  Resolution & Payouts
                </h4>
                <p style={{
                  fontSize: '14px',
                  color: 'rgba(255, 255, 255, 0.6)',
                  lineHeight: '1.6',
                  margin: 0,
                }}>
                  Market creator resolves the outcome on-chain. Winners are announced transparently with full bet history.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      {showCreateModal && (
        <CreateMarketForm
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => {
            setRefreshKey(prev => prev + 1);
            setShowCreateModal(false);
          }}
        />
      )}

      <footer className={styles.footer}>
        <a href="https://somnia.network" rel="noopener noreferrer" target="_blank">
          Powered by Somnia Data Streams ⚡
        </a>
      </footer>
    </div>
  );
};

export default Home;
