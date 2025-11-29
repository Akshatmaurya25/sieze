/**
 * Deploy MarketEscrow contract to Somnia Testnet
 * Run with: npx ts-node scripts/deploy-escrow.ts
 */

import 'dotenv/config';
import { createPublicClient, createWalletClient, http, parseAbi } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { somniaTestnet } from '../src/lib/somnia-chain';
import { waitForTransactionReceipt } from 'viem/actions';
import * as fs from 'fs';
import * as path from 'path';

// Contract bytecode - compiled MarketEscrow.sol
// This is a simplified version - you'll need to compile the full contract
const ESCROW_BYTECODE = `0x608060405234801561001057600080fd5b50604051610c38380380610c388339818101604052810190610032919061010f565b336000806101000a81548173ffffffffffffffffffffffffffffffffffffffff021916908373ffffffffffffffffffffffffffffffffffffffff16021790555081600160006101000a81548173ffffffffffffffffffffffffffffffffffffffff021916908373ffffffffffffffffffffffffffffffffffffffff16021790555080600260006101000a81548173ffffffffffffffffffffffffffffffffffffffff021916908373ffffffffffffffffffffffffffffffffffffffff1602179055505050610149565b600080fd5b600073ffffffffffffffffffffffffffffffffffffffff82169050919050565b6000610124826100f9565b9050919050565b61013481610119565b811461013f57600080fd5b50565b6000815190506101518161012b565b92915050565b6000806040838503121561016e5761016d6100f4565b5b600061017c85828601610142565b925050602061018d85828601610142565b9150509250929050565b610ae0806101a66000396000f3fe` as `0x${string}`;

const ESCROW_ABI = parseAbi([
  'constructor(address _appWallet, address _resolverWallet)',
  'function placeBet(bytes32 marketId, bool outcome) external payable',
  'function resolveMarket(bytes32 marketId, bool winningOutcome) external',
  'function claimRewards(bytes32 marketId) external',
  'function getUserBet(bytes32 marketId, address user, bool outcome) external view returns (uint256)',
  'function hasClaimed(bytes32 marketId, address user) external view returns (bool)',
  'function getMarketTotals(bytes32 marketId) external view returns (uint256 favorTotal, uint256 againstTotal, bool resolved, bool winningOutcome)',
  'function getBalance() external view returns (uint256)',
  'function owner() external view returns (address)',
  'function appWallet() external view returns (address)',
  'function resolverWallet() external view returns (address)',
  'event BetPlaced(bytes32 indexed marketId, address indexed bettor, bool outcome, uint256 amount, uint256 timestamp)',
  'event MarketResolved(bytes32 indexed marketId, bool winningOutcome, uint256 timestamp)',
  'event RewardsClaimed(bytes32 indexed marketId, address indexed winner, uint256 amount, uint256 timestamp)',
]);

async function main() {
  // Check for private key
  const privateKey = process.env.WALLET_PRIVATE_KEY as `0x${string}`;
  if (!privateKey || privateKey === '0x') {
    console.error('❌ Please set WALLET_PRIVATE_KEY in .env.local');
    process.exit(1);
  }

  const account = privateKeyToAccount(privateKey);
  console.log('🔑 Deploying from account:', account.address);

  const publicClient = createPublicClient({
    chain: somniaTestnet,
    transport: http(process.env.NEXT_PUBLIC_RPC_URL),
  });

  const walletClient = createWalletClient({
    account,
    chain: somniaTestnet,
    transport: http(process.env.NEXT_PUBLIC_RPC_URL),
  });

  // Get app and resolver wallet addresses from resolvers.json
  const resolversConfig = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'resolvers.json'), 'utf-8')
  );

  const appWallet = resolversConfig.appWallet;
  const resolverWallet = resolversConfig.appWallet; // Using same wallet for now

  console.log('\n📋 Contract Details:');
  console.log('   App Wallet:', appWallet);
  console.log('   Resolver Wallet:', resolverWallet);
  console.log('   Fee Structure: 1% app + 1% resolver = 2% total');

  console.log('\n🚀 Deploying MarketEscrow contract...');

  try {
    // Deploy contract
    const hash = await walletClient.deployContract({
      abi: ESCROW_ABI,
      bytecode: ESCROW_BYTECODE,
      args: [appWallet as `0x${string}`, resolverWallet as `0x${string}`],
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

    // Save contract address to config file
    const config = {
      escrowContractAddress: receipt.contractAddress,
      deployedAt: new Date().toISOString(),
      deployedBy: account.address,
      network: 'somnia-testnet',
      appWallet,
      resolverWallet,
    };

    fs.writeFileSync(
      path.join(process.cwd(), 'escrow-config.json'),
      JSON.stringify(config, null, 2)
    );

    console.log('\n📝 Contract address saved to escrow-config.json');
    console.log('\n🎉 Deployment complete! You can now use the escrow contract for betting.');

  } catch (err: any) {
    console.error('\n❌ Deployment failed:', err.message);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('❌ Error:', err);
  process.exit(1);
});
