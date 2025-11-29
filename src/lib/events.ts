import { SDK } from '@somnia-chain/streams';
import { encodeAbiParameters, parseAbiParameters, type Hex, type Address } from 'viem';
import {
  betPlacedEventSchema,
  marketResolvedEventSchema,
  BET_PLACED_EVENT_ID,
  MARKET_RESOLVED_EVENT_ID,
} from './schemas';

// Track if event schemas have been registered
let eventSchemasRegistered = false;

/**
 * Register event schemas (one-time setup)
 * This should be called once before emitting events
 */
export async function registerEventSchemas(sdk: SDK): Promise<void> {
  if (eventSchemasRegistered) return;

  try {
    // Check if already registered by trying to get the schemas
    const existingSchemas = await sdk.streams.getEventSchemasById([
      BET_PLACED_EVENT_ID,
      MARKET_RESOLVED_EVENT_ID,
    ]);

    // If we get schemas back without error, they're already registered
    if (existingSchemas && !('message' in existingSchemas)) {
      eventSchemasRegistered = true;
      console.log('Event schemas already registered');
      return;
    }
  } catch {
    // Schemas not registered yet, continue to register
  }

  try {
    const txHash = await sdk.streams.registerEventSchemas([
      betPlacedEventSchema,
      marketResolvedEventSchema,
    ]);

    if (txHash && typeof txHash === 'string') {
      console.log('Event schemas registered:', txHash);
      eventSchemasRegistered = true;
    }
  } catch (err) {
    console.warn('Failed to register event schemas (may already exist):', err);
    // Even if registration fails, mark as registered to avoid repeated attempts
    eventSchemasRegistered = true;
  }
}

/**
 * Create BetPlaced event stream data
 */
export function createBetPlacedEvent(
  marketId: Hex,
  bettor: Address,
  outcome: boolean,
  amount: bigint
): { id: string; argumentTopics: Hex[]; data: Hex } {
  // Indexed params go in topics (marketId, bettor)
  // Non-indexed params go in data (outcome, amount)

  // Topic 0 is the event signature hash (handled by SDK)
  // Topic 1: marketId (indexed)
  // Topic 2: bettor address padded to 32 bytes (indexed)
  const argumentTopics: Hex[] = [
    marketId,
    `0x000000000000000000000000${bettor.slice(2)}` as Hex,
  ];

  // Encode non-indexed params
  const data = encodeAbiParameters(
    parseAbiParameters('bool outcome, uint256 amount'),
    [outcome, amount]
  );

  return {
    id: BET_PLACED_EVENT_ID,
    argumentTopics,
    data,
  };
}

/**
 * Create MarketResolved event stream data
 */
export function createMarketResolvedEvent(
  marketId: Hex,
  winningOutcome: boolean,
  resolver: Address
): { id: string; argumentTopics: Hex[]; data: Hex } {
  // Topic 1: marketId (indexed)
  const argumentTopics: Hex[] = [marketId];

  // Encode non-indexed params
  const data = encodeAbiParameters(
    parseAbiParameters('bool winningOutcome, address resolver'),
    [winningOutcome, resolver]
  );

  return {
    id: MARKET_RESOLVED_EVENT_ID,
    argumentTopics,
    data,
  };
}
