# Introduction to Somnia Data Streams

Somnia Data Streams is a structured data layer for EVM chains. Somnia Data streams enable developers to build applications that both emit EVM event logs and write data to the Somnia chain without Solidity. This means developers do not need to know Solidity to build applications using Somnia Data Streams.&#x20;

Somnia Data streams allow parsing schema data into contract storage, where developers define a schema (a typed, ordered layout of fields), then publish and subscribe to data that conforms to that schema.

Think of reading data from Streams as an emitted event, but with an SDK: publishers write strongly-typed records; subscribers read them by schema and publisher, and decode to rich objects.

---

## Why Streams?

Traditional approaches each have trade-offs:

- Contract events are great for signaling, but untyped at the app level (you still write your own ABI and decoders across projects). Events are also hard to stitch into reusable data models.<br>
- Custom contract storage is powerful but heavyweight, and you maintain the whole schema logic, CRUD, indexing patterns, and migrations.<br>
- Off-chain DB and proofs are flexible but brittle; either centralized or require extra machinery.<br>
- Oracles are useful for external data, but not a generic modeling layer for app-originated data.<br>

Streams solves this by standardizing:

1. Schemas (the “data ABI”)<br>
2. Publish/Subscribe primitives (SDK, not boilerplate contracts)<br>
3. Deterministic IDs (schemaId, dataId) and provenance (publisher address)<br>

This results in interoperable, verifiable, composable data with minimal app code.

---

## When to Use Streams

Use Streams when you need:

- Typed, shareable data across apps (chat messages, GPS, player stats, telemetry)
- Multiple publishers writing the same kind of record
- A standard decode flow with minimal custom indexing
- You need instant push to clients (Streams also works well with polling; you can add WS if desired)

Avoid Streams if:

- You need complex transactional logic/state machines tightly bound to contract invariants (build a contract)
- You must store large blobs (store off-chain, publish references/URIs in Streams)

---

## Definition of Terms

- **Schema**: a canonical string describing fields in order, e.g.\
  uint64 timestamp, bytes32 roomId, string content, string senderName, address sender\
  The exact string determines a schemaId (hash).<br>
- **Publisher**: The signer that writes data. EOA or Smart Contract that writes data under a schema. Readers trust provenance by address.<br>
- **Subscriber**: reader that fetches all records for a (schemaId, publisher) pair.<br>
- **Data ID (dataId)**: developer-chosen 32-byte key per record (helps with lookups, dedup, pagination). Pick dataIds with predictable structure to enable point lookups or pagination seeds. E.g:
  - Game: toHex('matchId-index', { size: 32 })
  - Chat: toHex('room-timestamp', { size: 32 })
  - GPS: toHex('device-epoch', { size: 32 })<br>
- **Encoder**: converts typed values ⇄ bytes according to the schema.<br>
- **schemaId**: computed from the schema string. Treat it like a contract address for data shape.

#### Data flow&#x20;

```markup
+-------------+        publishData(payload)         +--------------------+
|  Publisher  |  -------------------------------->  | Somnia Streams L1  |
|  (wallet)   |                                     |   (on-chain data)  |
+-------------+                                     +--------------------+
       ^                                                     |
       |                                     getAllPublisherDataForSchema
       |                                                     v
+-------------+                                        +-----------+
| Subscriber  |  <------------------------------------ |  Reader   |
| (frontend)  |                                        | (SDK)     |
+-------------+                                        +-----------+
```

You can have multiple publishers writing under the same schema; subscribers can aggregate them if desired.

---

## The Schema: Your “Data ABI”

A schema is a compact, ordered list of typed fields. The exact string determines the computed `schemaId` Even whitespace and order matter.

Design guidance

- Put stable fields first (e.g., timestamp, entityId, type).
- Prefer fixed-width ints (e.g., uint64 for timestamps).
- Use bytes32 for keys/IDs (room, device, etc.).
- Use string for human-readable info (names, messages), but keep it short for gas efficiency.<br>

---

### Data Writing Patterns

- Single Publisher\
  One server wallet publishes; User Interaces can read the schema using `getByKey` , `getAtIndex` , `getAllPublisherDataForSchema`.<br>
- Multi-Publisher \
  Many devices publish under a shared schema. Your API aggregates across a list of publisher addresses.<br>
- Derived Views\
  Build REST endpoints that query Streams and derive higher-level views (e.g., “latest per room”).

---

## Quickstart in 5 Minutes

You’ll register a schema, publish one message, and read it back — just to feel the flow.

### Install

```bash
npm i @somnia-chain/streams viem
```

### Set up Env

```markup
RPC_URL=https://dream-rpc.somnia.network
PRIVATE_KEY=0xYOUR_FUNDED_PRIVATE_KEY
```

### Define Chain

```typescript
// lib/chain.ts
import { defineChain } from "viem";
export const somniaTestnet = defineChain({
  id: 50312,
  name: "Somnia Testnet",
  network: "somnia-testnet",
  nativeCurrency: { name: "STT", symbol: "STT", decimals: 18 },
  rpcUrls: {
    default: { http: ["https://dream-rpc.somnia.network"] },
    public: { http: ["https://dream-rpc.somnia.network"] },
  },
} as const);
```

### Define Client

```typescript
// lib/clients.ts
import { createPublicClient, createWalletClient, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { somniaTestnet } from "./chain";

const RPC = process.env.RPC_URL as string;
const PK = process.env.PRIVATE_KEY as `0x${string}`;

export const publicClient = createPublicClient({
  chain: somniaTestnet,
  transport: http(RPC),
});
export const walletClient = createWalletClient({
  account: privateKeyToAccount(PK),
  chain: somniaTestnet,
  transport: http(RPC),
});
```

### Schema

```typescript
// lib/schema.ts
export const chatSchema =
  "uint64 timestamp, bytes32 roomId, string content, string senderName, address sender";
```

#### Register Schema (optional but recommended)

<details>

<summary>scripts/register.ts</summary>

```typescript
import "dotenv/config";
import { SDK, zeroBytes32 } from "@somnia-chain/streams";
import { publicClient, walletClient } from "../lib/clients";
import { chatSchema } from "../lib/schema";
import { waitForTransactionReceipt } from "viem/actions";

async function main() {
  const sdk = new SDK({ public: publicClient, wallet: walletClient });
  const id = await sdk.streams.computeSchemaId(chatSchema);
  const exists = await sdk.streams.isSchemaRegistered(id);
  if (!exists) {
    const tx = await sdk.streams.registerSchema(chatSchema, zeroBytes32);
    await waitForTransactionReceipt(publicClient, { hash: tx });
  }
  console.log("schemaId:", id);
}
main();
```

</details>

### Publish (Write)

```typescript
// scripts/publish-one.ts
import "dotenv/config";
import { SDK, SchemaEncoder } from "@somnia-chain/streams";
import { publicClient, walletClient } from "../lib/clients";
import { chatSchema } from "../lib/schema";
import { toHex, type Hex } from "viem";
import { waitForTransactionReceipt } from "viem/actions";

async function main() {
  const sdk = new SDK({ public: publicClient, wallet: walletClient });
  const schemaId = await sdk.streams.computeSchemaId(chatSchema);
  const enc = new SchemaEncoder(chatSchema);

  const payload: Hex = enc.encodeData([
    { name: "timestamp", value: Date.now().toString(), type: "uint64" },
    { name: "roomId", value: toHex("general", { size: 32 }), type: "bytes32" },
    { name: "content", value: "Hello Somnia!", type: "string" },
    { name: "senderName", value: "Alice", type: "string" },
    { name: "sender", value: walletClient.account!.address, type: "address" },
  ]);

  const dataId = toHex(`general-${Date.now()}`, { size: 32 });
  const tx = await sdk.streams.setAndEmitEvents(
    [{ id: dataId, schemaId, data }],
    [{ id: CHAT_EVENT_ID, argumentTopics: topics.slice(1), data: eventData }]
  );

  if (!tx) throw new Error("Failed to setAndEmitEvents");
  await waitForTransactionReceipt(getPublicHttpClient(), { hash: tx });
  return { txHash: tx };
}
main();
```

### &#x20;Read Data

```typescript
// scripts/read-all.ts
import "dotenv/config";
import { SDK } from "@somnia-chain/streams";
import { publicClient } from "../lib/clients";
import { chatSchema } from "../lib/schema";
import { toHex } from "viem";

type Field = { name: string; type: string; value: any };
const val = (f: Field) => f?.value?.value ?? f?.value;

async function main() {
  const sdk = new SDK({ public: publicClient });
  const schemaId = await sdk.streams.computeSchemaId(chatSchema);
  const publisher =
    (process.env.PUBLISHER as `0x${string}`) || "0xYOUR_PUBLISHER_ADDR";

  const rows = (await sdk.streams.getAllPublisherDataForSchema(
    schemaId,
    publisher
  )) as Field[][];
  const want = toHex("general", { size: 32 }).toLowerCase();

  for (const r of rows || []) {
    const ts = Number(val(r[0]));
    const ms = String(ts).length <= 10 ? ts * 1000 : ts;
    if (String(val(r[1])).toLowerCase() !== want) continue;
    console.log({
      time: new Date(ms).toLocaleString(),
      content: String(val(r[2])),
      senderName: String(val(r[3])),
      sender: String(val(r[4])),
    });
  }
}
main();
```

That’s your first end-to-end loop.

---

## FAQs

Q: Do I need to register a schema?\
A: Registration is optional but recommended. You can publish to an unregistered schema (readers just need the exact string to decode). Registration helps discoverability and tooling.

Q: Can I change a schema later?\
A: Changing order or types yields a new schemaId. Plan for versioning (run v1 + v2 together).

Q: How do I page data?\
A: Use structured dataIds, or build a thin index off-chain that records block numbers / tx hashes per record.

Q: How does Streams differ from subgraphs?\
A: Streams defines how you write/read structured records with an SDK. Subgraphs (or other indexers) sit on top to query across many publishers, paginate, and filter efficiently.

Q: How do I handle large payloads?\
A: Store the payload elsewhere (IPFS, Arweave, S3) and put the URI + hash in Streams. Optionally encrypt off-chain.

<br>

---

# Build Your First Schema

Before you can publish or read structured data on the Somnia Network using Somnia Data Streams, you must first define a Schema.\
A schema acts as the blueprint or data contract between your publisher and all subscribers who wish to interpret your data correctly.

In the Somnia Data Streams system, every schema is expressed as a canonical string. A strict, ordered list of fields with Solidity compatible types.

\
For example, a chat application schema:

```solidity
uint64 timestamp, bytes32 roomId, string content, string senderName, address sender
```

This simple definition:

- Establishes how data should be encoded and decoded on-chain.
- Produces a unique schemaId derived from its exact string representation.
- Enables multiple publishers and readers to exchange data consistently, without needing to redeploy contracts or agree on custom ABIs.

Each schema you define becomes a typed, reusable data model, similar to a table definition in a database or an ABI for events, but far simpler. Once created, schemas can be:

- Reused across many applications.
- Extended to create hierarchical data definitions (e.g., “GPS coordinates” → “Vehicle telemetry”).
- Versioned by creating new schemas when structure changes occur.<br>

This tutorial will walk you through building, registering, and validating your first schema step by step.

## Prerequisites

Before continuing, ensure you have the following:

1. Node.js 18+ (with npm or yarn)
2. TypeScript configured in your project
3. `.env.local` file for environment variables

   Add your credentials to .env.local:

   ```markup
   RPC_URL=https://dream-rpc.somnia.network
   PRIVATE_KEY=0xYOUR_FUNDED_PRIVATE_KEY
   ```

4. A Funded Testnet Account. You’ll need an address with test tokens on the Somnia Testnet to register schemas or publish data.<br>

{% hint style="danger" %}
NOTE: The Private Key is only required if connecting a Private Key via a Viem wallet account.\
\
Important: Never expose your private key to a client-side environment. Keep it in server scripts or backend environments only.
{% endhint %}

---

## What You’ll Build

In this tutorial, you will:

- Create a canonical schema string (your “data ABI”)
- Compute the schema ID
- Register your schema on-chain (idempotently)
- Validate your schema with a simple encode/decode test<br>

We’ll use a chat message schema as a running example:

```solidity
uint64 timestamp, bytes32 roomId, string content, string senderName, address sender
```

This schema represents a single chat message, which can be used later to build a full on-chain chat application.

---

## Project Setup

### Install dependencies

```bash
npm i @somnia-chain/streams viem
npm i -D @types/node
```

### Define Chain configuration

```typescript
// src/lib/chain.ts
import { defineChain } from "viem";

export const somniaTestnet = defineChain({
  id: 50312,
  name: "Somnia Testnet",
  network: "somnia-testnet",
  nativeCurrency: { name: "STT", symbol: "STT", decimals: 18 },
  rpcUrls: {
    default: { http: ["https://dream-rpc.somnia.network"] },
    public: { http: ["https://dream-rpc.somnia.network"] },
  },
});
```

### Set up your clients

```typescript
// src/lib/clients.ts
import { createPublicClient, createWalletClient, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { somniaTestnet } from "./chain";

function need(key: "RPC_URL" | "PRIVATE_KEY") {
  const v = process.env[key];
  if (!v) throw new Error(`Missing ${key} in .env.local`);
  return v;
}

export const publicClient = createPublicClient({
  chain: somniaTestnet,
  transport: http(need("RPC_URL")),
});

export const walletClient = createWalletClient({
  account: privateKeyToAccount(need("PRIVATE_KEY") as `0x${string}`),
  chain: somniaTestnet,
  transport: http(need("RPC_URL")),
});
```

---

## Define the Schema String

```typescript
// src/lib/chatSchema.ts
export const chatSchema =
  "uint64 timestamp, bytes32 roomId, string content, string senderName, address sender";
```

Field order matters, and ensure to always use Solidity-compatible types. It is important to keep the `string` fields short to minimize gas. Note that changing type or order creates a new schema ID.<br>

---

## Compute the schemaId

```typescript
// scripts/compute-schema-id.ts
import "dotenv/config";
import { SDK } from "@somnia-chain/streams";
import { publicClient } from "../src/lib/clients";
import { chatSchema } from "../src/lib/chatSchema";

async function main() {
  const sdk = new SDK({ public: publicClient });
  const id = await sdk.streams.computeSchemaId(chatSchema);
  console.log("Schema ID:", id);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
```

The SDK computes a unique hash of the schema string. This `schemaId` is your permanent identifier. Anyone using the same schema string will derive the same ID _\[confirm with Vincent for correctness]_.<br>

---

## Register the Schema

Registration makes your schema discoverable and reusable by others. _\[confirm with Vincent for correctness]_.

```typescript
// scripts/register-schema.ts
import "dotenv/config";
import { SDK, zeroBytes32 } from "@somnia-chain/streams";
import { publicClient, walletClient } from "../src/lib/clients";
import { chatSchema } from "../src/lib/chatSchema";
import { waitForTransactionReceipt } from "viem/actions";

async function main() {
  const sdk = new SDK({ public: publicClient, wallet: walletClient });
  const id = await sdk.streams.computeSchemaId(chatSchema);

  const isRegistered = await sdk.streams.isSchemaRegistered(id);
  if (isRegistered) {
    console.log("Schema already registered.");
    return;
  }

  const txHash = await sdk.streams.registerDataSchemas({
    schemaName: "chat",
    schema: chatSchema,
  });
  console.log("Register tx:", txHash);

  const receipt = await waitForTransactionReceipt(publicClient, {
    hash: txHash,
  });
  console.log("Registered in block:", receipt.blockNumber);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
```

`isSchemaRegistered()` checks chain state. `registerSchema()` publishes the schema definition to Streams. Thus, the transaction is idempotent, meaning that it is safe to re-run.

---

## Encode and Decode a Sample Payload

Test your schema locally before publishing any data.

```typescript
// scripts/encode-decode.ts
import "dotenv/config";
import { SchemaEncoder } from "@somnia-chain/streams";
import { toHex, type Hex } from "viem";
import { chatSchema } from "../src/lib/chatSchema";

const encoder = new SchemaEncoder(chatSchema);

const encodedData: Hex = encoder.encodeData([
  { name: "timestamp", value: Date.now().toString(), type: "uint64" },
  { name: "roomId", value: toHex("general", { size: 32 }), type: "bytes32" },
  { name: "content", value: "Hello Somnia!", type: "string" },
  { name: "senderName", value: "Victory", type: "string" },
  {
    name: "sender",
    value: "0x0000000000000000000000000000000000000001",
    type: "address",
  },
]);

console.log("Encoded:", encodedData);
console.log("Decoded:", encoder.decodeData(encodedData));
```

`encodeData()` serializes the payload according to the schema definition. `decodeData()` restores readable field values from the encoded hex. This step ensures your schema fields align correctly.

---

## Conclusion

You’ve just built and registered your first schema on Somnia Data Streams.

Your schema now acts as a public data contract between any publisher and subscriber that wants to communicate using this structure.<br>

---

# Understanding Schemas, Schema IDs, Data IDs, and Publisher

Somnia Data Streams uses a schema-driven architecture to store and manage blockchain data. Every piece of information stored on the network, whether it’s a chat message, leaderboard score, or todo item, follows a structured schema, is identified by a Schema ID, written with a Data ID, and associated with a Publisher.

In this guide, you’ll learn the difference between Schemas and Schema IDs, how Data IDs uniquely identify records, and how Publishers own and manage their data streams.

- Schemas define the structure of your data.
- Data IDs uniquely identify individual records.
- Publisher determines who owns or controls the data stream.

By the end, you’ll understand how to organize, reference, and manage your application’s data on Somnia.

## What Are Schemas?

A Schema defines the structure and types of the data you want to store onchain. It’s like a blueprint for how your application’s data is encoded, stored, and decoded. A Schema ID, on the other hand, is a unique deterministic hash computed from that schema definition.

When you register or compute a schema, the SDK automatically generates a unique hash (Schema ID) that permanently represents that schema definition.

A schema describes the structure of your data, much like a table in a relational database defines its columns.

#### Example: Defining a Schema

```typescript
const userSchema = `
  uint64 timestamp,
  string username,
  string bio,
  address owner
`;
```

This schema tells the Somnia Data Streams system how your data is structured and typed.&#x20;

## Schema ID: The Unique Identifier

A Schema ID is derived from your schema using a hashing algorithm. It uniquely represents this structure onchain, ensuring consistency and integrity. You can compute its Schema ID before even deploying it onchain.

```typescript
import { SDK } from "@somnia-chain/streams";
import { getSdk } from "./clients";

const sdk = getSdk();
const schemaId = await sdk.streams.computeSchemaId(userSchema);

console.log("Computed Schema ID:", schemaId);
```

Example Output:

```bash
Computed Schema ID: 0x5e4bce54a39b42b5b8a235b5d9e27e7031e39b65d7a42a6e0ac5e8b2c79e17b0

```

{% hint style="danger" %}
This hash (schemaId) uniquely identifies the schema onchain. If you change even one character in the schema definition, the Schema ID will change.
{% endhint %}

The Schema ID is the hash that ensures the same structure is used everywhere, preventing mismatched or corrupted data.

## Registering a Schema

To make the schema usable onchain, it has to be registered by calling the `registerDataSchemas()` method. This ensures other nodes and apps can decode your data correctly:

```typescript
import { zeroBytes32 } from "@somnia-chain/streams";

const ignoreExistingSchemas = true;
await sdk.streams.registerDataSchemas(
  [{ schemaName: "MySchema", schema: userSchema, parentSchemaId: zeroBytes32 }],
  ignoreExistingSchemas
);
```

`id` is a string. human human-readable identifier`ignoreExistingSchemas` is for telling the SDK not to worry about already registered schemas.\
Once registered, any publisher can use this Schema ID to store or retrieve data encoded according to this structure. The schema defines structure. The Schema ID becomes its permanent onchain reference.

| Concept   | Database Equivalent | Description                                |
| --------- | ------------------- | ------------------------------------------ |
| Schema    | Table Definition    | Defines data fields and types              |
| Schema ID | Table Hash          | Uniquely identifies that schema definition |

For instance:

`Schema  → CREATE TABLE Users (id INT, name TEXT)`

`Schema ID → 0x9f3a...a7c (hash of the above definition)`

## What Are Data IDs?

Every record written to Somnia (e.g., a single message, transaction, or post) must have a Data ID, a unique key representing that entry. It uniquely identifies a specific record (or row). The Data ID ensures that:

- Each entry can be updated or replaced deterministically.
- Developers can reference or fetch a specific record by key.
- Duplicate writes can be prevented.

#### Example: Creating a Data ID

A Data ID can be created by hashing a string, typically by combining context and timestamp.

```typescript
import { toHex } from "viem";

const dataId = toHex(`username-${Date.now()}`, { size: 32 });
console.log("Data ID:", dataId);
```

Example Output:

```bash
Data ID: 0x757365726e616d652d31373239303239323435
```

You can now use this ID to publish structured data to the blockchain. A Data ID ensures every record written is unique and can be referenced or updated deterministically.

#### Example: Writing Data with a Schema and Data ID

```typescript
import { SchemaEncoder } from "@somnia-chain/streams";

const encoder = new SchemaEncoder(userSchema);
const encodedData = encoder.encodeData([
  { name: "timestamp", value: Date.now().toString(), type: "uint64" },
  { name: "username", value: "Victory", type: "string" },
  { name: "bio", value: "Blockchain Developer", type: "string" },
  { name: "owner", value: "0xYourWalletAddress", type: "address" },
]);

await sdk.streams.set([{ id: dataId, schemaId, data: encodedData }]);
```

Think of a Data ID like a primary key in a SQL table.

| Data ID (Primary Key) | username | bio                  |
| --------------------- | -------- | -------------------- |
| 0x1234abcd...         | Emmanuel | Blockchain Developer |

If you write another record with the same Data ID, it updates the existing entry rather than duplicating it, thereby maintaining data integrity. `schemaId` defines how to encode/decode the data, and `dataId` identifies which record this is. The data itself is encoded and written to the blockchain

## What Are Publishers?

A Publisher is any wallet address that sends data to Somnia Streams. Each publisher maintains its own isolated namespace for all schema-based data it writes. This means:

- Data from two different publishers never conflict.
- Apps can filter or query data from a specific publisher.
- Publishers serve as the data owners for all records they create.

#### Example: Getting a Publisher Address

If you’re using a connected wallet, your publisher is automatically derived using the `createWalletClient` from viem:

```typescript
const {
    ...
    createWalletClient,
} = require("viem");

const { privateKeyToAccount } = require("viem/accounts");

// Create wallet client
const walletClient = createWalletClient({
    account: privateKeyToAccount(process.env.PRIVATE_KEY),
    chain: dreamChain,
    transport: http(dreamChain.rpcUrls.default.http[0]),
});

// Initialize SDK
const sdk = new SDK({
    ...
    wallet: walletClient,
});

const encodedData = schemaEncoder.encodeData([
       ...
    { name: "sender", value: wallet.account.address, type: "address" },
]);
```

Where `publisher = wallet.account.address`&#x20;

When reading data, you can specify which publisher’s records to fetch:

```typescript
const messages = await sdk.streams.getAllPublisherDataForSchema(
  schemaId,
  publisherAddress
);
```

Example Output:

```bash
[
  { timestamp: 1729302920, username: "Victory", bio: "Blockchain Developer" }
]
```

This retrieves all data published under that schema by that particular address.

Think of Publishers like individual database owners. Each one maintains their own “tables” (schemas) and “records” (data entries) under their unique namespace.

| Publisher (Wallet) | Schema ID | Data ID | Description      |
| ------------------ | --------- | ------- | ---------------- |
| 0x123...abc        | Schema A  | Data 1  | Paul’s todos     |
| 0x789...def        | Schema A  | Data 2  | Emmanuel’s todos |

## Putting It All Together

When you publish data on Somnia, three identifiers always work together:

| Concept   | Role                   | Example         |
| --------- | ---------------------- | --------------- |
| Schema ID | Identifies schema hash | 0x5e4bce54...   |
| Data ID   | Identifies record      | 0x75736572...   |
| Publisher | Identifies sender      | 0x3dC360e038... |

These three make your data verifiable, queryable, and uniquely name-spaced across the blockchain. These form the foundation of the Somnia Data Streams architecture:

- The Schema tells the system what kind of data this is.
- The Schema ID ensures it’s stored consistently across the network.
- The Data ID identifies which record this is.
- The Publisher records who wrote it.

## Example Use Case: Chat Messages

Here’s how they interact in a real-world scenario, a decentralized chat room.

### Step 1: Define Schema

```typescript
const chatSchema = `
  uint64 timestamp,
  bytes32 roomId,
  string content,
  string senderName,
  address sender
`;
```

### Step 2: Compute Schema ID

```typescript
const schemaId = await sdk.streams.computeSchemaId(chatSchema);
```

### Step 3: Generate Data ID for each message

```typescript
const dataId = toHex(`${roomName}-${Date.now()}`, { size: 32 });
```

### Step 4: Publish Message

```typescript
const encoded = encoder.encodeData([
  { name: "timestamp", value: Date.now().toString(), type: "uint64" },
  { name: "roomId", value: toHex(roomName, { size: 32 }), type: "bytes32" },
  { name: "content", value: "Hello world!", type: "string" },
  { name: "senderName", value: "Victory", type: "string" },
  { name: "sender", value: publisherAddress, type: "address" },
]);

await sdk.streams.set([{ id: dataId, schemaId, data: encoded }]);
```

Now each message:

- Conforms to a schema
- Is identified by a Schema ID
- Is stored under a unique Data ID
- Is published by a specific Publisher

### Common Pitfalls

| Mistake                       | Description                        | Fix                                    |
| ----------------------------- | ---------------------------------- | -------------------------------------- |
| Reusing Data IDs incorrectly  | Causes overwrites of older records | Use unique IDs like title-timestamp    |
| Forgetting to register schema | Data won’t decode properly         | Always call registerDataSchemas() once |
| Mixing publisher data         | Leads to incomplete reads          | Query by the correct publisher address |

### Conclusion

Now that you understand Schemas, Data IDs, and Publishers, you’re ready to build your own data model for decentralized apps and query live data across multiple publishers

<br>
