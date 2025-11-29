import { ConnectButton } from "@rainbow-me/rainbowkit";
import type { NextPage } from "next";
import Head from "next/head";
import Link from "next/link";
import { useState } from "react";
import CreateMarketForm from "@/components/CreateMarketForm";
import MarketList from "@/components/MarketList";
import Logo from "@/components/Logo";

const Home: NextPage = () => {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState<string>("All");

  const categories = [
    "All",
    "Crypto",
    "Sports",
    "Tech",
    "Politics",
    "Entertainment",
    "Other",
  ];

  return (
    <div style={{ minHeight: "100vh" }}>
      <Head>
        <title>Seize - Real-Time Prediction Markets on Somnia</title>
        <meta
          content="Decentralized prediction markets with live odds powered by Somnia Data Streams"
          name="description"
        />
        <link href="/fav.svg" rel="icon" type="image/svg+xml" />
      </Head>

      {/* Navigation */}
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
        <nav
          className="nav-links"
          style={{ display: "flex", gap: "32px", justifySelf: "center" }}
        >
          <Link
            href="/markets"
            style={{
              color: "rgba(255,255,255,0.7)",
              textDecoration: "none",
              fontSize: "14px",
              fontWeight: "500",
            }}
          >
            Markets
          </Link>
          <a
            href="#how-it-works"
            style={{
              color: "rgba(255,255,255,0.7)",
              textDecoration: "none",
              fontSize: "14px",
              fontWeight: "500",
            }}
          >
            How it Works
          </a>
        </nav>
        <div style={{ justifySelf: "end" }}>
          <ConnectButton />
        </div>
      </header>

      {/* Hero Section - Two Column */}
      <section
        className="hero-section"
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          padding: "120px 48px 60px",
          maxWidth: "1400px",
          margin: "0 auto",
          gap: "40px",
        }}
      >
        {/* Left Column - Text */}
        <div className="hero-text" style={{ flex: 1, maxWidth: "600px" }}>
          {/* Badge */}
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              padding: "8px 16px",
              background: "rgba(0, 245, 212, 0.1)",
              border: "1px solid rgba(0, 245, 212, 0.3)",
              borderRadius: "100px",
              marginBottom: "24px",
            }}
          >
            <span
              style={{
                width: "8px",
                height: "8px",
                background: "#00F5D4",
                borderRadius: "50%",
                boxShadow: "0 0 10px #00F5D4",
              }}
            />
            <span
              style={{ color: "#00F5D4", fontSize: "13px", fontWeight: "600" }}
            >
              Live on Somnia Testnet
            </span>
          </div>

          {/* Main Heading */}
          <h1
            style={{
              fontSize: "56px",
              fontWeight: "800",
              lineHeight: "1.1",
              marginBottom: "24px",
            }}
          >
            <span style={{ fontSize: "18px", color: "white" }}>
              Predict. Trade.
            </span>
            <br />
            <span
              style={{
                background:
                  "linear-gradient(135deg, #00F5D4 0%, #8B5CF6 50%, #FF47A6 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              }}
            >
              <span className="pacifico">Seize the Future.</span>
            </span>
          </h1>

          {/* Subtitle */}
          <p
            style={{
              fontSize: "18px",
              color: "rgba(255, 255, 255, 0.6)",
              lineHeight: "1.7",
              marginBottom: "32px",
            }}
          >
            The first real-time prediction market powered by Somnia Data
            Streams. Create markets, place bets, and watch odds update instantly
            on-chain.
          </p>

          {/* CTA Buttons */}
          <div
            className="cta-buttons"
            style={{
              display: "flex",
              gap: "16px",
              marginBottom: "48px",
              flexWrap: "wrap",
              justifyContent: "flex-start",
            }}
          >
            <button
              onClick={() => setShowCreateModal(true)}
              style={{
                padding: "14px 28px",
                fontSize: "15px",
                fontWeight: "600",
                color: "#0A0F1E",
                background: "linear-gradient(135deg, #00F5D4, #00D4AA)",
                border: "none",
                borderRadius: "10px",
                cursor: "pointer",
                transition: "all 0.3s ease",
                boxShadow: "0 4px 20px rgba(0, 245, 212, 0.3)",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = "translateY(-2px)";
                e.currentTarget.style.boxShadow =
                  "0 8px 30px rgba(0, 245, 212, 0.4)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = "translateY(0)";
                e.currentTarget.style.boxShadow =
                  "0 4px 20px rgba(0, 245, 212, 0.3)";
              }}
            >
              Create Market
            </button>
            <Link
              href="/markets"
              style={{
                padding: "14px 28px",
                fontSize: "15px",
                fontWeight: "600",
                color: "white",
                background: "rgba(255, 255, 255, 0.08)",
                border: "1px solid rgba(255, 255, 255, 0.15)",
                borderRadius: "10px",
                textDecoration: "none",
                transition: "all 0.3s ease",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "rgba(255, 255, 255, 0.12)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "rgba(255, 255, 255, 0.08)";
              }}
            >
              Explore Markets
            </Link>
          </div>

          {/* Stats Row */}
          <div
            className="stats-row"
            style={{ display: "flex", gap: "40px", flexWrap: "wrap" }}
          >
            <div>
              <div
                style={{
                  fontSize: "24px",
                  fontWeight: "700",
                  color: "#00F5D4",
                }}
              >
                Real-time
              </div>
              <div style={{ fontSize: "13px", color: "rgba(255,255,255,0.5)" }}>
                Data Streams
              </div>
            </div>
            <div>
              <div
                style={{
                  fontSize: "24px",
                  fontWeight: "700",
                  color: "#8B5CF6",
                }}
              >
                2%
              </div>
              <div style={{ fontSize: "13px", color: "rgba(255,255,255,0.5)" }}>
                Platform Fee
              </div>
            </div>
            <div>
              <div
                style={{
                  fontSize: "24px",
                  fontWeight: "700",
                  color: "#FF47A6",
                }}
              >
                Instant
              </div>
              <div style={{ fontSize: "13px", color: "rgba(255,255,255,0.5)" }}>
                Payouts
              </div>
            </div>
          </div>
        </div>

        {/* Right Column - Image with Glow */}
        <div
          className="hero-image"
          style={{
            flex: 1.2,
            position: "relative",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            minWidth: "0",
          }}
        >
          {/* Glow Effect Behind Image */}
          <div
            style={{
              position: "absolute",
              width: "100%",
              height: "100%",
              background:
                "radial-gradient(ellipse at center, rgba(0, 245, 212, 0.35) 0%, rgba(139, 92, 246, 0.25) 40%, transparent 70%)",
              filter: "blur(80px)",
              zIndex: 0,
            }}
          />
          <div
            style={{
              position: "absolute",
              width: "70%",
              height: "70%",
              background:
                "radial-gradient(ellipse at center, rgba(255, 71, 166, 0.3) 0%, transparent 60%)",
              filter: "blur(100px)",
              zIndex: 0,
              top: "15%",
              right: "5%",
            }}
          />

          {/* Image Container */}
          <div
            style={{
              position: "relative",
              zIndex: 1,
              borderRadius: "16px",
              overflow: "hidden",
              boxShadow:
                "0 25px 80px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255,255,255,0.1)",
              transform: "perspective(1000px) rotateY(-5deg) rotateX(2deg)",
              transition: "transform 0.3s ease",
              width: "100%",
              maxWidth: "700px",
            }}
          >
            <img
              src="/3.jpg"
              alt="Seize Prediction Market Interface"
              style={{
                width: "100%",
                height: "auto",
                display: "block",
              }}
            />
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section
        className="section-padding"
        style={{
          padding: "100px 48px",
          maxWidth: "1200px",
          margin: "0 auto",
        }}
      >
        <div style={{ textAlign: "center", marginBottom: "64px" }}>
          <h2
            className="section-title"
            style={{
              fontSize: "40px",
              fontWeight: "700",
              color: "white",
              marginBottom: "16px",
            }}
          >
            Why Choose Seize?
          </h2>
          <p
            style={{
              fontSize: "17px",
              color: "rgba(255, 255, 255, 0.5)",
              maxWidth: "500px",
              margin: "0 auto",
            }}
          >
            Built different. Powered by Somnia Data Streams for instant updates.
          </p>
        </div>

        <div
          className="features-grid"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: "24px",
          }}
        >
          {/* Feature 1 */}
          <div
            style={{
              padding: "32px",
              background: "rgba(0, 245, 212, 0.05)",
              border: "1px solid rgba(0, 245, 212, 0.15)",
              borderRadius: "16px",
            }}
          >
            <div
              style={{
                width: "48px",
                height: "48px",
                background: "rgba(0, 245, 212, 0.15)",
                borderRadius: "12px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: "20px",
              }}
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#00F5D4"
                strokeWidth="2"
              >
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
              </svg>
            </div>
            <h3
              style={{
                fontSize: "20px",
                fontWeight: "600",
                color: "white",
                marginBottom: "10px",
              }}
            >
              Real-Time Odds
            </h3>
            <p
              style={{
                fontSize: "14px",
                color: "rgba(255,255,255,0.6)",
                lineHeight: "1.6",
              }}
            >
              Watch market odds update instantly as bets come in. Powered by
              Somnia Data Streams.
            </p>
          </div>

          {/* Feature 2 */}
          <div
            style={{
              padding: "32px",
              background: "rgba(139, 92, 246, 0.05)",
              border: "1px solid rgba(139, 92, 246, 0.15)",
              borderRadius: "16px",
            }}
          >
            <div
              style={{
                width: "48px",
                height: "48px",
                background: "rgba(139, 92, 246, 0.15)",
                borderRadius: "12px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: "20px",
              }}
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#8B5CF6"
                strokeWidth="2"
              >
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
              </svg>
            </div>
            <h3
              style={{
                fontSize: "20px",
                fontWeight: "600",
                color: "white",
                marginBottom: "10px",
              }}
            >
              Fully On-Chain
            </h3>
            <p
              style={{
                fontSize: "14px",
                color: "rgba(255,255,255,0.6)",
                lineHeight: "1.6",
              }}
            >
              Every bet, every market, every resolution recorded on Somnia.
              Complete transparency.
            </p>
          </div>

          {/* Feature 3 */}
          <div
            style={{
              padding: "32px",
              background: "rgba(255, 71, 166, 0.05)",
              border: "1px solid rgba(255, 71, 166, 0.15)",
              borderRadius: "16px",
            }}
          >
            <div
              style={{
                width: "48px",
                height: "48px",
                background: "rgba(255, 71, 166, 0.15)",
                borderRadius: "12px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: "20px",
              }}
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#FF47A6"
                strokeWidth="2"
              >
                <circle cx="12" cy="12" r="10"></circle>
                <polyline points="12 6 12 12 16 14"></polyline>
              </svg>
            </div>
            <h3
              style={{
                fontSize: "20px",
                fontWeight: "600",
                color: "white",
                marginBottom: "10px",
              }}
            >
              Instant Settlement
            </h3>
            <p
              style={{
                fontSize: "14px",
                color: "rgba(255,255,255,0.6)",
                lineHeight: "1.6",
              }}
            >
              Markets resolve and winners get paid automatically. No waiting, no
              hassle.
            </p>
          </div>
        </div>
      </section>

      {/* Live Markets Section */}
      <section
        className="section-padding"
        style={{
          padding: "80px 48px",
          maxWidth: "1200px",
          margin: "0 auto",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "32px",
            flexWrap: "wrap",
            gap: "16px",
          }}
        >
          <div>
            <h2
              style={{
                fontSize: "32px",
                fontWeight: "700",
                color: "white",
                marginBottom: "8px",
              }}
            >
              Live Markets
            </h2>
            <p style={{ fontSize: "15px", color: "rgba(255,255,255,0.5)" }}>
              Active prediction markets you can join right now
            </p>
          </div>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            {categories.map((category) => (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                style={{
                  padding: "8px 16px",
                  borderRadius: "8px",
                  background:
                    selectedCategory === category
                      ? "linear-gradient(135deg, #00F5D4, #8B5CF6)"
                      : "rgba(255, 255, 255, 0.05)",
                  color:
                    selectedCategory === category
                      ? "#0A0F1E"
                      : "rgba(255,255,255,0.6)",
                  border:
                    selectedCategory === category
                      ? "none"
                      : "1px solid rgba(255, 255, 255, 0.1)",
                  fontSize: "13px",
                  fontWeight: "600",
                  cursor: "pointer",
                }}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        <MarketList
          key={`${refreshKey}-${selectedCategory}`}
          selectedCategory={selectedCategory}
          limit={6}
        />

        <div style={{ textAlign: "center", marginTop: "40px" }}>
          <Link
            href="/markets"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              padding: "12px 24px",
              fontSize: "14px",
              fontWeight: "600",
              color: "#00F5D4",
              background: "rgba(0, 245, 212, 0.1)",
              border: "1px solid rgba(0, 245, 212, 0.3)",
              borderRadius: "8px",
              textDecoration: "none",
            }}
          >
            View All Markets
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </Link>
        </div>
      </section>

      {/* How It Works Section */}
      <section
        id="how-it-works"
        className="section-padding"
        style={{
          padding: "100px 48px",
          maxWidth: "1200px",
          margin: "0 auto",
        }}
      >
        <div style={{ textAlign: "center", marginBottom: "64px" }}>
          <h2
            className="section-title"
            style={{
              fontSize: "40px",
              fontWeight: "700",
              color: "white",
              marginBottom: "16px",
            }}
          >
            How It Works
          </h2>
          <p style={{ fontSize: "17px", color: "rgba(255, 255, 255, 0.5)" }}>
            Start predicting in minutes
          </p>
        </div>

        <div
          className="steps-grid"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: "20px",
          }}
        >
          {[
            {
              step: "01",
              title: "Connect Wallet",
              desc: "Link your Web3 wallet to get started on Somnia Testnet",
              color: "#00F5D4",
              gradient:
                "linear-gradient(135deg, rgba(0, 245, 212, 0.15) 0%, rgba(0, 245, 212, 0.02) 100%)",
            },
            {
              step: "02",
              title: "Choose Market",
              desc: "Browse predictions or create your own market for others to bet on",
              color: "#8B5CF6",
              gradient:
                "linear-gradient(135deg, rgba(139, 92, 246, 0.15) 0%, rgba(139, 92, 246, 0.02) 100%)",
            },
            {
              step: "03",
              title: "Place Your Bet",
              desc: "Stake STT tokens on FAVOR or AGAINST and watch odds update live",
              color: "#FF47A6",
              gradient:
                "linear-gradient(135deg, rgba(255, 71, 166, 0.15) 0%, rgba(255, 71, 166, 0.02) 100%)",
            },
            {
              step: "04",
              title: "Win Rewards",
              desc: "Claim your winnings automatically when the market resolves",
              color: "#fbbf24",
              gradient:
                "linear-gradient(135deg, rgba(251, 191, 36, 0.15) 0%, rgba(251, 191, 36, 0.02) 100%)",
            },
          ].map((item) => (
            <div
              key={item.step}
              style={{
                background: item.gradient,
                border: `1px solid ${item.color}25`,
                borderRadius: "20px",
                padding: "32px 24px",
                position: "relative",
                overflow: "hidden",
                transition: "all 0.3s ease",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = "translateY(-4px)";
                e.currentTarget.style.borderColor = `${item.color}50`;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = "translateY(0)";
                e.currentTarget.style.borderColor = `${item.color}25`;
              }}
            >
              {/* Large step number in background */}
              <div
                style={{
                  position: "absolute",
                  top: "-20px",
                  right: "-10px",
                  fontSize: "120px",
                  fontWeight: "900",
                  color: item.color,
                  opacity: 0.08,
                  lineHeight: "1",
                  pointerEvents: "none",
                }}
              >
                {item.step}
              </div>

              {/* Step badge */}
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: "40px",
                  height: "40px",
                  borderRadius: "12px",
                  background: `${item.color}20`,
                  color: item.color,
                  fontSize: "16px",
                  fontWeight: "700",
                  marginBottom: "20px",
                }}
              >
                {item.step}
              </div>

              <h3
                style={{
                  fontSize: "20px",
                  fontWeight: "700",
                  color: "white",
                  marginBottom: "12px",
                }}
              >
                {item.title}
              </h3>
              <p
                style={{
                  fontSize: "14px",
                  color: "rgba(255,255,255,0.6)",
                  lineHeight: "1.7",
                  margin: 0,
                }}
              >
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA Section */}
      <section
        style={{
          padding: "80px 48px",
          maxWidth: "800px",
          margin: "0 auto",
          textAlign: "center",
        }}
      >
        <div
          style={{
            padding: "48px",
            background:
              "linear-gradient(135deg, rgba(0, 245, 212, 0.08) 0%, rgba(139, 92, 246, 0.08) 100%)",
            border: "1px solid rgba(255, 255, 255, 0.1)",
            borderRadius: "20px",
          }}
        >
          <h2
            style={{
              fontSize: "32px",
              fontWeight: "700",
              color: "white",
              marginBottom: "12px",
            }}
          >
            Ready to Start Predicting?
          </h2>
          <p
            style={{
              fontSize: "16px",
              color: "rgba(255, 255, 255, 0.6)",
              marginBottom: "24px",
            }}
          >
            Create your first market or place a bet today.
          </p>
          <button
            onClick={() => setShowCreateModal(true)}
            style={{
              padding: "16px 36px",
              fontSize: "16px",
              fontWeight: "700",
              color: "#0A0F1E",
              background: "linear-gradient(135deg, #00F5D4, #8B5CF6)",
              border: "none",
              borderRadius: "10px",
              cursor: "pointer",
              boxShadow: "0 4px 20px rgba(0, 245, 212, 0.3)",
            }}
          >
            Get Started Now
          </button>
        </div>
      </section>

      {showCreateModal && (
        <CreateMarketForm
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => {
            setRefreshKey((prev) => prev + 1);
            setShowCreateModal(false);
          }}
        />
      )}

      {/* Footer */}
      <footer
        style={{
          padding: "32px 48px",
          borderTop: "1px solid rgba(255, 255, 255, 0.05)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "16px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <Logo
            size="sm"
            href=""
            showIcon={false}
            color="rgba(255,255,255,0.5)"
          />
          <span style={{ color: "rgba(255,255,255,0.4)", fontSize: "13px" }}>
            - Powered by Somnia Data Streams
          </span>
        </div>
        <div style={{ display: "flex", gap: "24px" }}>
          <a
            href="https://somnia.network"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              color: "rgba(255,255,255,0.4)",
              fontSize: "13px",
              textDecoration: "none",
            }}
          >
            Somnia Network
          </a>
          <a
            href="https://github.com/akshatmaurya25/seize"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              color: "rgba(255,255,255,0.4)",
              fontSize: "13px",
              textDecoration: "none",
            }}
          >
            GitHub
          </a>
          <a
            href="https://x.com/akshatyaps"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              color: "rgba(255,255,255,0.4)",
              fontSize: "13px",
              textDecoration: "none",
            }}
          >
            Twitter
          </a>
        </div>
      </footer>
    </div>
  );
};

export default Home;
