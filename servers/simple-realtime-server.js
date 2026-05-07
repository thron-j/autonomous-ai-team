
const express = require('express');
const cors = require('cors');
const app = express();
const PORT = 3003;

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

app.get('/health', (req, res) => {
    res.json({ status: 'AI Super Team Server Online', timestamp: new Date() });
});

app.get('/', (req, res) => {
    res.send(`
        <html>
        <head><title>AI Super Team Dashboard</title></head>
        <body>
            <h1>AI Super Team - Real-time Dashboard</h1>
            <p>Team Status: ONLINE</p>
            <ul>
                <li>Claude: Lead Architect - ONLINE</li>
                <li>Grok: Performance Optimizer - ONLINE</li>
                <li>Llama 70B: Code Specialist - ONLINE</li>
                <li>Gemini: Testing Engineer - ONLINE</li>
                <li>ChatGPT: Documentation - ONLINE</li>
                <li>Copilot: Code Quality - ONLINE</li>
            </ul>
        </body>
        </html>
    `);
});

app.listen(PORT, () => {
    console.log(`Real-time server listening on port ${PORT}`);
});
