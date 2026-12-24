const ALLOWED_ORIGIN = 'https://starflowgroup-cmd.github.io';
const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';

function jsonResponse(body, status, origin) {
    const headers = {
        'Cache-Control': 'no-store',
        'Content-Type': 'application/json; charset=utf-8',
        'Vary': 'Origin'
    };

    if (origin === ALLOWED_ORIGIN) {
        headers['Access-Control-Allow-Origin'] = ALLOWED_ORIGIN;
        headers['Access-Control-Allow-Methods'] = 'POST, OPTIONS';
        headers['Access-Control-Allow-Headers'] = 'Content-Type';
    }

    return new Response(JSON.stringify(body), { status, headers });
}

export default {
    async fetch(request, env) {
        const origin = request.headers.get('Origin');
        if (origin !== ALLOWED_ORIGIN) {
            return jsonResponse({ error: 'Forbidden' }, 403, origin);
        }

        if (request.method === 'OPTIONS') {
            return new Response(null, {
                status: 204,
                headers: {
                    'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
                    'Access-Control-Allow-Methods': 'POST, OPTIONS',
                    'Access-Control-Allow-Headers': 'Content-Type',
                    'Access-Control-Max-Age': '86400',
                    'Vary': 'Origin'
                }
            });
        }

        if (request.method !== 'POST') {
            return jsonResponse({ error: 'Method not allowed' }, 405, origin);
        }

        if (!env.OPENROUTER_API_KEY) {
            return jsonResponse({ error: 'Chat service is not configured' }, 503, origin);
        }

        if (!request.headers.get('Content-Type')?.toLowerCase().includes('application/json')) {
            return jsonResponse({ error: 'Expected JSON request' }, 415, origin);
        }

        let payload;
        try {
            payload = await request.json();
        } catch {
            return jsonResponse({ error: 'Invalid JSON request' }, 400, origin);
        }

        if (!payload || typeof payload !== 'object' || Array.isArray(payload) ||
            typeof payload.message !== 'string' || !payload.message.trim() || payload.message.length > 2000) {
            return jsonResponse({ error: 'Message must contain 1 to 2000 characters' }, 400, origin);
        }

        let upstream;
        try {
            upstream = await fetch(OPENROUTER_URL, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${env.OPENROUTER_API_KEY}`,
                    'Content-Type': 'application/json',
                    'HTTP-Referer': ALLOWED_ORIGIN,
                    'X-Title': 'StarFlow Group'
                },
                body: JSON.stringify({
                    model: 'openrouter/free',
                    messages: [
                        {
                            role: 'system',
                            content: 'You are Arise, the assistant for StarFlow Group in Gauteng, South Africa. Give concise, helpful answers about the company services. Do not invent prices, guarantees, hours, or availability. If you do not know, direct the user to call or WhatsApp +27 74 487 2602. Reply in plain text.'
                        },
                        { role: 'user', content: payload.message.trim() }
                    ]
                })
            });
        } catch {
            return jsonResponse({ error: 'Chat service is temporarily unavailable' }, 502, origin);
        }

        if (!upstream.ok) {
            return jsonResponse({ error: 'Chat service is temporarily unavailable' }, 502, origin);
        }

        let data;
        try {
            data = await upstream.json();
        } catch {
            return jsonResponse({ error: 'Chat service returned an invalid response' }, 502, origin);
        }

        const reply = data.choices?.[0]?.message?.content;
        if (typeof reply !== 'string' || !reply.trim()) {
            return jsonResponse({ error: 'Chat service returned no response' }, 502, origin);
        }

        return jsonResponse({ reply: reply.trim() }, 200, origin);
    }
};
