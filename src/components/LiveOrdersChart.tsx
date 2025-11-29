import { useMemo } from 'react';
import type { BetRecord } from '@/hooks/useBetHistory';
import { formatEther } from 'viem';

interface LiveOrdersChartProps {
  bets: BetRecord[];
  currentPrice?: number;
}

interface OrderLevel {
  price: number;
  favorVolume: number;
  againstVolume: number;
}

export default function LiveOrdersChart({ bets, currentPrice = 50 }: LiveOrdersChartProps) {
  const orderLevels = useMemo(() => {
    const step = 1; // Price increment (1% steps)

    // Round current price to nearest step for clean levels
    const basePrice = Math.round(currentPrice);

    // Create price levels around the current price
    const levels: { [key: number]: OrderLevel } = {};
    for (let i = -8; i <= 8; i++) {
      const price = basePrice + i;
      if (price >= 0 && price <= 100) { // Keep within 0-100% range
        levels[price] = {
          price,
          favorVolume: 0,
          againstVolume: 0,
        };
      }
    }

    // If we have bets, distribute them to price levels
    if (bets.length > 0) {
      bets.forEach((bet, index) => {
        const amount = Number(formatEther(bet.amount));

        // Distribute bets based on outcome and position
        // FAVOR bets go above current price, AGAINST bets go below
        const offset = Math.floor((index % 5) - 2); // -2 to +2 spread
        let targetPrice: number;

        if (bet.outcome) {
          // FAVOR bets - at or above current price
          targetPrice = basePrice + Math.max(0, offset);
        } else {
          // AGAINST bets - at or below current price
          targetPrice = basePrice + Math.min(0, offset);
        }

        // Ensure target is in our levels
        if (levels[targetPrice]) {
          if (bet.outcome) {
            levels[targetPrice].favorVolume += amount;
          } else {
            levels[targetPrice].againstVolume += amount;
          }
        }
      });
    }

    // Convert to array and sort by price (descending)
    const allLevels = Object.values(levels)
      .sort((a, b) => b.price - a.price);

    // Always show a reasonable number of levels
    return allLevels.slice(0, 12);
  }, [bets, currentPrice]);

  if (orderLevels.length === 0) {
    return (
      <div style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'rgba(255, 255, 255, 0.5)',
      }}>
        <h3 style={{ fontSize: '18px', marginBottom: '8px', fontWeight: '600' }}>Live Orders</h3>
        <div style={{ fontSize: '14px' }}>
          No orders to display yet...
        </div>
      </div>
    );
  }

  const maxVolume = Math.max(
    1, // Minimum of 1 to avoid division by zero
    ...orderLevels.map(l => Math.max(l.favorVolume, l.againstVolume))
  );

  const hasOrders = orderLevels.some(l => l.favorVolume > 0 || l.againstVolume > 0);

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {/* Chart Header */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr auto 1fr',
        gap: '16px',
        padding: '8px 0',
        borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
      }}>
        <div style={{ textAlign: 'right', fontSize: '12px', fontWeight: '600', color: '#FF47A6' }}>
          AGAINST
        </div>
        <div style={{ fontSize: '12px', fontWeight: '600', color: 'rgba(255, 255, 255, 0.5)' }}>
          PRICE
        </div>
        <div style={{ textAlign: 'left', fontSize: '12px', fontWeight: '600', color: '#00F5D4' }}>
          FAVOR
        </div>
      </div>

      {/* Chart Body */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '2px',
      }}>
        {orderLevels.map((level, index) => {
          const favorPercent = (level.favorVolume / maxVolume) * 100;
          const againstPercent = (level.againstVolume / maxVolume) * 100;
          const isCurrentPrice = Math.abs(level.price - currentPrice) < 0.5;

          return (
            <div
              key={index}
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr auto 1fr',
                gap: '8px',
                alignItems: 'center',
                padding: '2px 0',
                position: 'relative',
              }}
            >
              {/* Against (Sell) - Left Side */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', position: 'relative' }}>
                {level.againstVolume > 0 && (
                  <>
                    <div
                      style={{
                        position: 'absolute',
                        right: 0,
                        height: '20px',
                        width: `${againstPercent}%`,
                        background: 'linear-gradient(to left, rgba(255, 71, 166, 0.6), rgba(255, 71, 166, 0.2))',
                        borderRadius: '2px 0 0 2px',
                      }}
                    />
                    <span style={{
                      position: 'relative',
                      fontSize: '11px',
                      color: '#FF47A6',
                      paddingRight: '8px',
                      fontWeight: '500',
                    }}>
                      {level.againstVolume.toFixed(2)}
                    </span>
                  </>
                )}
              </div>

              {/* Price - Center */}
              <div
                style={{
                  fontSize: '11px',
                  fontWeight: isCurrentPrice ? '700' : '500',
                  color: isCurrentPrice ? '#00F5D4' : 'rgba(255, 255, 255, 0.7)',
                  background: isCurrentPrice ? 'rgba(0, 245, 212, 0.1)' : 'transparent',
                  padding: '2px 8px',
                  borderRadius: '4px',
                  border: isCurrentPrice ? '1px solid #00F5D4' : 'none',
                  minWidth: '60px',
                  textAlign: 'center',
                }}
              >
                {level.price.toFixed(2)}
              </div>

              {/* Favor (Buy) - Right Side */}
              <div style={{ display: 'flex', justifyContent: 'flex-start', alignItems: 'center', position: 'relative' }}>
                {level.favorVolume > 0 && (
                  <>
                    <div
                      style={{
                        position: 'absolute',
                        left: 0,
                        height: '20px',
                        width: `${favorPercent}%`,
                        background: 'linear-gradient(to right, rgba(0, 245, 212, 0.6), rgba(0, 245, 212, 0.2))',
                        borderRadius: '0 2px 2px 0',
                      }}
                    />
                    <span style={{
                      position: 'relative',
                      fontSize: '11px',
                      color: '#00F5D4',
                      paddingLeft: '8px',
                      fontWeight: '500',
                    }}>
                      {level.favorVolume.toFixed(2)}
                    </span>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        gap: '24px',
        padding: '8px 0',
        borderTop: '1px solid rgba(255, 255, 255, 0.1)',
        fontSize: '11px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <div style={{
            width: '12px',
            height: '12px',
            borderRadius: '50%',
            background: '#00F5D4',
          }} />
          <span style={{ color: 'rgba(255, 255, 255, 0.7)' }}>FAVOR</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <div style={{
            width: '12px',
            height: '12px',
            borderRadius: '50%',
            background: '#FF47A6',
          }} />
          <span style={{ color: 'rgba(255, 255, 255, 0.7)' }}>AGAINST</span>
        </div>
      </div>

      <div style={{
        padding: '8px 12px',
        background: 'rgba(255, 255, 255, 0.05)',
        borderRadius: '6px',
        fontSize: '11px',
        color: 'rgba(255, 255, 255, 0.5)',
        textAlign: 'center',
      }}>
        {hasOrders
          ? `${bets.length} bet${bets.length !== 1 ? 's' : ''} placed • Live updates`
          : 'No bets yet • Place the first bet to populate the order book'
        }
      </div>
    </div>
  );
}
