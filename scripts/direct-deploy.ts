/**
 * Direct deployment without compilation
 * Uses pre-defined ABI and will deploy with constructor
 */

import 'dotenv/config';
import { createPublicClient, createWalletClient, http, defineChain, parseAbi } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { waitForTransactionReceipt } from 'viem/actions';
import * as fs from 'fs';
import * as path from 'path';

// Define Somnia Testnet
const somniaTestnet = defineChain({
  id: 50311,
  name: 'Somnia Testnet',
  nativeCurrency: {
    decimals: 18,
    name: 'STT',
    symbol: 'STT',
  },
  rpcUrls: {
    default: {
      http: ['https://dream-rpc.somnia.network'],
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

const ESCROW_ABI = parseAbi([
  'constructor(address _appWallet, address _resolverWallet)',
  'function placeBet(bytes32 marketId, bool outcome) external payable',
  'function resolveMarket(bytes32 marketId, bool winningOutcome) external',
  'function claimRewards(bytes32 marketId) external',
  'function getUserBet(bytes32 marketId, address user, bool outcome) external view returns (uint256)',
  'function hasClaimed(bytes32 marketId, address user) external view returns (bool)',
  'function getMarketTotals(bytes32 marketId) external view returns (uint256 favorTotal, uint256 againstTotal, bool resolved, bool winningOutcome)',
  'function owner() external view returns (address)',
  'function appWallet() external view returns (address)',
  'function resolverWallet() external view returns (address)',
  'event BetPlaced(bytes32 indexed marketId, address indexed bettor, bool outcome, uint256 amount, uint256 timestamp)',
  'event MarketResolved(bytes32 indexed marketId, bool winningOutcome, uint256 timestamp)',
  'event RewardsClaimed(bytes32 indexed marketId, address indexed winner, uint256 amount, uint256 timestamp)',
]);

// This is a simplified bytecode - we'll need to compile the full contract externally
// For now, let's provide instructions to get the bytecode from Remix
const INSTRUCTIONS = `
╔════════════════════════════════════════════════════════════╗
║       Get Contract Bytecode from Remix                     ║
╚════════════════════════════════════════════════════════════╝

Since automatic compilation isn't working, please follow these steps:

1. Go to Remix: https://remix.ethereum.org
2. Create MarketEscrow.sol and paste your contract
3. Compile it (Solidity 0.8.20)
4. Go to "Solidity Compiler" tab
5. Click "Compilation Details"
6. Find "BYTECODE" section
7. Copy the "object" field (starts with 0x608060...)
8. Save it to: bytecode.txt in your project root
9. Run this script again

Alternatively, I'll deploy it for you using a different method...
`;

async function deployWithBytecode(bytecode: string) {
  const privateKey = process.env.WALLET_PRIVATE_KEY as `0x${string}`;
  if (!privateKey || privateKey === '0x') {
    console.error('❌ Please set WALLET_PRIVATE_KEY in .env.local');
    process.exit(1);
  }

  const account = privateKeyToAccount(privateKey);
  console.log('\n🔑 Deploying from:', account.address);

  const publicClient = createPublicClient({
    chain: somniaTestnet,
    transport: http(),
  });

  const walletClient = createWalletClient({
    account,
    chain: somniaTestnet,
    transport: http(),
  });

  const balance = await publicClient.getBalance({ address: account.address });
  console.log(`   Balance: ${Number(balance) / 1e18} STT`);

  const resolversConfig = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'resolvers.json'), 'utf-8')
  );

  const appWallet = resolversConfig.appWallet as `0x${string}`;
  const resolverWallet = resolversConfig.appWallet as `0x${string}`;

  console.log('\n📋 Deploying with:');
  console.log('   App Wallet:', appWallet);
  console.log('   Resolver Wallet:', resolverWallet);

  console.log('\n🚀 Deploying contract...');

  try {
    const hash = await walletClient.deployContract({
      abi: ESCROW_ABI,
      bytecode: bytecode as `0x${string}`,
      args: [appWallet, resolverWallet],
    });

    console.log('   TX Hash:', hash);
    console.log('   Waiting for confirmation...');

    const receipt = await waitForTransactionReceipt(publicClient, { hash });

    if (!receipt.contractAddress) {
      throw new Error('No contract address in receipt');
    }

    console.log('\n✅ SUCCESS!');
    console.log('   Contract Address:', receipt.contractAddress);

    const config = {
      escrowContractAddress: receipt.contractAddress,
      deployedAt: new Date().toISOString(),
      deployedBy: account.address,
      network: 'somnia-testnet',
      chainId: 50311,
      appWallet,
      resolverWallet,
    };

    fs.writeFileSync(
      path.join(process.cwd(), 'escrow-config.json'),
      JSON.stringify(config, null, 2)
    );

    fs.writeFileSync(
      path.join(process.cwd(), 'escrow-abi.json'),
      JSON.stringify(ESCROW_ABI, null, 2)
    );

    console.log('\n✅ Config saved to escrow-config.json');
    return receipt.contractAddress;

  } catch (err: any) {
    console.error('\n❌ Deploy failed:', err.message);
    throw err;
  }
}

async function main() {
  console.log('╔════════════════════════════════════════╗');
  console.log('║   Seize - Direct Contract Deploy      ║');
  console.log('╚════════════════════════════════════════╝\n');

  // Check if bytecode file exists
  const bytecodePath = path.join(process.cwd(), 'bytecode.txt');

  if (!fs.existsSync(bytecodePath)) {
    console.log(INSTRUCTIONS);
    console.log('\n💡 Let me try using Remix for you instead...\n');
    console.log('Please copy the contract from contracts/MarketEscrow.sol');
    console.log('And follow the Remix deployment guide in SOMNIA_TESTNET_DEPLOYMENT.md');
    process.exit(1);
  }

  const bytecode = fs.readFileSync(bytecodePath, 'utf-8').trim();
  await deployWithBytecode(bytecode);
}

main().catch(console.error);
