# Seize

Seize the Future

**Seize** is a decentralized prediction market platform built on Somnia Testnet that allows users to create markets, place bets on outcomes, and earn rewards when they predict correctly. The platform combines on-chain escrow contracts with Somnia Data Streams (SDS) for real-time market data and transparent record-keeping.

**Live Demo:** [Live Link](https://seize-my25rqfvm-akshat-mauryas-projects.vercel.app/)
**Built for:** Somnia Hackathon 2025

---

## What is Somnia?

[Somnia](https://somnia.network) is a high-performance EVM-compatible Layer 1 blockchain designed for real-time applications. It offers:

- **Sub-second finality** - Transactions confirm in milliseconds
- **High throughput** - Capable of handling 400,000+ TPS
- **Low costs** - Minimal gas fees for transactions
- **EVM Compatible** - Deploy existing Solidity contracts seamlessly

### Somnia Data Streams (SDS)

Somnia Data Streams is a powerful on-chain data layer that enables:

1. **Structured Data Storage** - Store typed, schema-validated data on-chain
2. **Multi-Publisher Architecture** - Multiple addresses can publish data under the same schema
3. **Real-time Subscriptions** - WebSocket-based live updates when data changes
4. **Schema Registry** - Define and register custom data schemas for your application
5. **Event System** - Emit and subscribe to custom events for reactive applications

---

## Getting Started with Somnia Data Streams

### Installation

```bash
npm install @somnia-chain/streams viem
```

### Initialize the SDK

```typescript
// src/lib/somnia-client.ts
import { SDK } from "@somnia-chain/streams";
import { createPublicClient, createWalletClient, http } from "viem";

const RPC_URL = "https://dream-rpc.somnia.network";

export function getPublicClient() {
  return createPublicClient({
    chain: somniaTestnet,
    transport: http(RPC_URL),
  });
}

export function getSomniaSDK(walletClient?: any) {
  return new SDK({
    public: getPublicClient(),
    wallet: walletClient,
  });
}
```

### Define Schemas

```typescript
// Define a schema string with field names and types
const marketSchema =
  "bytes32 marketId, string question, string category, uint64 deadline, address creator, uint64 createdAt, bool resolved";

// Compute the schema ID
const schemaId = await sdk.streams.computeSchemaId(marketSchema);
```

### Register & Write Data

```typescript
// Register the schema (one-time)
await sdk.streams.registerDataSchemas(
  [{ schemaName: "market", schema: marketSchema, parentSchemaId: zeroBytes32 }],
  true
);

// Encode data using SchemaEncoder
const encoder = new SchemaEncoder(marketSchema);
const data = encoder.encodeData([
  { name: "marketId", value: marketId, type: "bytes32" },
  { name: "question", value: "Will BTC hit $100k?", type: "string" },
  // ... more fields
]);

// Write to the stream
await sdk.streams.set([{ id: recordId, schemaId, data }]);
```

### Read Data

```typescript
// Get all data from a publisher for a schema
const rows = await sdk.streams.getAllPublisherDataForSchema(
  schemaId,
  publisherAddress
);
```

---

## How Seize Uses Somnia Data Streams

Seize leverages SDS as its primary data layer for market metadata, bet records, and resolutions while using an escrow smart contract for secure fund management.

### Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         SEIZE PLATFORM                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌──────────────────┐         ┌──────────────────────────────┐  │
│  │  Smart Contract  │         │   Somnia Data Streams        │  │
│  │  (MarketEscrow)  │         │                              │  │
│  │                  │         │  - Market Metadata           │  │
│  │  - Hold Funds    │         │  - Bet History               │  │
│  │  - Distribute    │         │  - Resolution Records        │  │
│  │    Winnings      │         │  - Real-time Updates         │  │
│  │  - Collect Fees  │         │                              │  │
│  └──────────────────┘         └──────────────────────────────┘  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Data Schemas Used

**`src/lib/schemas.ts`**

```typescript
// Market Schema - Defines prediction market metadata
export const marketSchema =
  "bytes32 marketId, string question, string category, uint64 deadline, address creator, uint64 createdAt, bool resolved";

// Bet Schema - Individual user bets (multi-publisher)
export const betSchema =
  "bytes32 marketId, address bettor, bool outcome, uint256 amount, uint64 timestamp";

// Resolution Schema - Final outcome determination
export const resolutionSchema =
  "bytes32 marketId, bool winningOutcome, uint64 resolvedAt, address resolver, string evidence";
```

### Creating a Market

When a user creates a prediction market, we write the metadata to SDS:

**`src/pages/index.tsx`** (Market Creation)

```typescript
const handleCreateMarket = async () => {
  const sdk = getSomniaSDK(walletClient);
  const schemaId = await sdk.streams.computeSchemaId(marketSchema);

  // Generate unique market ID
  const marketId = keccak256(toHex(`${question}-${Date.now()}`));

  // Encode market data
  const encoder = new SchemaEncoder(marketSchema);
  const data = encoder.encodeData([
    { name: "marketId", value: marketId, type: "bytes32" },
    { name: "question", value: question, type: "string" },
    { name: "category", value: category, type: "string" },
    { name: "deadline", value: deadline.toString(), type: "uint64" },
    { name: "creator", value: address, type: "address" },
    {
      name: "createdAt",
      value: Math.floor(Date.now() / 1000).toString(),
      type: "uint64",
    },
    { name: "resolved", value: false, type: "bool" },
  ]);

  // Write to Somnia Streams
  await sdk.streams.set([{ id: marketId, schemaId, data }]);
};
```

### Placing Bets

Bets are recorded in both the escrow contract (for funds) and SDS (for history):

**`src/pages/market/[id].tsx`** (Bet Placement)

```typescript
const handlePlaceBet = async (outcome: "FAVOR" | "AGAINST") => {
  // Step 1: Send funds to escrow contract
  const onChainMarketId = generateMarketId(market.question, market.createdAt);
  const escrowTxHash = await escrowPlaceBet(
    walletClient,
    onChainMarketId,
    outcome === "FAVOR",
    amount
  );
  await waitForTransactionReceipt(getPublicClient(), { hash: escrowTxHash });

  // Step 2: Record bet in Somnia Streams for history/display
  const sdk = getSomniaSDK(walletClient);
  const betSchemaId = await sdk.streams.computeSchemaId(betSchema);

  const encoder = new SchemaEncoder(betSchema);
  const betData = encoder.encodeData([
    { name: "marketId", value: market.id, type: "bytes32" },
    { name: "bettor", value: address, type: "address" },
    { name: "outcome", value: outcome === "FAVOR", type: "bool" },
    { name: "amount", value: parseEther(amount).toString(), type: "uint256" },
    {
      name: "timestamp",
      value: Math.floor(Date.now() / 1000).toString(),
      type: "uint64",
    },
  ]);

  await sdk.streams.set([{ id: betId, schemaId: betSchemaId, data: betData }]);
};
```

### Real-Time Odds with WebSocket Subscriptions

**`src/hooks/useMarketWebSocket.ts`**

```typescript
import { getSomniaSDK, getSomniaWebSocketSDK } from "@/lib/somnia-client";
import { betSchema, BET_PLACED_EVENT_ID } from "@/lib/schemas";

export function useMarketWebSocket({ marketId, enabled = true }) {
  const [odds, setOdds] = useState({ favorOdds: 50, againstOdds: 50 });

  const setupSubscription = async () => {
    const wsSDK = getSomniaWebSocketSDK();

    // Subscribe to BetPlaced events for real-time updates
    const result = await wsSDK.streams.subscribe({
      somniaStreamsEventId: BET_PLACED_EVENT_ID,
      ethCalls: [],
      onData: (data) => {
        console.log("Real-time bet event received:", data);
        loadBets(); // Refresh odds when new bet is placed
      },
      onlyPushChanges: true,
    });
  };

  // Calculate odds from all bets
  const loadBets = async () => {
    const sdk = getSomniaSDK();
    const betSchemaId = await sdk.streams.computeSchemaId(betSchema);

    // Fetch bets from all known publishers
    for (const publisher of betPublishers) {
      const rows = await sdk.streams.getAllPublisherDataForSchema(
        betSchemaId,
        publisher
      );
      // Aggregate FAVOR vs AGAINST amounts to calculate odds
    }
  };

  return { odds, refresh: loadBets };
}
```

### Fetching Bet History

**`src/hooks/useBetHistory.ts`**

```typescript
export function useBetHistory(marketId: string) {
  const [bets, setBets] = useState<BetRecord[]>([]);

  const loadBets = async () => {
    const sdk = getSomniaSDK();
    const betSchemaId = await sdk.streams.computeSchemaId(betSchema);

    // Get bets from all publishers
    const betPublishers = JSON.parse(
      localStorage.getItem("betPublishers") || "[]"
    );

    for (const publisher of betPublishers) {
      const rows = await sdk.streams.getAllPublisherDataForSchema(
        betSchemaId,
        publisher
      );

      rows.forEach((row) => {
        const betMarketId = String(extractValue(row[0]));
        if (betMarketId === marketId) {
          allBets.push({
            bettor: String(extractValue(row[1])),
            outcome: Boolean(extractValue(row[2])),
            amount: BigInt(extractValue(row[3])),
            timestamp: Number(extractValue(row[4])),
          });
        }
      });
    }

    setBets(allBets.sort((a, b) => b.timestamp - a.timestamp));
  };

  return { bets, loading, refresh: loadBets };
}
```

---

## Why Somnia Data Streams is Perfect for Prediction Markets

### 1. Multi-Publisher Architecture

In a prediction market, every user who places a bet becomes a data publisher. SDS natively supports this pattern - each bettor writes their bet under the same schema, and the platform aggregates data from all publishers.

```typescript
// Each user publishes their own bets
// Platform reads from ALL publishers to show complete market state
for (const publisher of allBettors) {
  const bets = await sdk.streams.getAllPublisherDataForSchema(
    betSchemaId,
    publisher
  );
}
```

### 2. Schema Validation

All data is validated against predefined schemas, ensuring consistency:

```typescript
// This schema guarantees every bet has the required fields
const betSchema =
  "bytes32 marketId, address bettor, bool outcome, uint256 amount, uint64 timestamp";
```

### 3. Real-Time Updates

WebSocket subscriptions enable live odds updates without polling:

```typescript
await sdk.streams.subscribe({
  somniaStreamsEventId: BET_PLACED_EVENT_ID,
  onData: () => refreshOdds(),
});
```

### 4. Cost Efficiency

Storing market metadata and bet records on SDS is significantly cheaper than storing equivalent data in smart contract storage, while still being on-chain and verifiable.

### 5. Separation of Concerns

- **Smart Contract**: Handles only what requires trust - holding funds and distributing winnings
- **Data Streams**: Handles metadata, history, and real-time updates

This architecture reduces contract complexity and gas costs while maintaining full transparency.

---

## Project Stats & Deployment Info

| Item                | Value                                                                                                                                  |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| **Network**         | Somnia Testnet                                                                                                                         |
| **Chain ID**        | 50312                                                                                                                                  |
| **Escrow Contract** | [`0xd0da1a000c2c65809ee79b6e0a4bec01a943e8c8`](https://somnia-devnet.socialscan.io/address/0xd0da1a000c2c65809ee79b6e0a4bec01a943e8c8) |
| **Explorer**        | https://shannon-explorer.somnia.network/                                                                                               |
| **RPC URL**         | https://dream-rpc.somnia.network                                                                                                       |
| **Native Token**    | STT (Somnia Test Token)                                                                                                                |

### Fee Structure

| Fee Type     | Percentage |
| ------------ | ---------- |
| Platform Fee | 1%         |
| Resolver Fee | 1%         |
| **Total**    | **2%**     |

### Tech Stack

- **Frontend**: Next.js 15, React 18, TypeScript
- **Blockchain**: Somnia Testnet (EVM)
- **Data Layer**: Somnia Data Streams SDK
- **Wallet**: RainbowKit + wagmi
- **Smart Contracts**: Solidity 0.8.20

---

## Running Locally

```bash
# Clone the repository
git clone https://github.com/akshatmaurya25/seize.git
cd seize

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local
# Add your RPC URL and other config

# Run development server
npm run dev
```

---

## File Structure

```
src/
├── components/
│   ├── MarketCard.tsx        # Market display card
│   ├── ResolveMarket.tsx     # Resolution modal
│   ├── ClaimRewards.tsx      # Claim winnings UI
│   └── LiveOrdersChart.tsx   # Real-time order book
├── hooks/
│   ├── useBetHistory.ts      # Fetch bet records from SDS
│   ├── useMarketWebSocket.ts # Real-time odds subscription
│   ├── useOddsHistory.ts     # Historical odds tracking
│   └── useResolution.ts      # Market resolution status
├── lib/
│   ├── schemas.ts            # SDS data schemas
│   ├── somnia-client.ts      # SDK initialization
│   ├── escrow-client.ts      # Smart contract interactions
│   └── market-utils.ts       # Utility functions
├── pages/
│   ├── index.tsx             # Home + market creation
│   └── market/[id].tsx       # Individual market page
└── contracts/
    └── MarketEscrow.sol      # Escrow smart contract
```

---

## Thanks for reading hehe

At the end I only want to tell you that at the end -> SHIPPING MATTERS, whatever you build just ship it. Tell people about it no matter what, You will win eventually. Good luck!

With Love - Akshat 💖
