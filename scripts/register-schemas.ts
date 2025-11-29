/**
 * Register all Seize (PulseMarket) schemas on Somnia Testnet
 * Run with: npx ts-node scripts/register-schemas.ts
 */

import 'dotenv/config';
import { SDK, zeroBytes32 } from '@somnia-chain/streams';
import { createPublicClient, createWalletClient, http } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { somniaTestnet } from '../src/lib/somnia-chain';
import { marketSchema, betSchema, resolutionSchema } from '../src/lib/schemas';
import { waitForTransactionReceipt } from 'viem/actions';

async function main() {
  // Check for private key
  const privateKey = process.env.PRIVATE_KEY as `0x${string}`;
  if (!privateKey || privateKey === '0x') {
    console.error('❌ Please set PRIVATE_KEY in .env.local');
    process.exit(1);
  }

  const account = privateKeyToAccount(privateKey);
  console.log('🔑 Using account:', account.address);

  const publicClient = createPublicClient({
    chain: somniaTestnet,
    transport: http(process.env.NEXT_PUBLIC_RPC_URL),
  });

  const walletClient = createWalletClient({
    account,
    chain: somniaTestnet,
    transport: http(process.env.NEXT_PUBLIC_RPC_URL),
  });

  const sdk = new SDK({
    public: publicClient,
    wallet: walletClient,
  });

  console.log('\n📋 Registering schemas...\n');

  // Register market schema
  const marketSchemaId = await sdk.streams.computeSchemaId(marketSchema);
  console.log('1️⃣ Market Schema ID:', marketSchemaId);

  const isMarketRegistered = await sdk.streams.isDataSchemaRegistered(marketSchemaId);
  if (!isMarketRegistered) {
    const tx = await sdk.streams.registerDataSchemas(
      [{ schemaName: 'market', schema: marketSchema, parentSchemaId: zeroBytes32 }],
      true
    );
    if (tx) {
      console.log('   Registering... Tx:', tx);
      await waitForTransactionReceipt(publicClient, { hash: tx });
      console.log('   ✅ Market schema registered');
    }
  } else {
    console.log('   ✅ Already registered');
  }

  // Register bet schema
  const betSchemaId = await sdk.streams.computeSchemaId(betSchema);
  console.log('\n2️⃣ Bet Schema ID:', betSchemaId);

  const isBetRegistered = await sdk.streams.isDataSchemaRegistered(betSchemaId);
  if (!isBetRegistered) {
    const tx = await sdk.streams.registerDataSchemas(
      [{ schemaName: 'bet', schema: betSchema, parentSchemaId: zeroBytes32 }],
      true
    );
    if (tx) {
      console.log('   Registering... Tx:', tx);
      await waitForTransactionReceipt(publicClient, { hash: tx });
      console.log('   ✅ Bet schema registered');
    }
  } else {
    console.log('   ✅ Already registered');
  }

  // Register resolution schema
  const resolutionSchemaId = await sdk.streams.computeSchemaId(resolutionSchema);
  console.log('\n3️⃣ Resolution Schema ID:', resolutionSchemaId);

  const isResolutionRegistered = await sdk.streams.isDataSchemaRegistered(resolutionSchemaId);
  if (!isResolutionRegistered) {
    const tx = await sdk.streams.registerDataSchemas(
      [{ schemaName: 'resolution', schema: resolutionSchema, parentSchemaId: zeroBytes32 }],
      true
    );
    if (tx) {
      console.log('   Registering... Tx:', tx);
      await waitForTransactionReceipt(publicClient, { hash: tx });
      console.log('   ✅ Resolution schema registered');
    }
  } else {
    console.log('   ✅ Already registered');
  }

  console.log('\n✅ All schemas registered successfully!\n');
}

main().catch((err) => {
  console.error('❌ Error:', err);
  process.exit(1);
});
