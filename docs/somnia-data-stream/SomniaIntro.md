# Somnia Data Streams

Read, write, and react to structured data or events broadcast on-chain. With a sharp focus on reusability and composability, applications can interoperate and coalesce around commonly agreed-upon data structures that are built around the native reactivity offered by the protocol suite.

### Jump right in

<table data-view="cards"><thead><tr><th></th><th></th><th></th><th data-hidden data-card-cover data-type="files"></th><th data-hidden></th><th data-hidden data-card-target data-type="content-ref"></th></tr></thead><tbody><tr><td><h4><i class="fa-bolt">:bolt:</i></h4></td><td><strong>Quickstart</strong></td><td>Create your first site</td><td></td><td></td><td><a href="getting-started/quickstart">quickstart</a></td></tr><tr><td><h4><i class="fa-leaf">:leaf:</i></h4></td><td><strong>Editor basics</strong></td><td>Learn the basics of GitBook</td><td></td><td></td><td><a href="https://github.com/GitbookIO/gitbook-templates/blob/main/product-docs/broken-reference/README.md">https://github.com/GitbookIO/gitbook-templates/blob/main/product-docs/broken-reference/README.md</a></td></tr><tr><td><h4><i class="fa-globe-pointer">:globe-pointer:</i></h4></td><td><strong>Publish your docs</strong></td><td>Share your docs online</td><td></td><td></td><td><a href="getting-started/publish-your-docs">publish-your-docs</a></td></tr></tbody></table>

---

# Quickstart (Data Write and Read)

## Pre-requisites

A typescript environment with [`viem`](https://viem.sh/) and [`@somnia-chain/streams`](https://www.npmjs.com/package/@somnia-chain/streams) installed

## Steps

### 1. Define your schema as a string and plug it into the schema encoder

```typescript
import { SDK, zeroBytes32, SchemaEncoder } from "@somnia-chain/streams";

const gpsSchema = `uint64 timestamp, int32 latitude, int32 longitude, int32 altitude, uint32 accuracy, bytes32 entityId, uint256 nonce`;
const schemaEncoder = new SchemaEncoder(gpsSchema);
```

`schemaEncoder` can now be used to encode data for broadcast and also decode data when reading it from Somnia Data Stream SDK.

### 2. Compute your unique schema identifier from the schema

<pre class="language-typescript"><code class="lang-typescript"><strong>const sdk = new SDK({
</strong>    public: getPublicClient(),
    wallet: getWalletClient(),
})
const schemaId = await sdk.streams.computeSchemaId(gpsSchema)
console.log(`Schema ID ${schemaId}`)
</code></pre>

All data broadcast with the Somnia Data Stream SDK write mechanism must be linked to a schema ID so that we know how to decode the data on read.

### 3. Encode the data you want to store that is compatible with the schema

```typescript
const encodedData: Hex = schemaEncoder.encodeData([
  { name: "timestamp", value: Date.now().toString(), type: "uint64" },
  { name: "latitude", value: "51509865", type: "int32" },
  { name: "longitude", value: "-0118092", type: "int32" },
  { name: "altitude", value: "0", type: "int32" },
  { name: "accuracy", value: "0", type: "uint32" },
  { name: "entityId", value: zeroBytes32, type: "bytes32" }, // object providing GPS data
  { name: "nonce", value: "0", type: "uint256" },
]);
```

The value returned is a raw hex encoded bytes value that can be broadcast on-chain via the Somnia Data Stream SDK.&#x20;

### 4. Publish data (with our without a public schema)

```typescript
const publishTxHash = await sdk.streams.set([
  {
    id: toHex("london", { size: 32 }),
    schemaId: computedGpsSchemaId,
    data: encodedData,
  },
]);
```

`set` has the following parameter `dataStreams` which is a list of data points being written to chain\
\
`dataStreams` has the `DataStream[]` type:

```typescript
type Hex = `0x{string}`;
type DataStream = {
  id: Hex; // Unique data key for the publisher
  schemaId: Hex; // Computed from the raw schema string
  data: Hex; // From step 3, raw bytes data formated as a hex string
};
```

### 5. Direct data read without reactivity

```typescript
const data = await sdk.streams.getByKey(
  computedGpsSchemaId,
  publisherWalletAddress,
  dataKey
);
```

This last step shows how you request data from Somnia data streams filtering on:

1. Schema ID
2. Address of the account that wrote the data to chain
   1. This could be an EOA or another smart contract

The response from `getByKey` will be the data published but decoded for the specified schema.&#x20;

Note: where the schema ID is associated with a public data schema that has been registered on-chain, the SDK will automatically decode the raw data published on-chain and return that decoded data removing the need for the decoder. If the schema is not public, the schema decoder will be required outside of the SDK and you will instead get raw bytes from the chain. Example:

```typescript
if (data) {
  schemaEncoder.decode(data);
}
```

Further filters can be applied client side to the data in order to filter for specifics within the data. GitBook also allows you to set up a bi-directional sync with an existing repository on GitHub or GitLab. Setting up Git Sync allows you and your team to write content in GitBook or in code, and never have to worry about your content becoming out of sync.

---

# Somnia Data vs Event Streams

### tl;dr

- Data Streams: Raw bytes calldata written to chain with contextual information on how to parse the data using a public or private `data schema`
- Event Streams: [EVM logs](https://docs.chainstack.com/docs/ethereum-logs-tutorial-series-logs-and-filters) emitted by the Somnia Streams protocol. Protocol users register and `event schema` that can be referenced they want to emit an event that others can `subscribe` to with Somnia streams reactivity

Both data and event streams can be done without knowing Solidity and without deploying any smart contracts

### Typescript SDK interface

```typescript
/**
 * @param somniaStreamsEventId The identifier of a registered event schema within Somnia streams protocol or null if using a custom event source
 * @param ethCalls Fixed set of ETH calls that must be executed before onData callback is triggered. Multicall3 is recommended. Can be an empty array
 * @param context Event sourced selectors to be added to the data field of ETH calls, possible values: topic0, topic1, topic2, topic3, topic4, data and address
 * @param onData Callback for a successful reactivity notification
 * @param onError Callback for a failed attempt
 * @param eventContractSource Alternative contract event source (any on somnia) that will be emitting the logs specified by topicOverrides
 * @param topicOverrides Optional when using Somnia streams as an event source but mandatory when using a different event source
 * @param onlyPushChanges Whether the data should be pushed to the subscriber only if eth_call results are different from the previous
 */
export type SubscriptionInitParams = {
  somniaStreamsEventId?: string;
  ethCalls: EthCall[];
  context?: string;
  onData: (data: any) => void;
  onError?: (error: Error) => void;
  eventContractSource?: Address;
  topicOverrides?: Hex[];
  onlyPushChanges: boolean;
};

export interface StreamsInterface {
  // Write
  set(d: DataStream[]): Promise<Hex | null>;
  emitEvents(e: EventStream[]): Promise<Hex | Error | null>;
  setAndEmitEvents(
    d: DataStream[],
    e: EventStream[]
  ): Promise<Hex | Error | null>;

  // Manage
  registerDataSchemas(
    registrations: DataSchemaRegistration[]
  ): Promise<Hex | Error | null>;
  registerEventSchemas(
    ids: string[],
    schemas: EventSchema[]
  ): Promise<Hex | Error | null>;
  manageEventEmittersForRegisteredStreamsEvent(
    streamsEventId: string,
    emitter: Address,
    isEmitter: boolean
  ): Promise<Hex | Error | null>;

  // Read
  getByKey(
    schemaId: SchemaID,
    publisher: Address,
    key: Hex
  ): Promise<Hex[] | SchemaDecodedItem[][] | null>;
  getAtIndex(
    schemaId: SchemaID,
    publisher: Address,
    idx: bigint
  ): Promise<Hex[] | SchemaDecodedItem[][] | null>;
  getBetweenRange(
    schemaId: SchemaID,
    publisher: Address,
    startIndex: bigint,
    endIndex: bigint
  ): Promise<Hex[] | SchemaDecodedItem[][] | Error | null>;
  getAllPublisherDataForSchema(
    schemaReference: SchemaReference,
    publisher: Address
  ): Promise<Hex[] | SchemaDecodedItem[][] | null>;
  getLastPublishedDataForSchema(
    schemaId: SchemaID,
    publisher: Address
  ): Promise<Hex[] | SchemaDecodedItem[][] | null>;
  totalPublisherDataForSchema(
    schemaId: SchemaID,
    publisher: Address
  ): Promise<bigint | null>;
  isDataSchemaRegistered(schemaId: SchemaID): Promise<boolean | null>;
  computeSchemaId(schema: string): Promise<Hex | null>;
  parentSchemaId(schemaId: SchemaID): Promise<Hex | null>;
  schemaIdToId(schemaId: SchemaID): Promise<string | null>;
  idToSchemaId(id: string): Promise<Hex | null>;
  getAllSchemas(): Promise<string[] | null>;
  getEventSchemasById(ids: string[]): Promise<EventSchema[] | null>;

  // Helper
  deserialiseRawData(
    rawData: Hex[],
    parentSchemaId: Hex,
    schemaLookup: {
      schema: string;
      schemaId: Hex;
    } | null
  ): Promise<Hex[] | SchemaDecodedItem[][] | null>;

  // Subscribe
  subscribe(
    initParams: SubscriptionInitParams
  ): Promise<{ subscriptionId: string; unsubscribe: () => void } | undefined>;

  // Protocol
  getSomniaDataStreamsProtocolInfo(): Promise<
    GetSomniaDataStreamsProtocolInfoResponse | Error | null
  >;
}
```

---

# Somnia Data vs Event Streams

### tl;dr

- Data Streams: Raw bytes calldata written to chain with contextual information on how to parse the data using a public or private `data schema`
- Event Streams: [EVM logs](https://docs.chainstack.com/docs/ethereum-logs-tutorial-series-logs-and-filters) emitted by the Somnia Streams protocol. Protocol users register and `event schema` that can be referenced they want to emit an event that others can `subscribe` to with Somnia streams reactivity

Both data and event streams can be done without knowing Solidity and without deploying any smart contracts

### Typescript SDK interface

```typescript
/**
 * @param somniaStreamsEventId The identifier of a registered event schema within Somnia streams protocol or null if using a custom event source
 * @param ethCalls Fixed set of ETH calls that must be executed before onData callback is triggered. Multicall3 is recommended. Can be an empty array
 * @param context Event sourced selectors to be added to the data field of ETH calls, possible values: topic0, topic1, topic2, topic3, topic4, data and address
 * @param onData Callback for a successful reactivity notification
 * @param onError Callback for a failed attempt
 * @param eventContractSource Alternative contract event source (any on somnia) that will be emitting the logs specified by topicOverrides
 * @param topicOverrides Optional when using Somnia streams as an event source but mandatory when using a different event source
 * @param onlyPushChanges Whether the data should be pushed to the subscriber only if eth_call results are different from the previous
 */
export type SubscriptionInitParams = {
  somniaStreamsEventId?: string;
  ethCalls: EthCall[];
  context?: string;
  onData: (data: any) => void;
  onError?: (error: Error) => void;
  eventContractSource?: Address;
  topicOverrides?: Hex[];
  onlyPushChanges: boolean;
};

export interface StreamsInterface {
  // Write
  set(d: DataStream[]): Promise<Hex | null>;
  emitEvents(e: EventStream[]): Promise<Hex | Error | null>;
  setAndEmitEvents(
    d: DataStream[],
    e: EventStream[]
  ): Promise<Hex | Error | null>;

  // Manage
  registerDataSchemas(
    registrations: DataSchemaRegistration[]
  ): Promise<Hex | Error | null>;
  registerEventSchemas(
    ids: string[],
    schemas: EventSchema[]
  ): Promise<Hex | Error | null>;
  manageEventEmittersForRegisteredStreamsEvent(
    streamsEventId: string,
    emitter: Address,
    isEmitter: boolean
  ): Promise<Hex | Error | null>;

  // Read
  getByKey(
    schemaId: SchemaID,
    publisher: Address,
    key: Hex
  ): Promise<Hex[] | SchemaDecodedItem[][] | null>;
  getAtIndex(
    schemaId: SchemaID,
    publisher: Address,
    idx: bigint
  ): Promise<Hex[] | SchemaDecodedItem[][] | null>;
  getBetweenRange(
    schemaId: SchemaID,
    publisher: Address,
    startIndex: bigint,
    endIndex: bigint
  ): Promise<Hex[] | SchemaDecodedItem[][] | Error | null>;
  getAllPublisherDataForSchema(
    schemaReference: SchemaReference,
    publisher: Address
  ): Promise<Hex[] | SchemaDecodedItem[][] | null>;
  getLastPublishedDataForSchema(
    schemaId: SchemaID,
    publisher: Address
  ): Promise<Hex[] | SchemaDecodedItem[][] | null>;
  totalPublisherDataForSchema(
    schemaId: SchemaID,
    publisher: Address
  ): Promise<bigint | null>;
  isDataSchemaRegistered(schemaId: SchemaID): Promise<boolean | null>;
  computeSchemaId(schema: string): Promise<Hex | null>;
  parentSchemaId(schemaId: SchemaID): Promise<Hex | null>;
  schemaIdToId(schemaId: SchemaID): Promise<string | null>;
  idToSchemaId(id: string): Promise<Hex | null>;
  getAllSchemas(): Promise<string[] | null>;
  getEventSchemasById(ids: string[]): Promise<EventSchema[] | null>;

  // Helper
  deserialiseRawData(
    rawData: Hex[],
    parentSchemaId: Hex,
    schemaLookup: {
      schema: string;
      schemaId: Hex;
    } | null
  ): Promise<Hex[] | SchemaDecodedItem[][] | null>;

  // Subscribe
  subscribe(
    initParams: SubscriptionInitParams
  ): Promise<{ subscriptionId: string; unsubscribe: () => void } | undefined>;

  // Protocol
  getSomniaDataStreamsProtocolInfo(): Promise<
    GetSomniaDataStreamsProtocolInfoResponse | Error | null
  >;
}
```

---

# “Hello World” App

If you’ve ever wanted to see your data travel onchain in real time, this is the simplest way to begin. In this guide, we’ll build and run a Hello World Publisher and Subscriber using the Somnia Data Streams SDK. It demonstrates how to define a schema, publish onchain data, and read it in real time.

Somnia Data Streams enables developers to store, retrieve, and react to real-time blockchain data without needing to build indexers or manually poll the chain.

Each app works around three key ideas:

1. Schemas – define the data format.
2. Data IDs – uniquely identify each record.
3. Publishers – wallet addresses that own and post data.

Your app can write (“publish”) data using one account, and another app (or user) can “subscribe” to read or monitor that data stream. This “Hello World” project demonstrates exactly how that works.

## Prerequisites

Before you begin:

- Node.js 18+ installed
- A Somnia Testnet wallet with STT test tokens
- `.env` file containing your wallet credentials:

## Project Setup

Create a Project Directory and install dependencies [@somnia-chain/streams](https://www.npmjs.com/package/@somnia-chain/streams) and [viem](https://viem.sh/):

```bash
npm init -y
npm install @somnia-chain/streams viem dotenv
```

Now create a .env file to hold your test wallet’s private key:

```bash
PRIVATE_KEY=0xYOUR_PRIVATE_KEY
PUBLIC_KEY=0xYOUR_PUBLIC_ADDRESS
```

## Project Overview

The project contains four files:

| File           | Description                                         |
| -------------- | --------------------------------------------------- |
| publisher.js   | Sends “Hello World” messages to Somnia Data Streams |
| subscriber.js  | Reads and displays those messages                   |
| dream-chain.js | Configures the Somnia Dream testnet connection      |
| package.json   | Handles dependencies and npm scripts                |

## Network Configuration

The file `dream-chain.js` defines the blockchain network connection.

```javascript
const { defineChain } = require("viem");
const dreamChain = defineChain({
  id: 50312,
  name: "Somnia Dream",
  network: "somnia-dream",
  nativeCurrency: { name: "STT", symbol: "STT", decimals: 18 },
  rpcUrls: {
    default: { http: ["https://dream-rpc.somnia.network"] },
  },
});

module.exports = { dreamChain };
```

This allows both publisher and subscriber scripts to easily reference the same testnet environment.

## Hello World Publisher

The publisher connects to the blockchain, registers a schema if necessary, and sends a “Hello World” message every few seconds.

```javascript
const { SDK, SchemaEncoder, zeroBytes32 } = require("@somnia-chain/streams");
const { createPublicClient, http, createWalletClient, toHex } = require("viem");
const { privateKeyToAccount } = require("viem/accounts");
const { waitForTransactionReceipt } = require("viem/actions");
const { dreamChain } = require("./dream-chain");
require("dotenv").config();

async function main() {
  const publicClient = createPublicClient({
    chain: dreamChain,
    transport: http(),
  });
  const walletClient = createWalletClient({
    account: privateKeyToAccount(process.env.PRIVATE_KEY),
    chain: dreamChain,
    transport: http(),
  });

  const sdk = new SDK({ public: publicClient, wallet: walletClient });

  // 1️⃣ Define schema
  const helloSchema = `string message, uint256 timestamp, address sender`;
  const schemaId = await sdk.streams.computeSchemaId(helloSchema);
  console.log("Schema ID:", schemaId);

  // 2️⃣ Safer schema registration
  const ignoreAlreadyRegistered = true;

  try {
    const txHash = await sdk.streams.registerDataSchemas(
      [
        {
          schemaName: "hello_world",
          schema: helloSchema,
          parentSchemaId: zeroBytes32,
        },
      ],
      ignoreAlreadyRegistered
    );

    if (txHash) {
      await waitForTransactionReceipt(publicClient, { hash: txHash });
      console.log(`✅ Schema registered or confirmed, Tx: ${txHash}`);
    } else {
      console.log("ℹ️ Schema already registered — no action required.");
    }
  } catch (err) {
    // fallback: if the SDK doesn’t support the flag yet
    if (String(err).includes("SchemaAlreadyRegistered")) {
      console.log("⚠️ Schema already registered. Continuing...");
    } else {
      throw err;
    }
  }

  // 3️⃣ Publish messages
  const encoder = new SchemaEncoder(helloSchema);
  let count = 0;

  setInterval(async () => {
    count++;
    const data = encoder.encodeData([
      { name: "message", value: `Hello World #${count}`, type: "string" },
      {
        name: "timestamp",
        value: BigInt(Math.floor(Date.now() / 1000)),
        type: "uint256",
      },
      { name: "sender", value: walletClient.account.address, type: "address" },
    ]);

    const dataStreams = [
      { id: toHex(`hello-${count}`, { size: 32 }), schemaId, data },
    ];
    const tx = await sdk.streams.set(dataStreams);
    console.log(`✅ Published: Hello World #${count} (Tx: ${tx})`);
  }, 3000);
}

main();
```

This function connects to Somnia Dream Testnet using your wallet and computes the schema ID for the message structure. It then registers the schema if not already registered.\
The \`encodeData\` method encodes each message as a structured data packet, and it then publishes data to the chain using sdk.streams.set().

Each transaction is a verifiable, timestamped on-chain record.

---

## Hello World Subscriber

The subscriber listens for any messages published under the same schema and publisher address.\
It uses a simple polling mechanism, executed every 3 seconds, to fetch and decode updates.

```javascript
const { SDK, SchemaEncoder } = require("@somnia-chain/streams");
const { createPublicClient, http } = require("viem");
const { dreamChain } = require("./dream-chain");
require("dotenv").config();

async function main() {
  const publisherWallet = process.env.PUBLISHER_WALLET;
  const publicClient = createPublicClient({
    chain: dreamChain,
    transport: http(),
  });
  const sdk = new SDK({ public: publicClient });

  const helloSchema = `string message, uint256 timestamp, address sender`;
  const schemaId = await sdk.streams.computeSchemaId(helloSchema);

  const schemaEncoder = new SchemaEncoder(helloSchema);
  const result = new Set();

  setInterval(async () => {
    const allData = await sdk.streams.getAllPublisherDataForSchema(
      schemaId,
      publisherWallet
    );
    for (const dataItem of allData) {
      const fields = dataItem.data ?? dataItem;
      let message = "",
        timestamp = "",
        sender = "";
      for (const field of fields) {
        const val = field.value?.value ?? field.value;
        if (field.name === "message") message = val;
        if (field.name === "timestamp") timestamp = val.toString();
        if (field.name === "sender") sender = val;
      }

      const id = `${timestamp}-${message}`;
      if (!result.has(id)) {
        result.add(id);
        console.log(
          `🆕 ${message} from ${sender} at ${new Date(
            Number(timestamp) * 1000
          ).toLocaleTimeString()}`
        );
      }
    }
  }, 3000);
}

main();
```

This function computes the same Schema ID used by the publisher. It polls the blockchain for all messages from that publisher and decodes data according to the schema fields. Then, it displays any new messages with timestamps and sender addresses.

---

## Run the App

Run both scripts in separate terminals:

```bash
npm run publisher
```

and then

```bash
npm run subscriber
```

You’ll see Publisher Output:

```bash
Schema ID: 0x27c30fa6547c34518f2de6a268b29ac3b54e51c98f8d0ef6018bbec9153e9742
⚠️ Schema already registered. Continuing...
✅ Published: Hello World #1 (Tx: 0xf21ad71a6c7aa54c171ad38b79ef417e8488fd750ce00c1357918b7c7fa5c951)
✅ Published: Hello World #2 (Tx: 0xe999b0381ba9d937d85eb558fefe214fa4e572767c4e698c6e31588ff0e68f0a)
```

Subscriber Output

```bash
🆕 Hello World #2 from 0xb6e4fa6ff2873480590c68D9Aa991e5BB14Dbf03 at 2:24:04 PM
🆕 Hello World #3 from 0xb6e4fa6ff2873480590c68D9Aa991e5BB14Dbf03 at 2:24:07 PM
```

Congratulations 🎉 You’ve just published and read blockchain data using Somnia Data Streams!

This is the foundation for real-time decentralized apps, chat apps, dashboards, IoT feeds, leaderboards, and more.

---

## Conclusion

You’ve just learned how to:

- Define and compute a schema and schema ID
- Register it on the Somnia Testnet
- Publish and subscribe to on-chain structured data
- Decode and render blockchain messages in real time

This simple 'Hello World' app is your first step toward building real-time, decentralized applications on Somnia.

<br>

---
