import { SDK } from '@somnia-chain/streams';
import { createPublicClient, createWalletClient, http, webSocket } from 'viem';
import { somniaTestnet } from './somnia-chain';
import type { Account } from 'viem';

const RPC_URL = process.env.NEXT_PUBLIC_RPC_URL || 'https://dream-rpc.somnia.network';
const RPC_WS = process.env.NEXT_PUBLIC_RPC_WS || 'wss://dream-rpc.somnia.network/ws';

export function getPublicClient() {
  return createPublicClient({
    chain: somniaTestnet,
    transport: http(RPC_URL),
  });
}

export function getWebSocketClient() {
  return createPublicClient({
    chain: somniaTestnet,
    transport: webSocket(RPC_WS),
  });
}

export function getWalletClient(account: Account) {
  return createWalletClient({
    account,
    chain: somniaTestnet,
    transport: http(RPC_URL),
  });
}

export function getSomniaSDK(walletClient?: any) {
  return new SDK({
    public: getPublicClient(),
    wallet: walletClient,
  });
}

/**
 * Get SDK with WebSocket transport for real-time subscriptions
 * Note: This requires browser environment with WebSocket support
 */
export function getSomniaWebSocketSDK(walletClient?: any) {
  if (typeof window === 'undefined') {
    console.warn('WebSocket SDK requires browser environment');
    return null;
  }

  try {
    const wsClient = getWebSocketClient();
    return new SDK({
      public: wsClient,
      wallet: walletClient,
    });
  } catch (err) {
    console.error('Failed to create WebSocket SDK:', err);
    return null;
  }
}
