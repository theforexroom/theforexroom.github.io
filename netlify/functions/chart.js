const SYMBOLS = {
    XAUUSD: 'GC=F',
    XAGUSD: 'SI=F',
    USOIL: 'CL=F',
    NGAS: 'NG=F',
    NAS100: '^NDX',
    SPX500: '^GSPC',
    GER40: '^GDAXI',
    UK100: '^FTSE',
    QQQ: 'QQQ',
    SPY: 'SPY',
    EURUSD: 'EURUSD=X',
    GBPUSD: 'GBPUSD=X',
    USDJPY: 'JPY=X',
    AUDUSD: 'AUDUSD=X',
    USDCAD: 'CAD=X',
    USDCHF: 'CHF=X'
};

const INTERVALS = {
    '1': { interval: '1m', range: '5d' },
    '5': { interval: '5m', range: '5d' },
    '15': { interval: '15m', range: '5d' },
    '60': { interval: '60m', range: '1mo' },
    D: { interval: '1d', range: '3mo' }
};

exports.handler = async (event) => {
    const headers = {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=15, s-maxage=15',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type'
    };

    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 204, headers, body: '' };
    }

    if (event.httpMethod !== 'GET') {
        return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method Not Allowed' }) };
    }

    const params = event.queryStringParameters || {};
    const yahooSymbol = SYMBOLS[params.symbol];
    const settings = INTERVALS[params.interval];
    if (!yahooSymbol || !settings) {
        return { statusCode: 400, headers, body: JSON.stringify({ error: 'Unsupported market or interval.' }) };
    }

    const url = 'https://query1.finance.yahoo.com/v8/finance/chart/' +
        encodeURIComponent(yahooSymbol) + '?interval=' + settings.interval + '&range=' + settings.range;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
        const response = await fetch(url, {
            headers: { 'User-Agent': 'Mozilla/5.0' },
            signal: controller.signal
        });
        if (!response.ok) {
            return { statusCode: 502, headers, body: JSON.stringify({ error: 'Historical market data is unavailable.' }) };
        }

        const payload = await response.json();
        const result = payload?.chart?.result?.[0];
        const quote = result?.indicators?.quote?.[0];
        if (!result?.timestamp || !quote) {
            return { statusCode: 502, headers, body: JSON.stringify({ error: 'No historical candles were returned.' }) };
        }

        const candles = result.timestamp.map((time, index) => ({
            time: Number(time) * 1000,
            open: Number(quote.open?.[index]),
            high: Number(quote.high?.[index]),
            low: Number(quote.low?.[index]),
            close: Number(quote.close?.[index])
        })).filter(candle => Number.isFinite(candle.time) && candle.open > 0 && candle.high > 0 &&
            candle.low > 0 && candle.close > 0).slice(-200);

        if (!candles.length) {
            return { statusCode: 502, headers, body: JSON.stringify({ error: 'No historical candles were returned.' }) };
        }

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({ candles, source: 'Yahoo Finance historical data', timestamp: Date.now() })
        };
    } catch (error) {
        const statusCode = error?.name === 'AbortError' ? 504 : 502;
        const message = statusCode === 504
            ? 'Historical market data request timed out.'
            : 'Historical market data is unavailable.';
        return { statusCode, headers, body: JSON.stringify({ error: message }) };
    } finally {
        clearTimeout(timer);
    }
};
