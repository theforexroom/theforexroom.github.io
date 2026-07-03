/**
 * Unit tests for netlify/functions/chat.js
 * Tests the Gemini API proxy serverless function.
 */

const { handler } = require('../netlify/functions/chat');

// Mock global fetch
global.fetch = jest.fn();

describe('Netlify Chat Function', () => {
    const originalEnv = process.env;

    beforeEach(() => {
        jest.resetAllMocks();
        process.env = { ...originalEnv, GEMINI_API_KEY: 'test-api-key-123' };
    });

    afterAll(() => {
        process.env = originalEnv;
    });

    describe('HTTP Method Validation', () => {
        it('should reject GET requests with 405', async () => {
            const event = { httpMethod: 'GET', body: null };
            const result = await handler(event, {});
            expect(result.statusCode).toBe(405);
            expect(result.body).toBe('Method Not Allowed');
        });

        it('should reject PUT requests with 405', async () => {
            const event = { httpMethod: 'PUT', body: '{}' };
            const result = await handler(event, {});
            expect(result.statusCode).toBe(405);
            expect(result.body).toBe('Method Not Allowed');
        });

        it('should reject DELETE requests with 405', async () => {
            const event = { httpMethod: 'DELETE', body: null };
            const result = await handler(event, {});
            expect(result.statusCode).toBe(405);
            expect(result.body).toBe('Method Not Allowed');
        });

        it('should reject PATCH requests with 405', async () => {
            const event = { httpMethod: 'PATCH', body: '{}' };
            const result = await handler(event, {});
            expect(result.statusCode).toBe(405);
            expect(result.body).toBe('Method Not Allowed');
        });
    });

    describe('Successful POST requests', () => {
        it('should forward request body to Gemini API and return response', async () => {
            const mockGeminiResponse = {
                candidates: [{ content: { parts: [{ text: 'Hello from AI' }] } }]
            };
            global.fetch.mockResolvedValueOnce({
                status: 200,
                json: async () => mockGeminiResponse
            });

            const requestBody = JSON.stringify({
                contents: [{ parts: [{ text: 'Hello' }] }]
            });

            const event = { httpMethod: 'POST', body: requestBody };
            const result = await handler(event, {});

            expect(result.statusCode).toBe(200);
            expect(JSON.parse(result.body)).toEqual(mockGeminiResponse);
        });

        it('should call the correct Gemini API endpoint with the API key', async () => {
            global.fetch.mockResolvedValueOnce({
                status: 200,
                json: async () => ({ candidates: [] })
            });

            const event = { httpMethod: 'POST', body: '{"contents":[]}' };
            await handler(event, {});

            expect(global.fetch).toHaveBeenCalledWith(
                'https://generativelanguage.googleapis.com/v1/models/gemini-3.1-flash-lite:generateContent?key=test-api-key-123',
                expect.objectContaining({
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: '{"contents":[]}'
                })
            );
        });

        it('should pass through non-200 status codes from Gemini API', async () => {
            const errorResponse = { error: { message: 'Rate limited' } };
            global.fetch.mockResolvedValueOnce({
                status: 429,
                json: async () => errorResponse
            });

            const event = { httpMethod: 'POST', body: '{}' };
            const result = await handler(event, {});

            expect(result.statusCode).toBe(429);
            expect(JSON.parse(result.body)).toEqual(errorResponse);
        });

        it('should pass through 400 Bad Request from Gemini API', async () => {
            const errorResponse = { error: { message: 'Invalid request' } };
            global.fetch.mockResolvedValueOnce({
                status: 400,
                json: async () => errorResponse
            });

            const event = { httpMethod: 'POST', body: '{"invalid": true}' };
            const result = await handler(event, {});

            expect(result.statusCode).toBe(400);
            expect(JSON.parse(result.body)).toEqual(errorResponse);
        });
    });

    describe('Error handling', () => {
        it('should return 500 when fetch throws a network error', async () => {
            global.fetch.mockRejectedValueOnce(new Error('Network timeout'));

            const event = { httpMethod: 'POST', body: '{}' };
            const result = await handler(event, {});

            expect(result.statusCode).toBe(500);
            expect(JSON.parse(result.body)).toEqual({
                error: 'Failed to connect to Gemini API'
            });
        });

        it('should return 500 when fetch throws a DNS error', async () => {
            global.fetch.mockRejectedValueOnce(new Error('ENOTFOUND'));

            const event = { httpMethod: 'POST', body: '{}' };
            const result = await handler(event, {});

            expect(result.statusCode).toBe(500);
            expect(JSON.parse(result.body)).toEqual({
                error: 'Failed to connect to Gemini API'
            });
        });

        it('should return 500 when response.json() throws', async () => {
            global.fetch.mockResolvedValueOnce({
                status: 200,
                json: async () => { throw new Error('Invalid JSON'); }
            });

            const event = { httpMethod: 'POST', body: '{}' };
            const result = await handler(event, {});

            expect(result.statusCode).toBe(500);
            expect(JSON.parse(result.body)).toEqual({
                error: 'Failed to connect to Gemini API'
            });
        });
    });

    describe('API Key usage', () => {
        it('should use GEMINI_API_KEY from environment', async () => {
            process.env.GEMINI_API_KEY = 'my-secret-key';
            global.fetch.mockResolvedValueOnce({
                status: 200,
                json: async () => ({})
            });

            const event = { httpMethod: 'POST', body: '{}' };
            await handler(event, {});

            expect(global.fetch).toHaveBeenCalledWith(
                expect.stringContaining('key=my-secret-key'),
                expect.anything()
            );
        });

        it('should handle undefined API key gracefully', async () => {
            delete process.env.GEMINI_API_KEY;
            global.fetch.mockResolvedValueOnce({
                status: 200,
                json: async () => ({})
            });

            const event = { httpMethod: 'POST', body: '{}' };
            await handler(event, {});

            expect(global.fetch).toHaveBeenCalledWith(
                expect.stringContaining('key=undefined'),
                expect.anything()
            );
        });
    });
});
