/**
 * Deploy using pre-compiled bytecode and ABI from solcjs
 */

import * as dotenv from 'dotenv';
import * as path from 'path';
import * as fs from 'fs';

// Load .env.local explicitly
dotenv.config({ path: path.join(process.cwd(), '.env.local') });

import { createPublicClient, createWalletClient, http, defineChain } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { waitForTransactionReceipt } from 'viem/actions';

// Define Somnia Testnet
const somniaTestnet = defineChain({
  id: 50312,
  name: 'Somnia Testnet',
  nativeCurrency: {
    decimals: 18,
    name: 'STT',
    symbol: 'STT',
  },
  rpcUrls: {
    default: {
      http: [process.env.NEXT_PUBLIC_RPC_URL || 'https://dream-rpc.somnia.network'],
    },
  },
  blockExplorers: {
    default: {
      name: 'Somnia Explorer',
      url: 'https://somnia-devnet.socialscan.io',
    },
  },
  testnet: true,
});

async function main() {
  console.log('╔════════════════════════════════════════╗');
  console.log('║   Seize - MarketEscrow Deployment     ║');
  console.log('╚════════════════════════════════════════╝\n');

  // Read compiled bytecode and ABI
  const bytecode = '0x' + fs.readFileSync(
    path.join(process.cwd(), 'build', 'contracts_MarketEscrow_sol_MarketEscrow.bin'),
    'utf-8'
  ).trim();

  const abiJson = fs.readFileSync(
    path.join(process.cwd(), 'build', 'contracts_MarketEscrow_sol_MarketEscrow.abi'),
    'utf-8'
  );
  const abi = JSON.parse(abiJson);

  console.log('✅ Contract compiled files loaded');
  console.log(`   Bytecode size: ${(bytecode.length - 2) / 2} bytes\n`);

  // Check for private key
  let privateKey = process.env.WALLET_PRIVATE_KEY;

  if (!privateKey || privateKey.trim() === '') {
    console.error('❌ WALLET_PRIVATE_KEY not found in .env.local');
    console.error('   Please add: WALLET_PRIVATE_KEY=0xyourprivatekeyhere');
    process.exit(1);
  }

  // Ensure it starts with 0x
  privateKey = privateKey.trim();
  if (!privateKey.startsWith('0x')) {
    privateKey = '0x' + privateKey;
  }

  const privateKeyTyped = privateKey as `0x${string}`;

  const account = privateKeyToAccount(privateKeyTyped);
  console.log('🔑 Deploying from account:', account.address);

  const publicClient = createPublicClient({
    chain: somniaTestnet,
    transport: http(),
  });

  const walletClient = createWalletClient({
    account,
    chain: somniaTestnet,
    transport: http(),
    // Force legacy transactions
    // @ts-ignore
    type: 'legacy',
  });

  // Check balance
  const balance = await publicClient.getBalance({ address: account.address });
  console.log(`   Balance: ${Number(balance) / 1e18} STT\n`);

  if (balance === BigInt(0)) {
    console.error('❌ Insufficient balance. Please fund your wallet with testnet tokens.');
    process.exit(1);
  }

  // Get app and resolver wallet addresses
  const resolversConfig = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'resolvers.json'), 'utf-8')
  );

  const appWallet = resolversConfig.appWallet as `0x${string}`;
  const resolverWallet = resolversConfig.appWallet as `0x${string}`;

  console.log('📋 Contract Details:');
  console.log('   App Wallet:', appWallet);
  console.log('   Resolver Wallet:', resolverWallet);
  console.log('   Fee Structure: 1% app + 1% resolver = 2% total\n');

  console.log('🚀 Deploying MarketEscrow contract...');

  try {
    // Estimate gas for deployment
    console.log('   Estimating gas...');

    // Deploy contract - let viem handle gas estimation
    const hash = await walletClient.deployContract({
      abi,
      bytecode: bytecode as `0x${string}`,
      args: [appWallet, resolverWallet],
    });

    console.log('   Transaction hash:', hash);
    console.log('   Waiting for confirmation...');

    const receipt = await waitForTransactionReceipt(publicClient, { hash });

    if (!receipt.contractAddress) {
      throw new Error('Contract deployment failed - no contract address');
    }

    console.log('\n✅ Contract deployed successfully!');
    console.log('   Contract Address:', receipt.contractAddress);
    console.log('   Block Number:', receipt.blockNumber);
    console.log('   Gas Used:', receipt.gasUsed.toString());

    // Save contract address and ABI to config files
    const config = {
      escrowContractAddress: receipt.contractAddress,
      deployedAt: new Date().toISOString(),
      deployedBy: account.address,
      network: 'somnia-testnet',
      chainId: 50312,
      appWallet,
      resolverWallet,
    };

    fs.writeFileSync(
      path.join(process.cwd(), 'escrow-config.json'),
      JSON.stringify(config, null, 2)
    );

    fs.writeFileSync(
      path.join(process.cwd(), 'escrow-abi.json'),
      JSON.stringify(abi, null, 2)
    );

    console.log('\n📝 Configuration saved:');
    console.log('   escrow-config.json - Contract address and deployment info');
    console.log('   escrow-abi.json - Contract ABI for interactions');

    console.log('\n╔════════════════════════════════════════╗');
    console.log('║           Deployment Summary           ║');
    console.log('╚════════════════════════════════════════╝');
    console.log(`Contract Address: ${receipt.contractAddress}`);
    console.log(`Explorer: https://somnia-devnet.socialscan.io/address/${receipt.contractAddress}`);
    console.log(`\nNext Steps:`);
    console.log(`1. Verify contract on explorer`);
    console.log(`2. Update frontend to use the new escrow contract`);
    console.log(`3. Test betting functionality`);
    console.log('\n🎉 Deployment complete!');

    return receipt.contractAddress;

  } catch (err: any) {
    console.error('\n❌ Deployment failed:', err.message);
    if (err.message.includes('insufficient funds')) {
      console.error('💡 Tip: Make sure your wallet has enough testnet tokens for gas fees.');
    }
    throw err;
  }
}

main().catch((err) => {
  console.error('❌ Error:', err);
  process.exit(1);
});
