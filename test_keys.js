import fs from 'fs';

const envContent = fs.readFileSync('.env.local', 'utf-8');
const keys = envContent
    .split('\n')
    .find(line => line.startsWith('VITE_GEMINI_API_KEY='))
    ?.replace('VITE_GEMINI_API_KEY=', '')
    .split(',')
    .map(k => k.trim())
    .filter(k => k !== '') || [];

const model = 'gemini-flash-latest';

async function testKeys() {
    console.log(`Testing ${keys.length} keys with model: ${model} via Fetch\n`);

    for (let i = 0; i < keys.length; i++) {
        const key = keys[i];
        try {
            const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ contents: [{ parts: [{ text: "Hi" }] }] })
            });
            const data = await response.json();

            if (response.ok && data.candidates) {
                console.log(`[PASS] Key ${i + 1}: ${key.slice(0, 8)}...${key.slice(-4)}`);
            } else {
                const msg = data.error?.message || JSON.stringify(data);
                console.log(`[FAIL] Key ${i + 1}: ${key.slice(0, 8)}...${key.slice(-4)} - ${msg}`);
            }
        } catch (err) {
            console.log(`[ERROR] Key ${i + 1}: ${key.slice(0, 8)}...${key.slice(-4)} - ${err.message}`);
        }
    }
}

testKeys();
