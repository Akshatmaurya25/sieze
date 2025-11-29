import '../styles/globals.css';
import '@rainbow-me/rainbowkit/styles.css';
import type { AppProps } from 'next/app';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { WagmiProvider } from 'wagmi';
import { RainbowKitProvider } from '@rainbow-me/rainbowkit';
import { ThemeProvider } from '@/contexts/ThemeContext';

import { config } from '../wagmi';

const client = new QueryClient();

function MyApp({ Component, pageProps }: AppProps) {
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={client}>
        <RainbowKitProvider>
          <ThemeProvider>
            <div style={{ position: 'relative', minHeight: '100vh' }}>
              {/* Animated background blobs */}
              <div
                style={{
                  position: 'fixed',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: '100%',
                  zIndex: 0,
                  pointerEvents: 'none',
                  overflow: 'hidden',
                  background: '#0A0F1E',
                }}
                aria-hidden="true"
              >
                <div
                  style={{
                    position: 'absolute',
                    width: '900px',
                    height: '900px',
                    borderRadius: '50%',
                    background: 'radial-gradient(circle, rgba(255, 71, 166, 0.25) 0%, transparent 60%)',
                    top: '-300px',
                    left: '-300px',
                    filter: 'blur(60px)',
                    animation: 'blob1 20s ease-in-out infinite',
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    width: '800px',
                    height: '800px',
                    borderRadius: '50%',
                    background: 'radial-gradient(circle, rgba(0, 245, 212, 0.2) 0%, transparent 60%)',
                    bottom: '-200px',
                    right: '-200px',
                    filter: 'blur(60px)',
                    animation: 'blob2 25s ease-in-out infinite',
                  }}
                />
              </div>
              {/* Main content */}
              <div style={{ position: 'relative', zIndex: 1 }}>
                <Component {...pageProps} />
              </div>
            </div>
          </ThemeProvider>
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}

export default MyApp;
