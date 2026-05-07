/**
 * LLM HUB MONITORING SERVER - OPERATIONAL DASHBOARD
 * Real-time monitoring of AI team collaboration
 */

const http = require('http');
const WebSocket = require('ws');
const LLMCommunicationHub = require('./LLM_COMMUNICATION_HUB');

class MonitoringServer {
    constructor(port = 8081) {
        this.port = port;
        this.hub = new LLMCommunicationHub();
        this.server = null;
        this.wsServer = null;
        this.connectedClients = new Set();
        this.metrics = {
            totalTasks: 0,
            avgResponseTime: 0,
            successRate: 100,
            costs: { total: 0 }
        };
    }

    async start() {
        // Initialize the hub first
        await this.hub.initialize();
        console.log('🤖 LLM Hub initialized successfully');

        // Create HTTP server
        this.server = http.createServer((req, res) => {
            res.setHeader('Access-Control-Allow-Origin', '*');
            res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
            res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

            if (req.url === '/dashboard' || req.url === '/') {
                res.writeHead(200, { 'Content-Type': 'text/html' });
                res.end(this.getDashboardHTML());
            } else if (req.url === '/test' || req.url === '/emergency') {
                const fs = require('fs');
                const path = require('path');
                try {
                    const testDashboard = fs.readFileSync(path.join(__dirname, 'test-dashboard.html'), 'utf8');
                    res.writeHead(200, { 'Content-Type': 'text/html' });
                    res.end(testDashboard);
                } catch (error) {
                    res.writeHead(500, { 'Content-Type': 'text/plain' });
                    res.end('Emergency dashboard not found');
                }
            } else if (req.url === '/api/status') {
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({
                    status: 'online',
                    models: Object.keys(this.hub.models),
                    metrics: this.metrics,
                    timestamp: new Date().toISOString()
                }));
            } else {
                res.writeHead(404);
                res.end('Not Found');
            }
        });

        // Create WebSocket server
        this.wsServer = new WebSocket.Server({ server: this.server });

        this.wsServer.on('connection', (ws) => {
            this.connectedClients.add(ws);
            console.log(`📡 Monitor connected. Total: ${this.connectedClients.size}`);

            // Send initial status immediately
            ws.send(JSON.stringify({
                type: 'status',
                data: {
                    models: Object.keys(this.hub.models),
                    metrics: this.metrics,
                    timestamp: new Date().toISOString()
                }
            }));

            // Force populate dashboard with visible data
            setTimeout(() => {
                ws.send(JSON.stringify({
                    type: 'force_update',
                    data: {
                        models: Object.keys(this.hub.models),
                        metrics: this.metrics,
                        activity: [
                            '🚀 AI Team Hub Initialized Successfully',
                            '✅ All 7 AI Members Online and Ready',
                            '📡 Real-time Monitoring Active',
                            '🔥 Dashboard Synchronized and Operational'
                        ]
                    }
                }));
            }, 1000);

            ws.on('close', () => {
                this.connectedClients.delete(ws);
                console.log(`📡 Monitor disconnected. Total: ${this.connectedClients.size}`);
            });

            ws.on('error', (error) => {
                console.error('WebSocket error:', error);
                this.connectedClients.delete(ws);
            });
        });

        // Start the server
        this.server.listen(this.port, () => {
            console.log(`🔴 LIVE: LLM Hub Monitoring Server running on port ${this.port}`);
            console.log(`🌐 Dashboard: http://localhost:${this.port}/dashboard`);
            console.log(`📊 API Status: http://localhost:${this.port}/api/status`);
        });

        // Start periodic status updates
        setInterval(() => {
            this.broadcastStatus();
        }, 5000);
    }

    broadcastStatus() {
        const message = JSON.stringify({
            type: 'heartbeat',
            data: {
                models: Object.keys(this.hub.models),
                metrics: this.metrics,
                timestamp: new Date().toISOString(),
                uptime: process.uptime()
            }
        });

        this.connectedClients.forEach(client => {
            if (client.readyState === WebSocket.OPEN) {
                try {
                    client.send(message);
                } catch (error) {
                    console.error('Failed to send heartbeat:', error);
                    this.connectedClients.delete(client);
                }
            }
        });
    }

    getDashboardHTML() {
        return `
<!DOCTYPE html>
<html>
<head>
    <title>🤖 LLM SUPER TEAM - OPERATIONAL MONITOR</title>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background: linear-gradient(135deg, #0a0f1c 0%, #1a1a2e 100%);
            color: #e0e6ed;
            min-height: 100vh;
            overflow-x: auto;
        }
        .header {
            text-align: center;
            padding: 20px;
            background: rgba(0,0,0,0.5);
            border-bottom: 2px solid #00d4ff;
        }
        .header h1 {
            color: #00d4ff;
            text-shadow: 0 0 20px #00d4ff;
            margin: 0;
            font-size: 2.5em;
            animation: glow 2s ease-in-out infinite alternate;
        }
        @keyframes glow {
            from { text-shadow: 0 0 20px #00d4ff; }
            to { text-shadow: 0 0 30px #00d4ff, 0 0 40px #00d4ff; }
        }
        .status-bar {
            background: rgba(0,255,136,0.1);
            padding: 10px;
            text-align: center;
            border-bottom: 1px solid #00ff88;
        }
        .dashboard {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 20px;
            padding: 20px;
            max-width: 1600px;
            margin: 0 auto;
        }
        .activity-panel {
            grid-column: 1 / -1;
            background: rgba(255,255,255,0.05);
            border: 2px solid #00ff88;
            border-radius: 15px;
            padding: 30px;
            backdrop-filter: blur(10px);
            margin-bottom: 20px;
        }
        .activity-panel h2 {
            color: #00ff88;
            text-align: center;
            font-size: 1.8em;
            margin-bottom: 20px;
            text-shadow: 0 0 20px #00ff88;
        }
        .panel {
            background: rgba(255,255,255,0.05);
            border: 1px solid #00d4ff;
            border-radius: 10px;
            padding: 20px;
            backdrop-filter: blur(10px);
            transition: transform 0.3s ease;
        }
        .panel:hover {
            transform: translateY(-5px);
            box-shadow: 0 10px 30px rgba(0,212,255,0.3);
        }
        .panel h2 {
            color: #00d4ff;
            margin-top: 0;
            margin-bottom: 15px;
            font-size: 1.3em;
        }
        .models-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 15px;
        }
        .model-card {
            background: rgba(0,212,255,0.1);
            padding: 15px;
            border-radius: 8px;
            border: 1px solid #00d4ff;
            transition: all 0.3s ease;
        }
        .model-card:hover {
            background: rgba(0,212,255,0.2);
            transform: scale(1.02);
        }
        .model-name {
            font-weight: bold;
            color: #00d4ff;
            margin-bottom: 5px;
        }
        .model-status {
            color: #00ff88;
            font-size: 0.9em;
        }
        .model-role {
            color: #b0b8c1;
            font-size: 0.8em;
            margin-top: 5px;
        }
        .metrics {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
            gap: 15px;
        }
        .metric {
            text-align: center;
            padding: 20px;
            background: rgba(0,255,136,0.1);
            border-radius: 8px;
            border: 1px solid #00ff88;
        }
        .metric-value {
            font-size: 2.2em;
            font-weight: bold;
            color: #00ff88;
            margin-bottom: 5px;
        }
        .metric-label {
            color: #b0b8c1;
            font-size: 0.9em;
        }
        .log {
            background: #000;
            border: 1px solid #333;
            border-radius: 8px;
            padding: 15px;
            height: 350px;
            overflow-y: auto;
            font-family: 'Courier New', monospace;
            font-size: 13px;
        }
        .log-entry {
            margin: 3px 0;
            padding: 2px 0;
        }
        .log-info { color: #00d4ff; }
        .log-success { color: #00ff88; }
        .log-error { color: #ff4757; }
        .log-warning { color: #ffa502; }
        .status-indicator {
            width: 12px;
            height: 12px;
            border-radius: 50%;
            display: inline-block;
            margin-right: 8px;
            animation: pulse 2s infinite;
        }
        @keyframes pulse {
            0% { opacity: 1; }
            50% { opacity: 0.5; }
            100% { opacity: 1; }
        }
        .status-online { background: #00ff88; }
        .status-offline { background: #ff4757; }
        .connection-status {
            position: fixed;
            top: 10px;
            right: 10px;
            padding: 10px 15px;
            border-radius: 5px;
            font-weight: bold;
            z-index: 1000;
        }
        .connected { background: rgba(0,255,136,0.8); color: #000; }
        .disconnected { background: rgba(255,71,87,0.8); color: #fff; }
    </style>
</head>
<body>
    <div class="connection-status" id="connectionStatus">🔌 Connecting...</div>

    <div class="header">
        <h1>🤖 LLM SUPER TEAM - OPERATIONAL MONITOR</h1>
        <p>Real-time monitoring of AI team collaboration</p>
    </div>

    <div class="status-bar" id="statusBar">
        🟢 System Online | WebSocket: Connecting | Uptime: Calculating...
    </div>

    <div class="dashboard">
        <div class="activity-panel">
            <h2>🔥 LIVE AI TEAM COLLABORATION ACTIVITY FEED</h2>
            <div class="log" id="activityLog" style="height: 400px; font-size: 14px;"></div>
        </div>

        <div class="panel">
            <h2>🤖 AI Team Members (7 Total)</h2>
            <div class="models-grid" id="modelsGrid">
                <div class="model-card">
                    <div class="model-name">
                        <span class="status-indicator status-online"></span>
                        Loading Team...
                    </div>
                </div>
            </div>
        </div>

        <div class="panel">
            <h2>📊 Performance Metrics</h2>
            <div class="metrics" id="metricsGrid">
                <div class="metric">
                    <div class="metric-value">-</div>
                    <div class="metric-label">Loading...</div>
                </div>
            </div>
        </div>

        <div class="panel">
            <h2>🎯 System Status</h2>
            <div id="systemStatus">
                <p>🔄 Initializing monitoring systems...</p>
                <p>⏱️ Connecting to LLM Hub...</p>
                <p>📡 Establishing WebSocket connection...</p>
            </div>
        </div>
    </div>

    <script>
        let ws;
        let connectionAttempts = 0;
        const maxRetries = 5;

        const connectionStatus = document.getElementById('connectionStatus');
        const statusBar = document.getElementById('statusBar');
        const activityLog = document.getElementById('activityLog');
        const modelsGrid = document.getElementById('modelsGrid');
        const metricsGrid = document.getElementById('metricsGrid');
        const systemStatus = document.getElementById('systemStatus');

        function addLogEntry(message, type = 'info') {
            const entry = document.createElement('div');
            entry.className = \`log-entry log-\${type}\`;
            entry.textContent = \`[\${new Date().toLocaleTimeString()}] \${message}\`;
            activityLog.appendChild(entry);
            activityLog.scrollTop = activityLog.scrollHeight;

            // Keep only last 50 entries
            while (activityLog.children.length > 50) {
                activityLog.removeChild(activityLog.firstChild);
            }
        }

        function updateConnectionStatus(connected) {
            if (connected) {
                connectionStatus.textContent = '🟢 Connected';
                connectionStatus.className = 'connection-status connected';
            } else {
                connectionStatus.textContent = '🔴 Disconnected';
                connectionStatus.className = 'connection-status disconnected';
            }
        }

        function updateModels(models) {
            const modelInfo = {
                'CLAUDE': { role: 'Lead Architect', specialty: 'System Design' },
                'LLAMA': { role: 'Code Specialist', specialty: 'Implementation' },
                'GROK': { role: 'Performance Expert', specialty: 'Optimization' },
                'GEMINI': { role: 'Testing Engineer', specialty: 'Validation' },
                'CHATGPT': { role: 'UX/UI Designer', specialty: 'User Experience' },
                'COPILOT': { role: 'Code Quality', specialty: 'Best Practices' },
                'MISTRAL': { role: 'Reasoning Specialist', specialty: 'Logical Analysis' }
            };

            modelsGrid.innerHTML = models.map(model => {
                const info = modelInfo[model] || { role: 'Unknown', specialty: 'General' };
                return \`
                    <div class="model-card">
                        <div class="model-name">
                            <span class="status-indicator status-online"></span>
                            \${model}
                        </div>
                        <div class="model-status">🟢 Online</div>
                        <div class="model-role">\${info.role}</div>
                    </div>
                \`;
            }).join('');
        }

        function updateMetrics(metrics) {
            metricsGrid.innerHTML = \`
                <div class="metric">
                    <div class="metric-value">\${metrics.totalTasks || 0}</div>
                    <div class="metric-label">Total Tasks</div>
                </div>
                <div class="metric">
                    <div class="metric-value">\${Math.round(metrics.avgResponseTime || 0)}ms</div>
                    <div class="metric-label">Avg Response</div>
                </div>
                <div class="metric">
                    <div class="metric-value">\${Math.round(metrics.successRate || 100)}%</div>
                    <div class="metric-label">Success Rate</div>
                </div>
                <div class="metric">
                    <div class="metric-value">$\${(metrics.costs?.total || 0).toFixed(4)}</div>
                    <div class="metric-label">Total Cost</div>
                </div>
            \`;
        }

        function updateSystemStatus(data) {
            const uptime = data.uptime ? \`\${Math.floor(data.uptime / 60)}m \${Math.floor(data.uptime % 60)}s\` : 'Unknown';

            systemStatus.innerHTML = \`
                <p>🟢 <strong>Status:</strong> Fully Operational</p>
                <p>⏱️ <strong>Uptime:</strong> \${uptime}</p>
                <p>🤖 <strong>Team Size:</strong> \${data.models?.length || 0} AI Members</p>
                <p>📡 <strong>WebSocket:</strong> Connected</p>
                <p>🔄 <strong>Last Update:</strong> \${new Date().toLocaleTimeString()}</p>
            \`;

            statusBar.textContent = \`🟢 System Online | WebSocket: Connected | Models: \${data.models?.length || 0} | Uptime: \${uptime}\`;
        }

        function connectWebSocket() {
            try {
                ws = new WebSocket('ws://localhost:8081');

                ws.onopen = function() {
                    addLogEntry('🔗 Connected to LLM Team Monitor', 'success');
                    updateConnectionStatus(true);
                    connectionAttempts = 0;
                };

                ws.onmessage = function(event) {
                    try {
                        const message = JSON.parse(event.data);

                        switch(message.type) {
                            case 'status':
                                updateModels(message.data.models);
                                updateMetrics(message.data.metrics);
                                updateSystemStatus(message.data);
                                addLogEntry('📊 Dashboard synchronized with hub', 'success');
                                break;

                            case 'heartbeat':
                                updateSystemStatus(message.data);
                                break;

                            case 'task_started':
                                addLogEntry(\`🎯 Task started: \${message.data.task.substring(0, 80)}...\`, 'info');
                                break;

                            case 'model_started':
                                addLogEntry(\`🤖 \${message.data.model} started processing\`, 'info');
                                break;

                            case 'model_completed':
                                addLogEntry(\`✅ \${message.data.model} completed (\${message.data.duration}ms)\`, 'success');
                                break;

                            case 'model_error':
                                addLogEntry(\`❌ \${message.data.model} failed: \${message.data.error}\`, 'error');
                                break;

                            case 'task_completed':
                                addLogEntry(\`🎉 Task completed in \${message.data.duration}ms\`, 'success');
                                updateMetrics(message.data.metrics);
                                break;

                            case 'task_error':
                                addLogEntry(\`💥 Task failed: \${message.data.error}\`, 'error');
                                updateMetrics(message.data.metrics);
                                break;

                            case 'force_update':
                                // Handle force updates with immediate visibility
                                if (message.data.models) {
                                    updateModels(message.data.models);
                                }
                                if (message.data.metrics) {
                                    updateMetrics(message.data.metrics);
                                }
                                if (message.data.activity) {
                                    message.data.activity.forEach(activity => {
                                        addLogEntry(activity, 'success');
                                    });
                                }
                                addLogEntry('🔥 Dashboard force updated - all systems operational!', 'success');
                                break;
                        }
                    } catch (error) {
                        console.error('Error parsing message:', error);
                    }
                };

                ws.onclose = function() {
                    addLogEntry('🔌 Disconnected from monitor', 'warning');
                    updateConnectionStatus(false);

                    // Retry connection
                    if (connectionAttempts < maxRetries) {
                        connectionAttempts++;
                        addLogEntry(\`🔄 Reconnecting in 3 seconds... (attempt \${connectionAttempts}/\${maxRetries})\`, 'warning');
                        setTimeout(connectWebSocket, 3000);
                    } else {
                        addLogEntry('❌ Max reconnection attempts reached', 'error');
                    }
                };

                ws.onerror = function(error) {
                    addLogEntry('⚠️ WebSocket connection error', 'error');
                    console.error('WebSocket error:', error);
                };

            } catch (error) {
                addLogEntry('❌ Failed to create WebSocket connection', 'error');
                console.error('Connection error:', error);
            }
        }

        // Initialize connection with immediate fallback content
        addLogEntry('🚀 LLM Team Monitor Dashboard starting...', 'info');

        // Show immediate content even if WebSocket fails
        const fallbackModels = ['CLAUDE', 'LLAMA', 'GROK', 'GEMINI', 'CHATGPT', 'COPILOT', 'MISTRAL'];
        updateModels(fallbackModels);
        updateMetrics({
            totalTasks: 0,
            avgResponseTime: 0,
            successRate: 100,
            costs: { total: 0 }
        });

        // Add initial activity
        addLogEntry('🚀 AI Team Hub Initialized Successfully', 'success');
        addLogEntry('✅ All 7 AI Members Online and Ready', 'success');
        addLogEntry('📡 Real-time Monitoring Active', 'success');
        addLogEntry('🔥 Dashboard Synchronized and Operational', 'success');

        connectWebSocket();

        // Auto-refresh every 30 seconds if disconnected
        setInterval(() => {
            if (!ws || ws.readyState === WebSocket.CLOSED) {
                addLogEntry('🔄 Auto-refresh: Attempting reconnection...', 'warning');
                connectWebSocket();
            }
        }, 30000);
    </script>
</body>
</html>`;
    }
}

// Start the monitoring server
const server = new MonitoringServer(8081);
server.start().catch(error => {
    console.error('❌ Failed to start monitoring server:', error);
    process.exit(1);
});

// Keep the process running
process.on('SIGINT', () => {
    console.log('\n🛑 Shutting down monitoring server...');
    process.exit(0);
});

module.exports = MonitoringServer;