/**
 * Unit tests for src/marketUtils.js
 * Tests market data logic: spread calculation, search, PnL, SL/TP validation.
 */

const {
    marketItems,
    getSpread,
    searchMarket,
    filterByCategory,
    calculateBuySellPrices,
    getPrecision,
    calculateRequiredMargin,
    calculatePnL,
    shouldAutoClose,
    shouldActivatePendingOrder,
    validateSlTp
} = require('../src/marketUtils');

describe('getSpread', () => {
    it('should return 0.0002 for forex pairs', () => {
        expect(getSpread('EURUSD')).toBe(0.0002);
        expect(getSpread('GBPUSD')).toBe(0.0002);
        expect(getSpread('USDJPY')).toBe(0.0002);
    });

    it('should return 0.05 for metals', () => {
        expect(getSpread('XAUUSD')).toBe(0.05);
        expect(getSpread('XAGUSD')).toBe(0.05);
    });

    it('should return 0.05% of price for crypto', () => {
        const btcSpread = getSpread('BTCUSD');
        const btcItem = marketItems.find(m => m.s === 'BTCUSD');
        expect(btcSpread).toBeCloseTo(btcItem.p * 0.0005);
    });

    it('should return 0.1 for other categories (indices, commodities, etf)', () => {
        expect(getSpread('NAS100')).toBe(0.1);
        expect(getSpread('USOIL')).toBe(0.1);
        expect(getSpread('QQQ')).toBe(0.1);
    });

    it('should return 0 for unknown symbols', () => {
        expect(getSpread('UNKNOWN')).toBe(0);
        expect(getSpread('')).toBe(0);
    });

    it('should work with custom items array', () => {
        const custom = [{ s: 'TEST', n: 'Test', p: 100, cat: 'forex' }];
        expect(getSpread('TEST', custom)).toBe(0.0002);
    });
});

describe('searchMarket', () => {
    it('should return empty array for empty query', () => {
        expect(searchMarket('')).toEqual([]);
    });

    it('should find items by symbol (case-insensitive)', () => {
        const result = searchMarket('btc');
        expect(result.length).toBe(1);
        expect(result[0].s).toBe('BTCUSD');
    });

    it('should find items by name', () => {
        const result = searchMarket('gold');
        expect(result.length).toBe(1);
        expect(result[0].s).toBe('XAUUSD');
    });

    it('should find multiple matches', () => {
        const result = searchMarket('usd');
        expect(result.length).toBeGreaterThan(1);
    });

    it('should return all crypto items for "crypto" search on symbol/name', () => {
        const result = searchMarket('USD');
        result.forEach(item => {
            expect(item.s.includes('USD') || item.n.toUpperCase().includes('USD')).toBe(true);
        });
    });

    it('should return a custom "discover" item for unmatched queries > 2 chars', () => {
        const result = searchMarket('AAPL');
        expect(result.length).toBe(1);
        expect(result[0].s).toBe('AAPL');
        expect(result[0].custom).toBe(true);
        expect(result[0].cat).toBe('other');
    });

    it('should NOT return custom item for short unmatched queries', () => {
        const result = searchMarket('ZZ');
        expect(result.length).toBe(0);
    });

    it('should match partial symbol names', () => {
        const result = searchMarket('SOL');
        expect(result.some(r => r.s === 'SOLUSD')).toBe(true);
    });
});

describe('filterByCategory', () => {
    it('should return all items when filter is "all"', () => {
        const result = filterByCategory('all');
        expect(result.length).toBe(marketItems.length);
    });

    it('should return only crypto items', () => {
        const result = filterByCategory('crypto');
        expect(result.length).toBeGreaterThan(0);
        result.forEach(item => expect(item.cat).toBe('crypto'));
    });

    it('should return only forex items', () => {
        const result = filterByCategory('forex');
        expect(result.length).toBeGreaterThan(0);
        result.forEach(item => expect(item.cat).toBe('forex'));
    });

    it('should return only metals items', () => {
        const result = filterByCategory('metals');
        expect(result.length).toBe(2);
        result.forEach(item => expect(item.cat).toBe('metals'));
    });

    it('should return only indices items', () => {
        const result = filterByCategory('indices');
        result.forEach(item => expect(item.cat).toBe('indices'));
    });

    it('should return empty array for non-existent category', () => {
        const result = filterByCategory('stocks');
        expect(result.length).toBe(0);
    });
});

describe('calculateBuySellPrices', () => {
    it('should add spread to get buy price and subtract for sell', () => {
        const { buyPrice, sellPrice } = calculateBuySellPrices(100, 0.5);
        expect(buyPrice).toBe(100.5);
        expect(sellPrice).toBe(99.5);
    });

    it('should handle zero spread', () => {
        const { buyPrice, sellPrice } = calculateBuySellPrices(50000, 0);
        expect(buyPrice).toBe(50000);
        expect(sellPrice).toBe(50000);
    });

    it('should handle decimal precision for forex', () => {
        const { buyPrice, sellPrice } = calculateBuySellPrices(1.0542, 0.0002);
        expect(buyPrice).toBeCloseTo(1.0544);
        expect(sellPrice).toBeCloseTo(1.0540);
    });
});

describe('getPrecision', () => {
    it('should return 4 for forex', () => {
        expect(getPrecision('forex')).toBe(4);
    });

    it('should return 2 for non-forex categories', () => {
        expect(getPrecision('crypto')).toBe(2);
        expect(getPrecision('metals')).toBe(2);
        expect(getPrecision('indices')).toBe(2);
        expect(getPrecision('commodities')).toBe(2);
    });
});

describe('calculateRequiredMargin', () => {
    it('should calculate margin with default 1:500 leverage', () => {
        // (price * lot * 100) / 500
        const margin = calculateRequiredMargin(96420, 0.10);
        expect(margin).toBeCloseTo((96420 * 0.10 * 100) / 500);
    });

    it('should calculate margin with custom leverage', () => {
        const margin = calculateRequiredMargin(1000, 1.0, 100);
        expect(margin).toBe((1000 * 1.0 * 100) / 100);
    });

    it('should return 0 for zero lot size', () => {
        expect(calculateRequiredMargin(1000, 0)).toBe(0);
    });

    it('should handle small lot sizes', () => {
        const margin = calculateRequiredMargin(2715, 0.01);
        expect(margin).toBeCloseTo((2715 * 0.01 * 100) / 500);
    });
});

describe('calculatePnL', () => {
    it('should calculate positive PnL for a winning BUY trade', () => {
        const trade = { type: 'BUY', entryPrice: 100, lot: 1.0 };
        const pnl = calculatePnL(trade, 110, 'crypto');
        // (110 - 100) * 1.0 * 1 = 10
        expect(pnl).toBe(10);
    });

    it('should calculate negative PnL for a losing BUY trade', () => {
        const trade = { type: 'BUY', entryPrice: 100, lot: 1.0 };
        const pnl = calculatePnL(trade, 90, 'crypto');
        expect(pnl).toBe(-10);
    });

    it('should calculate positive PnL for a winning SELL trade', () => {
        const trade = { type: 'SELL', entryPrice: 100, lot: 1.0 };
        const pnl = calculatePnL(trade, 90, 'crypto');
        // (100 - 90) * 1.0 * 1 = 10
        expect(pnl).toBe(10);
    });

    it('should calculate negative PnL for a losing SELL trade', () => {
        const trade = { type: 'SELL', entryPrice: 100, lot: 1.0 };
        const pnl = calculatePnL(trade, 110, 'crypto');
        expect(pnl).toBe(-10);
    });

    it('should use forex multiplier (10000)', () => {
        const trade = { type: 'BUY', entryPrice: 1.0540, lot: 0.10 };
        const pnl = calculatePnL(trade, 1.0550, 'forex');
        // (1.0550 - 1.0540) * 0.10 * 10000 = 1.0
        expect(pnl).toBeCloseTo(1.0);
    });

    it('should use metals multiplier (100)', () => {
        const trade = { type: 'BUY', entryPrice: 2700, lot: 0.10 };
        const pnl = calculatePnL(trade, 2710, 'metals');
        // (2710 - 2700) * 0.10 * 100 = 100
        expect(pnl).toBeCloseTo(100);
    });

    it('should return manualPnL if defined', () => {
        const trade = { type: 'BUY', entryPrice: 100, lot: 1.0, manualPnL: 500 };
        const pnl = calculatePnL(trade, 200, 'crypto');
        expect(pnl).toBe(500);
    });

    it('should use default multiplier (100) for other categories', () => {
        const trade = { type: 'BUY', entryPrice: 78.00, lot: 1.0 };
        const pnl = calculatePnL(trade, 80.00, 'commodities');
        // (80 - 78) * 1.0 * 100 = 200
        expect(pnl).toBeCloseTo(200);
    });
});

describe('shouldAutoClose', () => {
    it('should trigger close when BUY hits take profit', () => {
        const trade = { type: 'BUY', takeProfit: 110, stopLoss: 90 };
        expect(shouldAutoClose(trade, 110)).toBe(true);
        expect(shouldAutoClose(trade, 115)).toBe(true);
    });

    it('should trigger close when BUY hits stop loss', () => {
        const trade = { type: 'BUY', takeProfit: 110, stopLoss: 90 };
        expect(shouldAutoClose(trade, 90)).toBe(true);
        expect(shouldAutoClose(trade, 85)).toBe(true);
    });

    it('should NOT trigger close when BUY is between SL and TP', () => {
        const trade = { type: 'BUY', takeProfit: 110, stopLoss: 90 };
        expect(shouldAutoClose(trade, 100)).toBe(false);
        expect(shouldAutoClose(trade, 109.99)).toBe(false);
        expect(shouldAutoClose(trade, 90.01)).toBe(false);
    });

    it('should trigger close when SELL hits take profit', () => {
        const trade = { type: 'SELL', takeProfit: 90, stopLoss: 110 };
        expect(shouldAutoClose(trade, 90)).toBe(true);
        expect(shouldAutoClose(trade, 85)).toBe(true);
    });

    it('should trigger close when SELL hits stop loss', () => {
        const trade = { type: 'SELL', takeProfit: 90, stopLoss: 110 };
        expect(shouldAutoClose(trade, 110)).toBe(true);
        expect(shouldAutoClose(trade, 115)).toBe(true);
    });

    it('should NOT trigger when SL/TP are null', () => {
        const trade = { type: 'BUY', takeProfit: null, stopLoss: null };
        expect(shouldAutoClose(trade, 9999999)).toBe(false);
    });

    it('should handle only TP set (no SL)', () => {
        const trade = { type: 'BUY', takeProfit: 110, stopLoss: null };
        expect(shouldAutoClose(trade, 110)).toBe(true);
        expect(shouldAutoClose(trade, 50)).toBe(false);
    });

    it('should handle only SL set (no TP)', () => {
        const trade = { type: 'BUY', takeProfit: null, stopLoss: 90 };
        expect(shouldAutoClose(trade, 200)).toBe(false);
        expect(shouldAutoClose(trade, 90)).toBe(true);
    });
});

describe('shouldActivatePendingOrder', () => {
    it('should activate when price equals entry', () => {
        expect(shouldActivatePendingOrder(100, 100, 0.5)).toBe(true);
    });

    it('should activate when price is within spread of entry', () => {
        expect(shouldActivatePendingOrder(100.3, 100, 0.5)).toBe(true);
    });

    it('should NOT activate when price is beyond spread', () => {
        expect(shouldActivatePendingOrder(101, 100, 0.5)).toBe(false);
    });

    it('should handle negative difference', () => {
        expect(shouldActivatePendingOrder(99.8, 100, 0.5)).toBe(true);
        expect(shouldActivatePendingOrder(99, 100, 0.5)).toBe(false);
    });
});

describe('validateSlTp', () => {
    it('should reject NaN values', () => {
        const result = validateSlTp('BUY', 100, NaN, NaN);
        expect(result.valid).toBe(false);
        expect(result.error).toBe("Please enter SL and TP values");
    });

    it('should reject BUY TP below entry', () => {
        const result = validateSlTp('BUY', 100, 90, 95);
        expect(result.valid).toBe(false);
        expect(result.error).toBe("Buy TP must be above entry price");
    });

    it('should reject BUY TP equal to entry', () => {
        const result = validateSlTp('BUY', 100, 90, 100);
        expect(result.valid).toBe(false);
    });

    it('should reject BUY SL above entry', () => {
        const result = validateSlTp('BUY', 100, 105, 110);
        expect(result.valid).toBe(false);
        expect(result.error).toBe("Buy SL must be below entry price");
    });

    it('should reject BUY SL equal to entry', () => {
        const result = validateSlTp('BUY', 100, 100, 110);
        expect(result.valid).toBe(false);
    });

    it('should accept valid BUY SL/TP', () => {
        const result = validateSlTp('BUY', 100, 90, 110);
        expect(result.valid).toBe(true);
        expect(result.error).toBeNull();
    });

    it('should reject SELL TP above entry', () => {
        const result = validateSlTp('SELL', 100, 110, 105);
        expect(result.valid).toBe(false);
        expect(result.error).toBe("Sell TP must be below entry price");
    });

    it('should reject SELL SL below entry', () => {
        const result = validateSlTp('SELL', 100, 95, 90);
        expect(result.valid).toBe(false);
        expect(result.error).toBe("Sell SL must be above entry price");
    });

    it('should accept valid SELL SL/TP', () => {
        const result = validateSlTp('SELL', 100, 110, 90);
        expect(result.valid).toBe(true);
        expect(result.error).toBeNull();
    });
});
