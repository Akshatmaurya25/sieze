import { keccak256, toHex } from 'viem';

// Market Schema - Defines prediction market metadata
export const marketSchema = "bytes32 marketId, string question, string category, uint64 deadline, address creator, uint64 createdAt, bool resolved";

// Bet Schema - Individual user bets (multi-publisher)
export const betSchema = "bytes32 marketId, address bettor, bool outcome, uint256 amount, uint64 timestamp";

// Resolution Schema - Final outcome determination
export const resolutionSchema = "bytes32 marketId, bool winningOutcome, uint64 resolvedAt, address resolver, string evidence";

// User Stats Schema (Optional - for leaderboards)
export const userStatsSchema = "address user, uint256 totalBets, uint256 totalWins, uint256 totalProfit, uint64 lastActive";

// ============================================
// EVENT SCHEMAS for Real-Time Subscriptions
// ============================================

// Event topic is keccak256 hash of the event signature
// BetPlaced(bytes32 indexed marketId, address indexed bettor, bool outcome, uint256 amount)
export const BET_PLACED_EVENT_ID = 'seize_bet_placed';
export const BET_PLACED_EVENT_TOPIC = keccak256(toHex('BetPlaced(bytes32,address,bool,uint256)'));

export const betPlacedEventSchema = {
  id: BET_PLACED_EVENT_ID,
  schema: {
    params: [
      { name: 'marketId', paramType: 'bytes32', isIndexed: true },
      { name: 'bettor', paramType: 'address', isIndexed: true },
      { name: 'outcome', paramType: 'bool', isIndexed: false },
      { name: 'amount', paramType: 'uint256', isIndexed: false },
    ],
    eventTopic: BET_PLACED_EVENT_TOPIC,
  },
};

// MarketResolved(bytes32 indexed marketId, bool winningOutcome, address resolver)
export const MARKET_RESOLVED_EVENT_ID = 'seize_market_resolved';
export const MARKET_RESOLVED_EVENT_TOPIC = keccak256(toHex('MarketResolved(bytes32,bool,address)'));

export const marketResolvedEventSchema = {
  id: MARKET_RESOLVED_EVENT_ID,
  schema: {
    params: [
      { name: 'marketId', paramType: 'bytes32', isIndexed: true },
      { name: 'winningOutcome', paramType: 'bool', isIndexed: false },
      { name: 'resolver', paramType: 'address', isIndexed: false },
    ],
    eventTopic: MARKET_RESOLVED_EVENT_TOPIC,
  },
};
