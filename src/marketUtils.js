/**
 * Market utility functions extracted from index.html for testability.
 * These are the pure logic functions used for market data, price calculation,
 * spread computation, and search/filter operations.
 */

const marketItems = [
    { s: 'XAUUSD', n: 'Gold', p: 2715.40, cat: 'metals' },
    { s: 'XAGUSD', n: 'Silver', p: 31.80, cat: 'metals' },
    { s: 'BTCUSD', n: 'Bitcoin', p: 96420.50, cat: 'crypto' },
    { s: 'ETHUSD', n: 'Ethereum', p: 2680.20, cat: 'crypto' },
    { s: 'SOLUSD', n: 'Solana', p: 188.40, cat: 'crypto' },
    { s: 'BNBUSD', n: 'Binance Coin', p: 625.10, cat: 'crypto' },
    { s: 'DOGEUSD', n: 'Dogecoin', p: 0.38, cat: 'crypto' },
    { s: 'XRPUSD', n: 'Ripple', p: 2.45, cat: 'crypto' },
    { s: 'LTCUSD', n: 'Litecoin', p: 112.30, cat: 'crypto' },
    { s: 'ADAUSD', n: 'Cardano', p: 1.08, cat: 'crypto' },
    { s: 'LINKUSD', n: 'Chainlink', p: 22.40, cat: 'crypto' },
    { s: 'EURUSD', n: 'Euro/USD', p: 1.0542, cat: 'forex' },
    { s: 'GBPUSD', n: 'Pound/USD', p: 1.2645, cat: 'forex' },
    { s: 'USDJPY', n: 'USD/Yen', p: 152.12, cat: 'forex' },
    { s: 'AUDUSD', n: 'AUD/USD', p: 0.6480, cat: 'forex' },
    { s: 'USDCAD', n: 'USD/CAD', p: 1.4020, cat: 'forex' },
    { s: 'USDCHF', n: 'USD/CHF', p: 0.8940, cat: 'forex' },
    { s: 'USOIL', n: 'Crude Oil', p: 78.42, cat: 'commodities' },
    { s: 'NGAS', n: 'Natural Gas', p: 2.45, cat: 'commodities' },
    { s: 'NAS100', n: 'Nasdaq 100', p: 18230.00, cat: 'indices' },
    { s: 'SPX500', n: 'S&P 500', p: 5120.40, cat: 'indices' },
    { s: 'GER40', n: 'DAX 40', p: 17850.00, cat: 'indices' },
    { s: 'UK100', n: 'FTSE 100', p: 7920.00, cat: 'indices' },
    { s: 'QQQ', n: 'Invesco ETF', p: 430.20, cat: 'etf' },
    { s: 'SPY', n: 'S&P 500 ETF', p: 510.50, cat: 'etf' }
];

/**
 * Calculate the spread for a given symbol based on its category.
 * @param {string} symbol - The trading symbol (e.g. 'BTCUSD')
 * @param {Array} items - Market items array (defaults to marketItems)
 * @returns {number} The spread value
 */
function getSpread(symbol, items = marketItems) {
    const item = items.find(m => m.s === symbol);
    if (!item) return 0;

    switch (item.cat) {
        case 'forex': return 0.0002;
        case 'metals': return 0.05;
        case 'crypto': return item.p * 0.0005;
        default: return 0.1;
    }
}

/**
 * Search/filter market items by query string.
 * @param {string} query - Search query
 * @param {Array} items - Market items array (defaults to marketItems)
 * @returns {Array} Filtered market items
 */
function searchMarket(query, items = marketItems) {
    query = query.toUpperCase();
    if (!query) return [];

    const filtered = items.filter(i => i.s.includes(query) || i.n.toUpperCase().includes(query));

    if (filtered.length === 0 && query.length > 2) {
        filtered.push({ s: query, n: 'Global Asset', p: 0, cat: 'other', custom: true });
    }

    return filtered;
}

/**
 * Filter market items by category.
 * @param {string} filter - Category filter ('all', 'crypto', 'forex', etc.)
 * @param {Array} items - Market items array (defaults to marketItems)
 * @returns {Array} Filtered items
 */
function filterByCategory(filter, items = marketItems) {
    if (filter === 'all') return items;
    return items.filter(item => item.cat === filter);
}

/**
 * Calculate the buy and sell prices from a mid price and spread.
 * @param {number} midPrice - The mid/current price
 * @param {number} spread - The spread value
 * @returns {{buyPrice: number, sellPrice: number}}
 */
function calculateBuySellPrices(midPrice, spread) {
    return {
        buyPrice: midPrice + spread,
        sellPrice: midPrice - spread
    };
}

/**
 * Get the decimal precision for a given category.
 * @param {string} category - Market category
 * @returns {number} Number of decimal places
 */
function getPrecision(category) {
    return category === 'forex' ? 4 : 2;
}

/**
 * Calculate the required margin for a trade.
 * @param {number} price - Entry price
 * @param {number} lot - Lot size
 * @param {number} leverage - Leverage ratio (default 500)
 * @returns {number} Required margin
 */
function calculateRequiredMargin(price, lot, leverage = 500) {
    return (price * lot * 100) / leverage;
}

/**
 * Calculate PnL for an open trade.
 * @param {Object} trade - Trade object with type, entryPrice, lot
 * @param {number} exitPrice - Current exit price
 * @param {string} category - Market category
 * @returns {number} Profit/Loss value
 */
function calculatePnL(trade, exitPrice, category) {
    let multiplier = 100;
    if (category === 'forex') multiplier = 10000;
    if (category === 'crypto') multiplier = 1;
    if (category === 'metals') multiplier = 100;

    if (trade.manualPnL !== undefined) return trade.manualPnL;

    return trade.type === 'BUY'
        ? (exitPrice - trade.entryPrice) * trade.lot * multiplier
        : (trade.entryPrice - exitPrice) * trade.lot * multiplier;
}

/**
 * Determine if a trade should be auto-closed based on SL/TP.
 * @param {Object} trade - Trade object
 * @param {number} exitPrice - Current exit price
 * @returns {boolean} Whether the trade should be closed
 */
function shouldAutoClose(trade, exitPrice) {
    if (trade.type === 'BUY') {
        if (trade.takeProfit && exitPrice >= trade.takeProfit) return true;
        if (trade.stopLoss && exitPrice <= trade.stopLoss) return true;
    } else {
        if (trade.takeProfit && exitPrice <= trade.takeProfit) return true;
        if (trade.stopLoss && exitPrice >= trade.stopLoss) return true;
    }
    return false;
}

/**
 * Check if a pending order should be activated.
 * @param {number} liveMidPrice - Current market mid-price
 * @param {number} entryPrice - Pending order entry price
 * @param {number} spread - Spread value
 * @returns {boolean} Whether the pending order should activate
 */
function shouldActivatePendingOrder(liveMidPrice, entryPrice, spread) {
    return Math.abs(liveMidPrice - entryPrice) <= spread;
}

/**
 * Validate SL/TP values for a trade.
 * @param {string} type - 'BUY' or 'SELL'
 * @param {number} price - Entry price
 * @param {number} sl - Stop loss value
 * @param {number} tp - Take profit value
 * @returns {{valid: boolean, error: string|null}}
 */
function validateSlTp(type, price, sl, tp) {
    if (isNaN(sl) || isNaN(tp)) {
        return { valid: false, error: "Please enter SL and TP values" };
    }
    if (type === 'BUY') {
        if (tp <= price) return { valid: false, error: "Buy TP must be above entry price" };
        if (sl >= price) return { valid: false, error: "Buy SL must be below entry price" };
    } else {
        if (tp >= price) return { valid: false, error: "Sell TP must be below entry price" };
        if (sl <= price) return { valid: false, error: "Sell SL must be above entry price" };
    }
    return { valid: true, error: null };
}

module.exports = {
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
};
