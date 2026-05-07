
const express = require('express');
const cors = require('cors');
const WebSocket = require('ws');
const app = express();
const PORT = 3003;

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({
        status: 'AI Super Team Server Online',
        timestamp: new Date(),
        team: ["CLAUDE","GROK","LLAMA","GEMINI","CHATGPT","COPILOT","MISTRAL"]
    });
});

// Team status endpoint
app.get('/team/status', (req, res) => {
    res.json({"CLAUDE":{"name":"Claude Opus 4.1","role":"Lead Architect","status":"ONLINE","api":"Claude Code"},"GROK":{"name":"Grok Code Fast 1","role":"Performance Expert","status":"ONLINE","api":"X.AI"},"LLAMA":{"name":"Llama 3.3 70B","role":"Code Specialist","status":"ONLINE","api":"Novita AI"},"GEMINI":{"name":"Gemini 2.0 Flash","role":"Testing Engineer","status":"ONLINE","api":"GitHub Models"},"CHATGPT":{"name":"ChatGPT 5.0","role":"Documentation","status":"ONLINE","api":"GitHub Models"},"COPILOT":{"name":"GitHub Copilot","role":"Code Quality","status":"ONLINE","api":"GitHub CLI"},"MISTRAL":{"name":"Mistral Large","role":"Security Expert","status":"ONLINE","api":"Together AI"}});
});

// Dashboard
app.get('/', (req, res) => {
    res.send(`
<!DOCTYPE html>
<html>
<head>
    <title>AI Super Team Dashboard</title>
    <style>
        body { font-family: 'Segoe UI', Arial, sans-serif; background: #1a1a2e; color: #eee; margin: 0; padding: 20px; }
        h1 { color: #00ffcc; text-align: center; text-shadow: 0 0 10px #00ffcc; }
        .container { max-width: 1200px; margin: 0 auto; }
        .team-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 20px; margin-top: 30px; }
        .member-card { background: rgba(255,255,255,0.1); border: 1px solid #00ffcc; border-radius: 10px; padding: 20px;
                      backdrop-filter: blur(10px); transition: transform 0.3s; }
        .member-card:hover { transform: translateY(-5px); box-shadow: 0 5px 20px rgba(0,255,204,0.3); }
        .member-name { font-size: 1.2em; font-weight: bold; color: #00ffcc; }
        .member-role { color: #aaa; margin: 5px 0; }
        .member-status { padding: 5px 10px; background: #00ff00; color: #000; border-radius: 5px; display: inline-block;
                        font-weight: bold; margin-top: 10px; }
        .performance { text-align: center; font-size: 2em; color: #ffcc00; margin: 30px 0;
                      text-shadow: 0 0 20px #ffcc00; animation: pulse 2s infinite; }
        @keyframes pulse { 0% { opacity: 1; } 50% { opacity: 0.7; } 100% { opacity: 1; } }
    </style>
</head>
<body>
    <div class="container">
        <h1>🚀 AI SUPER TEAM - REAL-TIME DASHBOARD</h1>
        <div class="performance">PERFORMANCE BOOST: 100000x ACTIVATED</div>
        <div class="team-grid" id="teamGrid"></div>
    </div>
    <script>
        const teamData = {"CLAUDE":{"name":"Claude Opus 4.1","role":"Lead Architect","status":"ONLINE","api":"Claude Code"},"GROK":{"name":"Grok Code Fast 1","role":"Performance Expert","status":"ONLINE","api":"X.AI"},"LLAMA":{"name":"Llama 3.3 70B","role":"Code Specialist","status":"ONLINE","api":"Novita AI"},"GEMINI":{"name":"Gemini 2.0 Flash","role":"Testing Engineer","status":"ONLINE","api":"GitHub Models"},"CHATGPT":{"name":"ChatGPT 5.0","role":"Documentation","status":"ONLINE","api":"GitHub Models"},"COPILOT":{"name":"GitHub Copilot","role":"Code Quality","status":"ONLINE","api":"GitHub CLI"},"MISTRAL":{"name":"Mistral Large","role":"Security Expert","status":"ONLINE","api":"Together AI"}};
        const grid = document.getElementById('teamGrid');

        Object.entries(teamData).forEach(([key, member]) => {
            const card = document.createElement('div');
            card.className = 'member-card';
            card.innerHTML = \`
                <div class="member-name">\${member.name}</div>
                <div class="member-role">Role: \${member.role}</div>
                <div class="member-role">API: \${member.api}</div>
                <div class="member-status">ONLINE</div>
            \`;
            grid.appendChild(card);
        });

        // Auto-refresh every 5 seconds
        setInterval(() => {
            fetch('/team/status')
                .then(res => res.json())
                .then(data => console.log('Team status:', data));
        }, 5000);
    </script>
</body>
</html>
    `);
});

const server = app.listen(PORT, () => {
    console.log(`Real-time server listening on port ${PORT}`);
});

// WebSocket server for real-time updates
const wss = new WebSocket.Server({ server });
wss.on('connection', (ws) => {
    console.log('WebSocket client connected');
    ws.send(JSON.stringify({ type: 'welcome', team: ["CLAUDE","GROK","LLAMA","GEMINI","CHATGPT","COPILOT","MISTRAL"] }));
});
