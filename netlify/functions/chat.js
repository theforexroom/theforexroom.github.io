const ALLOWED_ORIGINS = [
    'https://theforexroom.github.io',
    'https://theforexroom.netlify.app'
];

const MAX_BODY_SIZE = 10000; // 10 KB limit
const MAX_CONTENT_LENGTH = 5000; // Max characters in user message

function getCorsHeaders(origin) {
    const allowedOrigin = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
    return {
        'Access-Control-Allow-Origin': allowedOrigin,
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Max-Age': '86400',
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
    };
}

exports.handler = async (event, context) => {
    const origin = event.headers.origin || event.headers.Origin || '';
    const corsHeaders = getCorsHeaders(origin);

    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 204, headers: corsHeaders, body: '' };
    }

    if (event.httpMethod !== 'POST') {
        return { statusCode: 405, headers: corsHeaders, body: 'Method Not Allowed' };
    }

    const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
    if (!GEMINI_API_KEY) {
        return {
            statusCode: 500,
            headers: corsHeaders,
            body: JSON.stringify({ error: 'Server configuration error' })
        };
    }

    if (!event.body || event.body.length > MAX_BODY_SIZE) {
        return {
            statusCode: 400,
            headers: corsHeaders,
            body: JSON.stringify({ error: 'Invalid or oversized request body' })
        };
    }

    let parsed;
    try {
        parsed = JSON.parse(event.body);
    } catch (e) {
        return {
            statusCode: 400,
            headers: corsHeaders,
            body: JSON.stringify({ error: 'Invalid JSON' })
        };
    }

    if (!parsed.contents || !Array.isArray(parsed.contents) || parsed.contents.length === 0) {
        return {
            statusCode: 400,
            headers: corsHeaders,
            body: JSON.stringify({ error: 'Missing or invalid contents field' })
        };
    }

    const firstContent = parsed.contents[0];
    if (!firstContent.parts || !Array.isArray(firstContent.parts) || firstContent.parts.length === 0) {
        return {
            statusCode: 400,
            headers: corsHeaders,
            body: JSON.stringify({ error: 'Missing or invalid parts field' })
        };
    }

    const textPart = firstContent.parts[0].text;
    if (typeof textPart !== 'string' || textPart.length > MAX_CONTENT_LENGTH) {
        return {
            statusCode: 400,
            headers: corsHeaders,
            body: JSON.stringify({ error: 'Invalid or oversized text content' })
        };
    }

    const sanitizedBody = JSON.stringify({
        contents: [{ parts: [{ text: textPart }] }]
    });

    const url = `https://generativelanguage.googleapis.com/v1/models/gemini-3.1-flash-lite:generateContent?key=${GEMINI_API_KEY}`;

    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: sanitizedBody
        });

        const data = await response.json();
        return {
            statusCode: response.status,
            headers: corsHeaders,
            body: JSON.stringify(data)
        };
    } catch (error) {
        return {
            statusCode: 500,
            headers: corsHeaders,
            body: JSON.stringify({ error: 'Failed to connect to Gemini API' })
        };
    }
};
