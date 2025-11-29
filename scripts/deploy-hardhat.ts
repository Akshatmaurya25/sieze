import { ethers } from "hardhat";
import * as fs from "fs";
import * as path from "path";

async function main() {
  console.log('╔════════════════════════════════════════╗');
  console.log('║   Seize - MarketEscrow Deployment     ║');
  console.log('╚════════════════════════════════════════╝\n');

  // Get deployer account
  const [deployer] = await ethers.getSigners();
  console.log('🔑 Deploying from account:', deployer.address);

  // Check balance
  const balance = await ethers.provider.getBalance(deployer.address);
  console.log(`   Balance: ${ethers.formatEther(balance)} STT\n`);

  if (balance === 0n) {
    console.error('❌ Insufficient balance. Please fund your wallet with testnet tokens.');
    process.exit(1);
  }

  // Read resolver configuration
  const resolversConfig = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'resolvers.json'), 'utf-8')
  );

  const appWallet = resolversConfig.appWallet;
  const resolverWallet = resolversConfig.appWallet; // Using same wallet for now

  console.log('📋 Contract Details:');
  console.log('   App Wallet:', appWallet);
  console.log('   Resolver Wallet:', resolverWallet);
  console.log('   Fee Structure: 1% app + 1% resolver = 2% total\n');

  console.log('🚀 Deploying MarketEscrow contract...');

  // Deploy contract
  const MarketEscrow = await ethers.getContractFactory("MarketEscrow");
  const escrow = await MarketEscrow.deploy(appWallet, resolverWallet);

  console.log('   Waiting for deployment transaction...');
  await escrow.waitForDeployment();

  const contractAddress = await escrow.getAddress();

  console.log('\n✅ Contract deployed successfully!');
  console.log('   Contract Address:', contractAddress);

  // Get deployment transaction
  const deployTx = escrow.deploymentTransaction();
  if (deployTx) {
    console.log('   Transaction Hash:', deployTx.hash);
    const receipt = await deployTx.wait();
    if (receipt) {
      console.log('   Block Number:', receipt.blockNumber);
      console.log('   Gas Used:', receipt.gasUsed.toString());
    }
  }

  // Save contract address and configuration
  const config = {
    escrowContractAddress: contractAddress,
    deployedAt: new Date().toISOString(),
    deployedBy: deployer.address,
    network: 'somnia-testnet',
    chainId: 50311,
    appWallet,
    resolverWallet,
  };

  fs.writeFileSync(
    path.join(process.cwd(), 'escrow-config.json'),
    JSON.stringify(config, null, 2)
  );

  // Save ABI
  const artifact = await ethers.getContractFactory("MarketEscrow");
  const abi = artifact.interface.format(true);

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
  console.log(`Contract Address: ${contractAddress}`);
  console.log(`Explorer: https://somnia-devnet.socialscan.io/address/${contractAddress}`);
  console.log(`\nNext Steps:`);
  console.log(`1. Verify contract on explorer`);
  console.log(`2. Update frontend to use the new escrow contract`);
  console.log(`3. Test betting functionality`);
  console.log(`4. Test market resolution and claiming rewards`);
  console.log('\n🎉 Deployment complete!');
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('❌ Deployment failed:', error);
    process.exit(1);
  });
