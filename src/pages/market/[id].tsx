import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import Head from "next/head";
import Link from "next/link";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { getSomniaSDK } from "@/lib/somnia-client";
import { marketSchema } from "@/lib/schemas";
import { extractValue, formatDate, isMarketExpired } from "@/lib/market-utils";
import type { Market } from "@/components/MarketCard";
import { formatEther, parseEther } from "viem";
import { useMarketWebSocket } from "@/hooks/useMarketWebSocket";
import { useOddsHistory } from "@/hooks/useOddsHistory";
import { useBetHistory } from "@/hooks/useBetHistory";
import {
  placeBet as escrowPlaceBet,
  generateMarketId,
} from "@/lib/escrow-client";
import OddsChart from "@/components/OddsChart";
import BetVolumeChart from "@/components/BetVolumeChart";
import BetDistributionChart from "@/components/BetDistributionChart";
import LiveOrdersChart from "@/components/LiveOrdersChart";
import ResolveMarket from "@/components/ResolveMarket";
import ClaimRewards from "@/components/ClaimRewards";
import { useTheme } from "@/contexts/ThemeContext";
import { useResolution } from "@/hooks/useResolution";
import { useAccount, useWalletClient } from "wagmi";
import { SchemaEncoder, zeroBytes32 } from "@somnia-chain/streams";
import { getPublicClient } from "@/lib/somnia-client";
import { betSchema } from "@/lib/schemas";
import { generateBetId } from "@/lib/market-utils";
import { waitForTransactionReceipt } from "viem/actions";
import { registerEventSchemas, createBetPlacedEvent } from "@/lib/events";
import type { Hex } from "viem";

type TimeRange = "1D" | "7D" | "1M" | "ALL";

export default function MarketPage() {
  const router = useRouter();
  const { id } = router.query;
  const { isDark } = useTheme();
  const { address } = useAccount();
  const { data: walletClient } = useWalletClient();

  const [market, setMarket] = useState<Market | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [timeRange, setTimeRange] = useState<TimeRange>("ALL");

  // Betting state
  const [amount, setAmount] = useState("");
  const [betLoading, setBetLoading] = useState(false);
  const [betError, setBetError] = useState("");
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [selectedOutcome, setSelectedOutcome] = useState<
    "FAVOR" | "AGAINST" | null
  >(null);

  // Track bet history for detailed charts
  const { bets, loading: betsLoading } = useBetHistory(
    typeof id === "string" ? id : ""
  );

  // Use WebSocket hook for real-time odds updates
  const { odds, refresh } = useMarketWebSocket({
    marketId: typeof id === "string" ? id : "",
    enabled: !!id && typeof id === "string",
  });

  // Track odds history for visualization (includes historical data from bets)
  const oddsHistory = useOddsHistory(odds, bets);

  // Get resolution data
  const { resolution, loading: resolutionLoading } = useResolution(
    typeof id === "string" ? id : ""
  );

  const loadMarketData = async () => {
    if (!id || typeof id !== "string") return;

    try {
      const sdk = getSomniaSDK();

      // Get all known publishers
      const publishers =
        typeof window !== "undefined"
          ? JSON.parse(localStorage.getItem("marketPublishers") || "[]")
          : [];

      // Load market details from all publishers
      const marketSchemaId = await sdk.streams.computeSchemaId(marketSchema);
      let marketRows: any[] = [];

      for (const publisher of publishers) {
        try {
          const rows = await sdk.streams.getAllPublisherDataForSchema(
            marketSchemaId,
            publisher
          );
          if (Array.isArray(rows)) {
            marketRows.push(...rows);
          }
        } catch (err) {
          console.warn("Failed to fetch markets from publisher:", publisher);
        }
      }

      if (Array.isArray(marketRows) && marketRows.length > 0) {
        // Find the market matching this ID
        const marketData = marketRows.find(
          (row: any) => String(extractValue(row[0])) === id
        );

        if (marketData) {
          setMarket({
            marketId: String(extractValue(marketData[0])),
            question: String(extractValue(marketData[1])),
            category: String(extractValue(marketData[2])),
            deadline: Number(extractValue(marketData[3])),
            creator: String(extractValue(marketData[4])),
            createdAt: Number(extractValue(marketData[5])),
            resolved: Boolean(extractValue(marketData[6])),
          });
        }
      }

      setLoading(false);
    } catch (err: any) {
      console.error("Failed to load market data:", err);
      setError("Failed to load market");
      setLoading(false);
    }
  };

  const calculateOdds = (outcome: "FAVOR" | "AGAINST") => {
    if (outcome === "FAVOR") {
      return odds.favorOdds > 0 ? (odds.favorOdds / 100).toFixed(2) : "0.50";
    } else {
      return odds.againstOdds > 0
        ? (odds.againstOdds / 100).toFixed(2)
        : "0.50";
    }
  };

  const calculatePayout = () => {
    if (!selectedOutcome || !amount) return "0.00";
    const oddsValue = parseFloat(calculateOdds(selectedOutcome));
    const stake = parseFloat(amount) || 0;
    return (stake / oddsValue).toFixed(2);
  };

  const handleBetClick = (outcome: "FAVOR" | "AGAINST") => {
    if (!address) {
      setBetError("Please connect your wallet");
      return;
    }
    setSelectedOutcome(outcome);
    setShowConfirmModal(true);
    setBetError("");
  };

  const placeBet = async () => {
    if (!address || !walletClient || !selectedOutcome || !market) return;

    setShowConfirmModal(false);
    setBetLoading(true);
    setBetError("");

    try {
      // Step 1: Place bet in escrow contract (actual STT transfer)
      console.log("Placing bet in escrow contract...");
      const onChainMarketId = generateMarketId(
        market.question,
        market.createdAt
      );
      const outcome = selectedOutcome === "FAVOR";

      const escrowTxHash = await escrowPlaceBet(
        walletClient,
        onChainMarketId,
        outcome,
        amount
      );
      console.log("Escrow bet transaction:", escrowTxHash);

      // Wait for escrow transaction to confirm
      await waitForTransactionReceipt(getPublicClient(), {
        hash: escrowTxHash,
      });
      console.log("Bet locked in escrow!");

      // Step 2: Record bet in Somnia Streams for tracking/display
      console.log("Recording bet in Somnia Streams...");
      const sdk = getSomniaSDK(walletClient);
      const schemaId = await sdk.streams.computeSchemaId(betSchema);

      // Register bet schema if needed
      const isRegistered = await sdk.streams.isDataSchemaRegistered(schemaId);
      if (!isRegistered) {
        const regTx = await sdk.streams.registerDataSchemas(
          [
            {
              schemaName: "bet",
              schema: betSchema,
              parentSchemaId: zeroBytes32,
            },
          ],
          true
        );
        if (regTx) {
          await waitForTransactionReceipt(getPublicClient(), { hash: regTx });
        }
      }

      // Register event schemas for real-time subscriptions
      await registerEventSchemas(sdk);

      const betId = generateBetId(market.marketId, address);
      const amountWei = parseEther(amount);
      const encoder = new SchemaEncoder(betSchema);

      const data = encoder.encodeData([
        { name: "marketId", value: market.marketId, type: "bytes32" },
        { name: "bettor", value: address, type: "address" },
        { name: "outcome", value: outcome, type: "bool" },
        { name: "amount", value: amountWei.toString(), type: "uint256" },
        {
          name: "timestamp",
          value: Math.floor(Date.now() / 1000).toString(),
          type: "uint64",
        },
      ]);

      // Create BetPlaced event for real-time subscriptions
      const betPlacedEvent = createBetPlacedEvent(
        market.marketId as Hex,
        address as Hex,
        outcome,
        amountWei
      );

      // Use setAndEmitEvents to store data AND emit event for real-time updates
      const streamTx = await sdk.streams.setAndEmitEvents(
        [{ id: betId, schemaId, data }],
        [betPlacedEvent]
      );

      // Store this wallet address as a bet publisher
      if (typeof window !== "undefined") {
        const publishers = JSON.parse(
          localStorage.getItem("betPublishers") || "[]"
        );
        if (!publishers.includes(address)) {
          publishers.push(address);
          localStorage.setItem("betPublishers", JSON.stringify(publishers));
        }
      }

      if (streamTx) {
        await waitForTransactionReceipt(getPublicClient(), { hash: streamTx });
      }

      console.log("✅ Bet placed successfully!");
      refresh();
      setAmount("");
      setSelectedOutcome(null);
    } catch (err: any) {
      console.error("Failed to place bet:", err);
      setBetError(err.message || "Failed to place bet");
    } finally {
      setBetLoading(false);
    }
  };

  useEffect(() => {
    loadMarketData();
  }, [id]);

  if (loading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div style={{ fontSize: "18px", color: "#E0E0E0" }}>
          Loading market...
        </div>
      </div>
    );
  }

  if (error || !market) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "column",
        }}
      >
        <div
          style={{ fontSize: "18px", color: "#ff416c", marginBottom: "16px" }}
        >
          {error || "Market not found"}
        </div>
        <Link href="/" style={{ color: "#00F5D4", textDecoration: "none" }}>
          ← Back to markets
        </Link>
      </div>
    );
  }

  const expired = isMarketExpired(market.deadline);
  const isResolved = !!resolution;
  const canBet = !expired && !isResolved;
  const totalLiquidity = Number(
    formatEther(odds.favorTotal + odds.againstTotal)
  );

  // Reload market data when resolution happens
  const handleResolved = () => {
    refresh();
    loadMarketData();
  };

  return (
    <div
      style={{ minHeight: "100vh", color: "#E0E0E0", position: "relative" }}
    >
      <Head>
        <title>{market.question} - Seize</title>
      </Head>

      {/* Header */}
      <header
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderBottom: "1px solid rgba(255, 255, 255, 0.1)",
          padding: "16px 80px",
          position: "sticky",
          top: 0,
          zIndex: 50,
          background: "rgba(10, 15, 30, 0.8)",
          backdropFilter: "blur(8px)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div style={{ width: "32px", height: "32px" }}>
            <svg
              fill="none"
              viewBox="0 0 32 32"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M12.6667 25.3333C10.3721 25.3333 8.17203 24.631 6.33301 23.3213M19.3333 6.66667C21.6279 6.66667 23.828 7.36901 25.667 8.67867"
                stroke="url(#paint0_linear)"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2.5"
              ></path>
              <path
                d="M6.33301 8.67867C8.17203 7.36901 10.3721 6.66667 12.6667 6.66667C16.2065 6.66667 19.4925 8.6599 21.333 11.638M25.667 23.3213C23.828 24.631 21.6279 25.3333 19.3333 25.3333C15.7935 25.3333 12.5075 23.3401 10.667 20.362"
                stroke="url(#paint1_linear)"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2.5"
              ></path>
              <defs>
                <linearGradient
                  id="paint0_linear"
                  x1="19.3333"
                  y1="6.66667"
                  x2="25.8037"
                  y2="8.70425"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop stopColor="#00FFFF"></stop>
                  <stop offset="1" stopColor="#FF00FF"></stop>
                </linearGradient>
                <linearGradient
                  id="paint1_linear"
                  x1="10.667"
                  y1="20.362"
                  x2="25.8248"
                  y2="23.2166"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop stopColor="#00FFFF"></stop>
                  <stop offset="1" stopColor="#FF00FF"></stop>
                </linearGradient>
              </defs>
            </svg>
          </div>
          <h2
            style={{
              color: "white",
              fontSize: "20px",
              fontWeight: "700",
              margin: 0,
            }}
          >
            Seize
          </h2>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "36px" }}>
          <Link
            href="/"
            style={{
              color: "rgba(255, 255, 255, 0.8)",
              textDecoration: "none",
              fontSize: "14px",
              fontWeight: "500",
              transition: "color 0.2s",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "white")}
            onMouseLeave={(e) =>
              (e.currentTarget.style.color = "rgba(255, 255, 255, 0.8)")
            }
          >
            Markets
          </Link>
          <a
            href="#"
            style={{
              color: "rgba(255, 255, 255, 0.8)",
              textDecoration: "none",
              fontSize: "14px",
              fontWeight: "500",
              transition: "color 0.2s",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "white")}
            onMouseLeave={(e) =>
              (e.currentTarget.style.color = "rgba(255, 255, 255, 0.8)")
            }
          >
            Portfolio
          </a>
          <a
            href="#"
            style={{
              color: "rgba(255, 255, 255, 0.8)",
              textDecoration: "none",
              fontSize: "14px",
              fontWeight: "500",
              transition: "color 0.2s",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "white")}
            onMouseLeave={(e) =>
              (e.currentTarget.style.color = "rgba(255, 255, 255, 0.8)")
            }
          >
            Leaderboard
          </a>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <ConnectButton />
        </div>
      </header>

      {/* Main Content */}
      <main
        style={{ padding: "20px 80px", maxWidth: "1440px", margin: "0 auto" }}
      >
        {/* Market Header */}
        <section
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "16px",
            paddingTop: "32px",
          }}
        >
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: "12px",
            }}
          >
            {/* LIVE indicator */}
            <div
              style={{
                display: "flex",
                height: "32px",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                borderRadius: "9999px",
                background: "rgba(239, 68, 68, 0.2)",
                color: "#f87171",
                paddingLeft: "12px",
                paddingRight: "16px",
              }}
            >
              <span
                style={{
                  position: "relative",
                  display: "flex",
                  width: "8px",
                  height: "8px",
                }}
              >
                <span
                  style={{
                    position: "absolute",
                    display: "inline-flex",
                    height: "100%",
                    width: "100%",
                    borderRadius: "50%",
                    background: "#f87171",
                    opacity: 0.75,
                    animation: "ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite",
                  }}
                ></span>
                <span
                  style={{
                    position: "relative",
                    display: "inline-flex",
                    borderRadius: "50%",
                    height: "8px",
                    width: "8px",
                    background: "#ef4444",
                  }}
                ></span>
              </span>
              <p style={{ fontSize: "14px", fontWeight: "500", margin: 0 }}>
                LIVE
              </p>
            </div>

            <div
              style={{
                display: "flex",
                height: "32px",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: "9999px",
                background: "rgba(255, 255, 255, 0.1)",
                padding: "0 16px",
              }}
            >
              <p
                style={{
                  color: "rgba(255, 255, 255, 0.8)",
                  fontSize: "14px",
                  fontWeight: "500",
                  margin: 0,
                }}
              >
                {market.category}
              </p>
            </div>

            <div
              style={{
                display: "flex",
                height: "32px",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: "9999px",
                background: isResolved
                  ? "rgba(34, 197, 94, 0.2)"
                  : expired
                  ? "rgba(234, 179, 8, 0.2)"
                  : "rgba(59, 130, 246, 0.2)",
                padding: "0 16px",
              }}
            >
              <p
                style={{
                  color: isResolved
                    ? "#4ade80"
                    : expired
                    ? "#facc15"
                    : "#60a5fa",
                  fontSize: "14px",
                  fontWeight: "500",
                  margin: 0,
                }}
              >
                {isResolved ? "RESOLVED" : expired ? "EXPIRED" : "OPEN"}
              </p>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <h1
              style={{
                color: "white",
                fontSize: "32px",
                fontWeight: "700",
                lineHeight: "1.2",
                margin: 0,
              }}
            >
              {market.question}
            </h1>

            {/* Resolve Market Button (only for resolvers and expired markets) */}
            {expired && !isResolved && (
              <ResolveMarket
                marketId={market.marketId}
                question={market.question}
                createdAt={market.createdAt}
                onResolved={handleResolved}
              />
            )}
          </div>

          {/* Resolution Info */}
          {resolution && (
            <div
              style={{
                padding: "20px",
                borderRadius: "12px",
                background: resolution.winningOutcome
                  ? "rgba(0, 245, 212, 0.1)"
                  : "rgba(255, 71, 166, 0.1)",
                border: `1px solid ${
                  resolution.winningOutcome
                    ? "rgba(0, 245, 212, 0.3)"
                    : "rgba(255, 71, 166, 0.3)"
                }`,
                display: "flex",
                flexDirection: "column",
                gap: "12px",
              }}
            >
              <div
                style={{ display: "flex", alignItems: "center", gap: "12px" }}
              >
                <span style={{ fontSize: "24px" }}>✓</span>
                <div>
                  <p
                    style={{
                      fontSize: "16px",
                      fontWeight: "700",
                      color: resolution.winningOutcome ? "#00F5D4" : "#FF47A6",
                      margin: 0,
                    }}
                  >
                    Market Resolved:{" "}
                    {resolution.winningOutcome ? "FAVOR WINS" : "AGAINST WINS"}
                  </p>
                  <p
                    style={{
                      fontSize: "13px",
                      color: "rgba(255, 255, 255, 0.6)",
                      margin: "4px 0 0 0",
                    }}
                  >
                    Resolved by {resolution.resolver.slice(0, 6)}...
                    {resolution.resolver.slice(-4)} on{" "}
                    {new Date(
                      resolution.resolvedAt * 1000
                    ).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <div
                style={{
                  padding: "12px",
                  borderRadius: "8px",
                  background: "rgba(255, 255, 255, 0.05)",
                }}
              >
                <p
                  style={{
                    fontSize: "12px",
                    color: "rgba(255, 255, 255, 0.5)",
                    margin: "0 0 6px 0",
                  }}
                >
                  Evidence / Source:
                </p>
                <p
                  style={{
                    fontSize: "14px",
                    color: "rgba(255, 255, 255, 0.8)",
                    margin: 0,
                    wordBreak: "break-word",
                  }}
                >
                  {resolution.evidence}
                </p>
              </div>
            </div>
          )}

          <p
            style={{
              color: "rgba(255, 255, 255, 0.5)",
              fontSize: "14px",
              fontWeight: "400",
              textDecoration: "underline",
              cursor: "pointer",
              margin: 0,
            }}
            onMouseEnter={(e) =>
              (e.currentTarget.style.color = "rgba(255, 255, 255, 0.7)")
            }
            onMouseLeave={(e) =>
              (e.currentTarget.style.color = "rgba(255, 255, 255, 0.5)")
            }
          >
            Resolution Source: Somnia Blockchain
          </p>
        </section>

        {/* Main Dashboard Grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 2fr",
            gap: "24px",
            width: "100%",
            marginTop: "32px",
          }}
        >
          {/* Row 1 Left - Bets & Odds + Betting Form */}
          <div
            style={{ display: "flex", flexDirection: "column", gap: "24px" }}
          >
            {/* Section Header */}
            <div
              style={{
                padding: "20px 24px",
                borderRadius: "12px",
                background: "rgba(255, 255, 255, 0.03)",
                border: "1px solid rgba(255, 255, 255, 0.1)",
              }}
            >
              <h3
                style={{
                  fontSize: "14px",
                  fontWeight: "600",
                  color: "rgba(255, 255, 255, 0.5)",
                  margin: "0 0 16px 0",
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                }}
              >
                Bets and Odds
              </h3>

              {/* Odds Cards */}
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                {/* FAVOR Card */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "16px",
                    borderRadius: "8px",
                    background: "rgba(0, 245, 212, 0.05)",
                    border: "1px solid rgba(0, 245, 212, 0.2)",
                  }}
                >
                  <div>
                    <span style={{ fontSize: "12px", fontWeight: "500", color: "#00F5D4" }}>
                      IN FAVOR
                    </span>
                    <p style={{ fontSize: "12px", color: "rgba(255, 255, 255, 0.5)", margin: "4px 0 0 0" }}>
                      {formatEther(odds.favorTotal)} STT
                    </p>
                  </div>
                  <span style={{ fontSize: "28px", fontWeight: "700", color: "#00F5D4" }}>
                    {calculateOdds("FAVOR")}c
                  </span>
                </div>

                {/* AGAINST Card */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "16px",
                    borderRadius: "8px",
                    background: "rgba(255, 71, 166, 0.05)",
                    border: "1px solid rgba(255, 71, 166, 0.2)",
                  }}
                >
                  <div>
                    <span style={{ fontSize: "12px", fontWeight: "500", color: "#FF47A6" }}>
                      AGAINST
                    </span>
                    <p style={{ fontSize: "12px", color: "rgba(255, 255, 255, 0.5)", margin: "4px 0 0 0" }}>
                      {formatEther(odds.againstTotal)} STT
                    </p>
                  </div>
                  <span style={{ fontSize: "28px", fontWeight: "700", color: "#FF47A6" }}>
                    {calculateOdds("AGAINST")}c
                  </span>
                </div>

                {/* Total Liquidity */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "12px 16px",
                    borderRadius: "8px",
                    background: "rgba(255, 255, 255, 0.02)",
                  }}
                >
                  <span style={{ fontSize: "13px", color: "rgba(255, 255, 255, 0.5)" }}>
                    Total Liquidity
                  </span>
                  <span style={{ fontSize: "14px", fontWeight: "600", color: "white" }}>
                    {totalLiquidity.toFixed(2)} STT
                  </span>
                </div>
              </div>
            </div>

            {/* Place Bet Card */}
            {canBet && (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "20px",
                  padding: "24px",
                  borderRadius: "12px",
                  background: "rgba(255, 255, 255, 0.03)",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                }}
              >
                <h3
                  style={{
                    fontSize: "16px",
                    fontWeight: "700",
                    color: "white",
                    margin: 0,
                  }}
                >
                  Place Bet
                </h3>

                <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    <label
                      style={{
                        fontSize: "14px",
                        fontWeight: "500",
                        color: "rgba(255, 255, 255, 0.6)",
                      }}
                    >
                      Your Stake (STT)
                    </label>
                    <div style={{ position: "relative" }}>
                      <input
                        type="number"
                        step="0.01"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="0.00"
                        disabled={betLoading}
                        style={{
                          width: "100%",
                          height: "48px",
                          background: "rgba(255, 255, 255, 0.05)",
                          border: "1px solid rgba(255, 255, 255, 0.1)",
                          borderRadius: "8px",
                          padding: "0 16px",
                          color: "white",
                          fontSize: "16px",
                          outline: "none",
                        }}
                      />
                      <button
                        onClick={() => setAmount("100")}
                        style={{
                          position: "absolute",
                          right: "8px",
                          top: "50%",
                          transform: "translateY(-50%)",
                          fontSize: "12px",
                          fontWeight: "700",
                          background: "rgba(255, 255, 255, 0.1)",
                          color: "white",
                          borderRadius: "4px",
                          padding: "4px 8px",
                          border: "none",
                          cursor: "pointer",
                        }}
                      >
                        MAX
                      </button>
                    </div>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: "14px",
                      color: "rgba(255, 255, 255, 0.6)",
                    }}
                  >
                    <span>Potential Payout</span>
                    <span style={{ color: "white", fontWeight: "500" }}>
                      {calculatePayout()} STT
                    </span>
                  </div>
                </div>

                <div style={{ display: "flex", gap: "12px" }}>
                  <button
                    onClick={() => handleBetClick("FAVOR")}
                    disabled={betLoading || !address}
                    style={{
                      flex: 1,
                      height: "48px",
                      background: "#00F5D4",
                      color: "#0A0F1E",
                      border: "none",
                      borderRadius: "8px",
                      fontSize: "14px",
                      fontWeight: "700",
                      cursor: betLoading || !address ? "not-allowed" : "pointer",
                      opacity: betLoading || !address ? 0.5 : 1,
                    }}
                  >
                    FAVOR
                  </button>
                  <button
                    onClick={() => handleBetClick("AGAINST")}
                    disabled={betLoading || !address}
                    style={{
                      flex: 1,
                      height: "48px",
                      background: "#FF47A6",
                      color: "white",
                      border: "none",
                      borderRadius: "8px",
                      fontSize: "14px",
                      fontWeight: "700",
                      cursor: betLoading || !address ? "not-allowed" : "pointer",
                      opacity: betLoading || !address ? 0.5 : 1,
                    }}
                  >
                    AGAINST
                  </button>
                </div>

                {betError && (
                  <div style={{ color: "#ff416c", fontSize: "14px", textAlign: "center" }}>
                    {betError}
                  </div>
                )}

                {!address && (
                  <div style={{ color: "rgba(255, 255, 255, 0.6)", fontSize: "14px", textAlign: "center" }}>
                    Connect your wallet to place bets
                  </div>
                )}
              </div>
            )}

            {/* Claim Rewards (only if market is resolved) */}
            {resolution && (
              <ClaimRewards
                marketId={market.marketId}
                marketQuestion={market.question}
                createdAt={market.createdAt}
                resolution={resolution}
                favorTotal={odds.favorTotal}
                againstTotal={odds.againstTotal}
              />
            )}
          </div>

          {/* Row 1 Right - Odds History Chart */}
          <div
            style={{
              padding: "24px",
              borderRadius: "12px",
              background: "rgba(255, 255, 255, 0.03)",
              border: "1px solid rgba(255, 255, 255, 0.1)",
              minHeight: "450px",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "16px",
              }}
            >
              <h3
                style={{
                  fontSize: "14px",
                  fontWeight: "600",
                  color: "rgba(255, 255, 255, 0.5)",
                  margin: 0,
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                }}
              >
                Odds History
              </h3>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  background: "rgba(255, 255, 255, 0.05)",
                  borderRadius: "8px",
                  fontSize: "12px",
                  fontWeight: "500",
                }}
              >
                {(["1D", "7D", "1M", "ALL"] as TimeRange[]).map((range) => (
                  <button
                    key={range}
                    onClick={() => setTimeRange(range)}
                    style={{
                      padding: "6px 12px",
                      borderRadius: "8px",
                      background: timeRange === range ? "rgba(255, 255, 255, 0.1)" : "transparent",
                      color: timeRange === range ? "white" : "rgba(255, 255, 255, 0.5)",
                      border: "none",
                      cursor: "pointer",
                    }}
                  >
                    {range}
                  </button>
                ))}
              </div>
            </div>
            <div style={{ flex: 1, minHeight: "380px" }}>
              <OddsChart history={oddsHistory} />
            </div>
          </div>

          {/* Row 2 Left - Bet Distribution */}
          <div
            style={{
              padding: "24px",
              borderRadius: "12px",
              background: "rgba(255, 255, 255, 0.03)",
              border: "1px solid rgba(255, 255, 255, 0.1)",
              minHeight: "400px",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <h3
              style={{
                fontSize: "14px",
                fontWeight: "600",
                color: "rgba(255, 255, 255, 0.5)",
                margin: "0 0 16px 0",
                textTransform: "uppercase",
                letterSpacing: "0.5px",
              }}
            >
              Bet Distribution
            </h3>
            <div style={{ flex: 1, minHeight: "340px" }}>
              <BetDistributionChart odds={odds} />
            </div>
          </div>

          {/* Row 2 Right - Bet Volume */}
          <div
            style={{
              padding: "24px",
              borderRadius: "12px",
              background: "rgba(255, 255, 255, 0.03)",
              border: "1px solid rgba(255, 255, 255, 0.1)",
              minHeight: "400px",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <h3
              style={{
                fontSize: "14px",
                fontWeight: "600",
                color: "rgba(255, 255, 255, 0.5)",
                margin: "0 0 16px 0",
                textTransform: "uppercase",
                letterSpacing: "0.5px",
              }}
            >
              Bet Volume
            </h3>
            <div style={{ flex: 1, minHeight: "340px" }}>
              <BetVolumeChart bets={bets} />
            </div>
          </div>

          {/* Row 3 - Live Order (Full Width) */}
          <div
            style={{
              gridColumn: "span 2",
              padding: "24px",
              borderRadius: "12px",
              background: "rgba(255, 255, 255, 0.03)",
              border: "1px solid rgba(255, 255, 255, 0.1)",
              minHeight: "350px",
            }}
          >
            <h3
              style={{
                fontSize: "14px",
                fontWeight: "600",
                color: "rgba(255, 255, 255, 0.5)",
                margin: "0 0 16px 0",
                textTransform: "uppercase",
                letterSpacing: "0.5px",
              }}
            >
              Live Order Book
            </h3>
            <div style={{ height: "280px" }}>
              <LiveOrdersChart bets={bets} currentPrice={odds.favorOdds} />
            </div>
          </div>
        </div>

        {/* Recent Bets */}
        <section
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "20px",
            marginTop: "48px",
          }}
        >
          <h2
            style={{
              fontSize: "14px",
              fontWeight: "600",
              color: "rgba(255, 255, 255, 0.5)",
              margin: 0,
              textTransform: "uppercase",
              letterSpacing: "0.5px",
            }}
          >
            Recent Bets
          </h2>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(4, 1fr)",
              gap: "16px",
            }}
          >
            {bets.slice(0, 8).map((bet, index) => (
              <div
                key={index}
                onClick={() => {
                  // Open Somnia Explorer address page to see user's transaction history
                  const explorerUrl = `${process.env.NEXT_PUBLIC_SOMNIA_TESTNET_EXPLORER || 'https://shannon-explorer.somnia.network'}/address/${bet.bettor}`;
                  window.open(explorerUrl, '_blank');
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "16px",
                  borderRadius: "12px",
                  background: "rgba(255, 255, 255, 0.03)",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = "rgba(255, 255, 255, 0.06)";
                  e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.2)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "rgba(255, 255, 255, 0.03)";
                  e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.1)";
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                  <div
                    style={{
                      width: "36px",
                      height: "36px",
                      borderRadius: "50%",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      background: bet.outcome
                        ? "rgba(0, 245, 212, 0.15)"
                        : "rgba(255, 71, 166, 0.15)",
                      color: bet.outcome ? "#00F5D4" : "#FF47A6",
                    }}
                  >
                    <span style={{ fontSize: "16px" }}>
                      {bet.outcome ? "↑" : "↓"}
                    </span>
                  </div>
                  <div>
                    <p
                      style={{
                        fontSize: "14px",
                        fontWeight: "600",
                        color: "white",
                        margin: 0,
                        fontFamily: "monospace",
                      }}
                    >
                      {bet.bettor.slice(0, 6)}...{bet.bettor.slice(-4)}
                    </p>
                    <p
                      style={{
                        fontSize: "11px",
                        color: "rgba(255, 255, 255, 0.4)",
                        margin: "4px 0 0 0",
                      }}
                    >
                      {new Date(bet.timestamp * 1000).toLocaleString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <p
                    style={{
                      fontSize: "13px",
                      fontWeight: "700",
                      color: bet.outcome ? "#00F5D4" : "#FF47A6",
                      margin: 0,
                    }}
                  >
                    {bet.outcome ? "FAVOR" : "AGAINST"}
                  </p>
                  <p style={{ fontSize: "14px", fontWeight: "600", color: "white", margin: "4px 0 0 0" }}>
                    {formatEther(bet.amount)} STT
                  </p>
                </div>
              </div>
            ))}

            {bets.length === 0 && (
              <div
                style={{
                  gridColumn: "1 / -1",
                  padding: "60px",
                  textAlign: "center",
                  color: "rgba(255, 255, 255, 0.5)",
                  background: "rgba(255, 255, 255, 0.02)",
                  borderRadius: "12px",
                  border: "1px solid rgba(255, 255, 255, 0.05)",
                }}
              >
                No bets placed yet. Be the first!
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Confirmation Modal */}
      {showConfirmModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 100,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "rgba(0, 0, 0, 0.7)",
            backdropFilter: "blur(8px)",
          }}
        >
          <div
            style={{
              width: "90%",
              maxWidth: "448px",
              padding: "32px",
              margin: "16px",
              borderRadius: "12px",
              background: "#0A0F1E",
              border: "1px solid rgba(255, 255, 255, 0.1)",
              display: "flex",
              flexDirection: "column",
              gap: "24px",
              boxShadow: "0 8px 32px rgba(0, 0, 0, 0.5)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <h2
                style={{
                  fontSize: "20px",
                  fontWeight: "700",
                  color: "white",
                  margin: 0,
                }}
              >
                Confirm Your Bet
              </h2>
              <button
                onClick={() => {
                  setShowConfirmModal(false);
                  setSelectedOutcome(null);
                }}
                style={{
                  background: "none",
                  border: "none",
                  color: "rgba(255, 255, 255, 0.5)",
                  fontSize: "24px",
                  cursor: "pointer",
                  transition: "color 0.2s",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.color = "white")}
                onMouseLeave={(e) =>
                  (e.currentTarget.style.color = "rgba(255, 255, 255, 0.5)")
                }
              >
                ×
              </button>
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "16px",
                padding: "16px",
                borderRadius: "8px",
                background: "rgba(255, 255, 255, 0.05)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  fontSize: "14px",
                  color: "rgba(255, 255, 255, 0.6)",
                }}
              >
                <span>Outcome</span>
                <span
                  style={{
                    fontWeight: "500",
                    color: selectedOutcome === "FAVOR" ? "#00F5D4" : "#FF47A6",
                  }}
                >
                  {selectedOutcome === "FAVOR" ? "IN FAVOR" : "AGAINST"}
                </span>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  fontSize: "14px",
                  color: "rgba(255, 255, 255, 0.6)",
                }}
              >
                <span>Stake</span>
                <span style={{ fontWeight: "500", color: "white" }}>
                  {amount} STT
                </span>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  fontSize: "14px",
                  color: "rgba(255, 255, 255, 0.6)",
                }}
              >
                <span>Odds</span>
                <span style={{ fontWeight: "500", color: "white" }}>
                  {calculateOdds(selectedOutcome!)}c
                </span>
              </div>
              <div
                style={{
                  width: "100%",
                  height: "1px",
                  background: "rgba(255, 255, 255, 0.1)",
                  margin: "8px 0",
                }}
              />
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  fontSize: "16px",
                  color: "rgba(255, 255, 255, 0.8)",
                }}
              >
                <span>Potential Payout</span>
                <span style={{ fontWeight: "700", color: "white" }}>
                  {calculatePayout()} STT
                </span>
              </div>
            </div>

            <div style={{ display: "flex", gap: "16px" }}>
              <button
                onClick={() => {
                  setShowConfirmModal(false);
                  setSelectedOutcome(null);
                }}
                style={{
                  flex: 1,
                  height: "48px",
                  background: "rgba(255, 255, 255, 0.1)",
                  color: "white",
                  border: "none",
                  borderRadius: "8px",
                  fontSize: "16px",
                  fontWeight: "700",
                  cursor: "pointer",
                  transition: "background 0.2s",
                }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.background =
                    "rgba(255, 255, 255, 0.2)")
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.background =
                    "rgba(255, 255, 255, 0.1)")
                }
              >
                Cancel
              </button>
              <button
                onClick={placeBet}
                style={{
                  flex: 1,
                  height: "48px",
                  background: "linear-gradient(to right, #00F5D4, #FF47A6)",
                  color: "white",
                  border: "none",
                  borderRadius: "8px",
                  fontSize: "16px",
                  fontWeight: "700",
                  cursor: "pointer",
                  transition: "opacity 0.2s",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.opacity = "0.9")}
                onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}
              >
                Confirm on Somnia
              </button>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        @keyframes ping {
          75%,
          100% {
            transform: scale(2);
            opacity: 0;
          }
        }
      `}</style>
    </div>
  );
}
