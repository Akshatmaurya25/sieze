/**
 * Simple Deploy script for MarketEscrow contract
 * Run with: npx ts-node scripts/simple-deploy-escrow.ts
 */

import 'dotenv/config';
import { createPublicClient, createWalletClient, http, defineChain } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { waitForTransactionReceipt } from 'viem/actions';
import * as fs from 'fs';
import * as path from 'path';
// @ts-ignore - solc doesn't have type definitions
import * as solc from 'solc';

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

function compileContract(): { bytecode: string; abi: any[] } {
  console.log('\n📦 Compiling MarketEscrow.sol...');

  // Read the contract source code
  const contractPath = path.join(process.cwd(), 'contracts', 'MarketEscrow.sol');
  const source = fs.readFileSync(contractPath, 'utf8');

  // Prepare the input for the compiler
  const input = {
    language: 'Solidity',
    sources: {
      'MarketEscrow.sol': {
        content: source,
      },
    },
    settings: {
      outputSelection: {
        '*': {
          '*': ['abi', 'evm.bytecode'],
        },
      },
      optimizer: {
        enabled: true,
        runs: 200,
      },
    },
  };

  // Compile the contract
  const output = JSON.parse(solc.compile(JSON.stringify(input)));

  // Check for errors
  if (output.errors) {
    const errors = output.errors.filter((error: any) => error.severity === 'error');
    if (errors.length > 0) {
      console.error('❌ Compilation errors:');
      errors.forEach((error: any) => {
        console.error(error.formattedMessage);
      });
      process.exit(1);
    }
  }

  const contract = output.contracts['MarketEscrow.sol']['MarketEscrow'];
  const bytecode = '0x' + contract.evm.bytecode.object;
  const abi = contract.abi;

  console.log('✅ Contract compiled successfully');
  console.log(`   Bytecode size: ${bytecode.length / 2 - 1} bytes`);

  return { bytecode, abi };
}

async function deployContract(bytecode: string, abi: any[]) {
  // Check for private key
  const privateKey = process.env.WALLET_PRIVATE_KEY as `0x${string}`;
  if (!privateKey || privateKey === '0x') {
    console.error('❌ Please set WALLET_PRIVATE_KEY in .env.local');
    process.exit(1);
  }

  const account = privateKeyToAccount(privateKey);
  console.log('\n🔑 Deploying from account:', account.address);

  const publicClient = createPublicClient({
    chain: somniaTestnet,
    transport: http(),
  });

  const walletClient = createWalletClient({
    account,
    chain: somniaTestnet,
    transport: http(),
  });

  // Check balance
  const balance = await publicClient.getBalance({ address: account.address });
  console.log(`   Balance: ${Number(balance) / 1e18} STT`);

  if (balance === BigInt(0)) {
    console.error('❌ Insufficient balance. Please fund your wallet with testnet tokens.');
    process.exit(1);
  }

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
      abi,
      bytecode: bytecode as `0x${string}`,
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

    // Save contract address and ABI to config files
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

    fs.writeFileSync(
      path.join(process.cwd(), 'escrow-abi.json'),
      JSON.stringify(abi, null, 2)
    );

    console.log('\n📝 Configuration saved:');
    console.log('   escrow-config.json - Contract address and deployment info');
    console.log('   escrow-abi.json - Contract ABI for interactions');
    console.log('\n🎉 Deployment complete! You can now use the escrow contract for betting.');

    return receipt.contractAddress;

  } catch (err: any) {
    console.error('\n❌ Deployment failed:', err.message);
    if (err.message.includes('insufficient funds')) {
      console.error('💡 Tip: Make sure your wallet has enough testnet tokens for gas fees.');
    }
    process.exit(1);
  }
}

async function main() {
  console.log('╔════════════════════════════════════════╗');
  console.log('║   Seize - MarketEscrow Deployment     ║');
  console.log('╚════════════════════════════════════════╝');

  const { bytecode, abi } = compileContract();
  const contractAddress = await deployContract(bytecode, abi);

  console.log('\n╔════════════════════════════════════════╗');
  console.log('║           Deployment Summary           ║');
  console.log('╚════════════════════════════════════════╝');
  console.log(`Contract Address: ${contractAddress}`);
  console.log(`\nNext Steps:`);
  console.log(`1. Update your frontend to use the new escrow contract`);
  console.log(`2. Test betting functionality`);
  console.log(`3. Test market resolution and claiming rewards`);
}

main().catch((err) => {
  console.error('❌ Error:', err);
  process.exit(1);
});
