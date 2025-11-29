import { ConnectButton } from '@rainbow-me/rainbowkit';
import type { NextPage } from 'next';
import Head from 'next/head';
import Link from 'next/link';
import { useState } from 'react';
import styles from '../styles/Home.module.css';
import CreateMarketForm from '@/components/CreateMarketForm';
import MarketList from '@/components/MarketList';
import Logo from '@/components/Logo';

const MarketsPage: NextPage = () => {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const categories = ['All', 'Crypto', 'Sports', 'Tech', 'Politics', 'Entertainment', 'Other'];

  return (
    <div className={styles.container} style={{ position: 'relative', zIndex: 1 }}>
      <Head>
        <title>All Markets - Seize</title>
        <meta
          content="Browse all prediction markets on Seize"
          name="description"
        />
        <link href="/fav.svg" rel="icon" type="image/svg+xml" />
      </Head>

      {/* Navigation - Same as home page */}
      <header
        className="nav-header"
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          zIndex: 100,
          display: "grid",
          gridTemplateColumns: "1fr auto 1fr",
          alignItems: "center",
          padding: "16px 48px",
          background: "rgba(10, 15, 30, 0.9)",
          backdropFilter: "blur(20px)",
          borderBottom: "1px solid rgba(255, 255, 255, 0.05)",
        }}
      >
        <div style={{ justifySelf: "start" }}>
          <Logo size="md" showIcon={false} />
        </div>
        <nav className="nav-links" style={{ display: "flex", gap: "32px", justifySelf: "center" }}>
          <span style={{ color: "#00F5D4", fontSize: "14px", fontWeight: "600" }}>
            Markets
          </span>
          <Link
            href="/#how-it-works"
            style={{
              color: "rgba(255,255,255,0.7)",
              textDecoration: "none",
              fontSize: "14px",
              fontWeight: "500",
            }}
          >
            How it Works
          </Link>
        </nav>
        <div style={{ justifySelf: "end" }}>
          <ConnectButton />
        </div>
      </header>

      <main className={styles.main} style={{ position: 'relative', zIndex: 1, paddingTop: '80px' }}>

        {/* Page Header */}
        <div style={{
          textAlign: 'center',
          marginBottom: '48px',
        }}>
          <h1 style={{
            fontSize: '48px',
            fontWeight: '800',
            color: 'white',
            marginBottom: '16px',
            background: 'linear-gradient(to right, #00F5D4, #8B5CF6, #FF47A6)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
          }}>
            All Markets
          </h1>
          <p style={{
            fontSize: '18px',
            color: 'rgba(255, 255, 255, 0.6)',
            maxWidth: '600px',
            margin: '0 auto',
          }}>
            Browse and participate in prediction markets across various categories
          </p>
        </div>

        {/* Category Filters */}
        <div style={{
          display: 'flex',
          justifyContent: 'center',
          gap: '8px',
          flexWrap: 'wrap',
          marginBottom: '40px',
          padding: '16px',
          background: 'rgba(255, 255, 255, 0.03)',
          borderRadius: '12px',
          border: '1px solid rgba(255, 255, 255, 0.05)',
        }}>
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              style={{
                height: '40px',
                padding: '0 20px',
                borderRadius: '8px',
                background: selectedCategory === category
                  ? 'linear-gradient(to right, #00F5D4, #8B5CF6)'
                  : 'rgba(255, 255, 255, 0.05)',
                color: selectedCategory === category ? 'white' : '#9ca3af',
                border: 'none',
                fontSize: '14px',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => {
                if (selectedCategory !== category) {
                  e.currentTarget.style.background = 'rgba(139, 92, 246, 0.2)';
                  e.currentTarget.style.color = '#8B5CF6';
                }
              }}
              onMouseLeave={(e) => {
                if (selectedCategory !== category) {
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
                  e.currentTarget.style.color = '#9ca3af';
                }
              }}
            >
              {category}
            </button>
          ))}
        </div>

        {/* Market Cards Grid - No limit, show all */}
        <div style={{ marginBottom: '80px' }}>
          <MarketList key={`${refreshKey}-${selectedCategory}`} selectedCategory={selectedCategory} />
        </div>

        {/* Stats Section */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '24px',
          padding: '32px',
          background: 'rgba(255, 255, 255, 0.03)',
          borderRadius: '16px',
          border: '1px solid rgba(255, 255, 255, 0.05)',
          marginBottom: '40px',
        }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '32px', fontWeight: '700', color: '#00F5D4', marginBottom: '8px' }}>
              Somnia
            </div>
            <div style={{ fontSize: '14px', color: 'rgba(255, 255, 255, 0.6)' }}>
              Network
            </div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '32px', fontWeight: '700', color: '#8B5CF6', marginBottom: '8px' }}>
              2%
            </div>
            <div style={{ fontSize: '14px', color: 'rgba(255, 255, 255, 0.6)' }}>
              Total Fees
            </div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '32px', fontWeight: '700', color: '#FF47A6', marginBottom: '8px' }}>
              Real-time
            </div>
            <div style={{ fontSize: '14px', color: 'rgba(255, 255, 255, 0.6)' }}>
              Data Streams
            </div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '32px', fontWeight: '700', color: '#fbbf24', marginBottom: '8px' }}>
              STT
            </div>
            <div style={{ fontSize: '14px', color: 'rgba(255, 255, 255, 0.6)' }}>
              Native Token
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

export default MarketsPage;
