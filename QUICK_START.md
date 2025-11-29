# 🎉 Quick Start Guide - Seize Prediction Market

Your prediction market application is now fully integrated with the deployed escrow smart contract! Here's everything you need to know to get started.

## ✅ What's Been Completed

### 1. **Smart Contract Deployed**
- **Contract Address:** `0xd0da1a000c2c65809ee79b6e0a4bec01a943e8c8`
- **Network:** Somnia Testnet (Chain ID: 50312)
- **Status:** Live and ready to use
- **View on Explorer:** https://somnia-devnet.socialscan.io/address/0xd0da1a000c2c65809ee79b6e0a4bec01a943e8c8

### 2. **Frontend Integration Complete**
✅ Betting system integrated with escrow contract
✅ Market resolution calls escrow contract
✅ Claim rewards withdraws from escrow contract
✅ Real-time balance checks from contract
✅ Anti-double-claim protection
✅ Automatic fee distribution (2% total)

### 3. **Key Features**
- **Secure Betting:** All STT funds locked in smart contract
- **Proportional Payouts:** Winners split 98% of pool fairly
- **Automatic Fees:** 1% to app wallet, 1% to resolver wallet
- **Resolution System:** Only authorized resolvers can resolve markets
- **Reward Claims:** Winners can claim their payouts on-chain

## 🚀 Running Your Application

### Start the Development Server
```bash
npm run dev
```

Your app will be available at: http://localhost:3000

## 📝 Testing the Complete Flow

### Step 1: Create a Test Market
1. Go to http://localhost:3000
2. Click "Create Market"
3. Fill in market details:
   - Question: "Will Bitcoin reach $100k by end of month?"
   - Category: "Crypto"
   - Deadline: Set to 2 minutes from now (for quick testing)
4. Confirm transaction in MetaMask
5. Wait for market to appear on homepage

### Step 2: Place Bets
1. Click on your market to open the detail page
2. Connect your wallet if not already connected
3. Enter an amount (e.g., "10" STT)
4. Click "FAVOR" or "AGAINST"
5. Review bet details in confirmation modal
6. Click "Confirm on Somnia"
7. Approve the transaction in MetaMask
8. **Wait for 2 confirmations:**
   - First: STT transfer to escrow contract ✅
   - Second: Bet recorded in Somnia Streams ✅
9. Your bet will appear in "Recent Bets"

**Try from multiple wallets to see the odds change!**

### Step 3: Wait for Market Deadline
- Watch the timer count down
- Market status changes from "OPEN" → "EXPIRED"
- "Resolve Market" button appears (resolver wallets only)

### Step 4: Resolve the Market (Resolver Only)
**Only this wallet can resolve:** `0xe81032a865dd45bf39e8430f72b9fa8f2e2cb030`

1. Click "Resolve Market" button
2. Select winning outcome (FAVOR or AGAINST)
3. Provide evidence (e.g., "Bitcoin reached $105k per CoinGecko")
4. Click "Confirm Resolution"
5. Approve transaction in MetaMask
6. **Fees are distributed automatically:**
   - 1% → App Wallet ✅
   - 1% → Resolver Wallet ✅
   - 98% → Stays in contract for winners

### Step 5: Claim Rewards (Winners Only)
1. After resolution, winners see "Congratulations!" card
2. Shows exact claimable amount (after 2% fees)
3. Click "Claim Rewards"
4. Approve transaction in MetaMask
5. STT tokens transferred from escrow → your wallet ✅

## 🔐 Wallet Configuration

### Resolver Wallet
Only this address can resolve markets:
```
0xe81032a865dd45bf39e8430f72b9fa8f2e2cb030
```

To add more resolvers, update `resolvers.json`:
```json
{
  "resolvers": [
    "0xe81032a865dd45bf39e8430f72b9fa8f2e2cb030",
    "0xYOUR_NEW_RESOLVER_ADDRESS_HERE"
  ]
}
```

### Fee Wallets
Current configuration (both point to same wallet):
- **App Wallet:** `0xe81032a865dd45bf39e8430f72b9fa8f2e2cb030` (1%)
- **Resolver Wallet:** `0xe81032a865dd45bf39e8430f72b9fa8f2e2cb030` (1%)

To change fee wallets, you'd need to deploy a new contract.

## 💰 Where Are The Funds?

### During Betting
- STT tokens are in the **MarketEscrow contract**
- You can verify balances on-chain at any time
- No one can access these funds except through contract functions

### After Resolution
- **2% fees** → Sent to app & resolver wallets (automatic)
- **98% pool** → Stays in contract for winners to claim
- Winners call `claimRewards()` to receive their share

### After Claims
- Winners receive proportional payouts
- Each user can only claim once (prevented by smart contract)
- Unclaimed funds stay in contract forever (winners can claim anytime)

## 📊 Viewing Contract Activity

### On Somnia Explorer
Visit: https://somnia-devnet.socialscan.io/address/0xd0da1a000c2c65809ee79b6e0a4bec01a943e8c8

You can see:
- All bet transactions (STT transfers in)
- Resolution transactions (fee distributions)
- Claim transactions (STT transfers out)
- Current contract balance

### In Browser Console
The app logs detailed information:
```
Placing bet in escrow contract...
Escrow bet transaction: 0x...
Bet locked in escrow!
Recording bet in Somnia Streams...
✅ Bet placed successfully!
```

## 🎯 Important Notes

### Transaction Timing
Each action requires **TWO transactions**:
1. **Escrow Contract:** Lock/unlock real funds
2. **Somnia Streams:** Record data for UI display

This ensures your UI stays in sync with on-chain reality.

### Market ID Conversion
The app automatically converts between:
- **Display ID** (Streams): Used in URLs and UI
- **Escrow ID** (Contract): Hash of `question + createdAt`

You don't need to worry about this - it's handled automatically.

### Gas Costs
Typical gas costs on Somnia Testnet:
- Place bet: ~300k gas
- Resolve market: ~200k gas
- Claim rewards: ~150k gas

Make sure you have extra STT for gas fees!

### Network Configuration
**Somnia Testnet Details:**
- Network Name: Somnia Testnet
- RPC URL: https://dream-rpc.somnia.network
- Chain ID: 50312
- Currency: STT
- Explorer: https://somnia-devnet.socialscan.io

## 🛠️ Project Structure

```
seize/
├── contracts/
│   └── MarketEscrow.sol          # Smart contract source code
├── src/
│   ├── lib/
│   │   └── escrow-client.ts      # Contract interaction functions
│   ├── components/
│   │   ├── ClaimRewards.tsx      # Claim rewards UI
│   │   └── ResolveMarket.tsx     # Market resolution UI
│   └── pages/
│       └── market/[id].tsx       # Market detail page with betting
├── escrow-config.json            # Deployed contract configuration
├── escrow-abi.json              # Contract ABI for interactions
├── resolvers.json               # Authorized resolvers list
├── ESCROW_INTEGRATION.md        # Detailed technical documentation
└── QUICK_START.md              # This file!
```

## 🐛 Troubleshooting

### "Insufficient balance" Error
**Problem:** Not enough STT for bet + gas
**Solution:** Check your wallet balance, get more testnet STT

### "Market already resolved" Error
**Problem:** Someone already resolved this market
**Solution:** Refresh page to see resolution status

### "Already claimed" Error
**Problem:** You already claimed your rewards
**Solution:** Check Somnia explorer to verify your claim transaction

### "Connect your wallet" Message
**Problem:** Wallet not connected
**Solution:** Click "Connect Wallet" button in top right

### Remix Showing Wrong Network
**Problem:** Remix defaults to Sepolia
**Solution:** We deployed via script instead, it's already done!

### MetaMask Showing Different Network
**Problem:** Wallet connected to wrong chain
**Solution:**
1. Open MetaMask
2. Click network dropdown
3. Select "Somnia Testnet"
4. If not listed, add network manually with details above

## 📚 Additional Resources

### Documentation Files
- **ESCROW_INTEGRATION.md** - Complete technical documentation
- **ESCROW_DEPLOYMENT_GUIDE.md** - How the contract was deployed
- **SOMNIA_TESTNET_DEPLOYMENT.md** - Somnia-specific deployment info

### Somnia Documentation
- Check the `docs/somnia-data-stream/` folder for:
  - 01_SomniaIntro.md - Introduction to Somnia
  - 02_Basics.md - Basic concepts
  - 03_Otherbasics.md - Additional basics
  - 04_Intermediate.md - Advanced topics
  - 05_tutorials.md - Step-by-step tutorials

### Support
- GitHub Issues: Report bugs or request features
- Contract Explorer: View all transactions on-chain
- Browser Console: Check for detailed error messages

## 🎊 You're All Set!

Your prediction market is now fully functional with:
- ✅ Real STT funds locked in smart contract
- ✅ Secure, transparent betting system
- ✅ Automatic fee distribution
- ✅ Fair, proportional payouts
- ✅ Anti-fraud protections

**Ready to test? Start with Step 1 above!**

---

**Questions?** Check ESCROW_INTEGRATION.md for detailed technical documentation.
