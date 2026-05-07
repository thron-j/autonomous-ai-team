/**
 * LIVE TEAM SERVER WITH REAL-TIME DISPLAY
 * Shows actual API calls and responses in browser
 */

const express = require('express');
const cors = require('cors');
const LLMCommunicationHub = require('./LLM_COMMUNICATION_HUB');
const path = require('path');

const app = express();
const PORT = 3456;

app.use(cors());
app.use(express.json());
app.use(express.static('.'));

// Store active connections for SSE
const clients = new Set();

// SSE endpoint for real-time updates
app.get('/events', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    
    clients.add(res);
    console.log(`👁️ Display connected. Total displays: ${clients.size}`);
    
    // Send initial connection message
    res.write(`data: ${JSON.stringify({
        type: 'connected',
        message: 'Display connected to live team server',
        timestamp: new Date().toISOString()
    })}\n\n`);
    
    req.on('close', () => {
        clients.delete(res);
        console.log(`Display disconnected. Remaining: ${clients.size}`);
    });
});

// Broadcast to all connected displays
function broadcast(data) {
    const message = `data: ${JSON.stringify(data)}\n\n`;
    clients.forEach(client => client.write(message));
}

// Initialize hub
let hub = null;

async function initializeHub() {
    hub = new LLMCommunicationHub();
    
    // Override processMessage for each model to broadcast events
    const models = ['LLAMA', 'GROK', 'GEMINI', 'CHATGPT_MINI', 'COPILOT'];
    
    for (const modelName of models) {
        if (hub.models[modelName]) {
            const original = hub.models[modelName].processMessage;
            
            hub.models[modelName].processMessage = async function(msg) {
                // Broadcast API call start
                broadcast({
                    type: 'api_call',
                    model: modelName,
                    status: 'calling',
                    message: msg.content.substring(0, 100) + '...',
                    timestamp: new Date().toISOString()
                });
                
                try {
                    // Make actual API call
                    const response = await original.call(this, msg);
                    
                    // Broadcast response
                    broadcast({
                        type: 'api_response',
                        model: modelName,
                        status: 'success',
                        response: response ? response.substring(0, 200) + '...' : 'No response',
                        timestamp: new Date().toISOString()
                    });
                    
                    return response;
                } catch (error) {
                    // Broadcast error
                    broadcast({
                        type: 'api_response',
                        model: modelName,
                        status: 'error',
                        error: error.message,
                        timestamp: new Date().toISOString()
                    });
                    throw error;
                }
            };
        }
    }
    
    await hub.initialize();
    broadcast({
        type: 'hub_ready',
        message: 'LLM Hub initialized and ready',
        models: Object.keys(hub.models)
    });
}

// API endpoint to trigger team collaboration
app.post('/collaborate', async (req, res) => {
    const { task } = req.body;
    
    if (!hub) {
        await initializeHub();
    }
    
    broadcast({
        type: 'collaboration_start',
        task: task,
        timestamp: new Date().toISOString()
    });
    
    // Claude's delegation
    const delegation = {
        LLAMA: `Code implementation for: ${task}`,
        GROK: `Performance optimization for: ${task}`,
        GEMINI: `Test creation for: ${task}`,
        CHATGPT_MINI: `Documentation for: ${task}`,
        COPILOT: `Code review for: ${task}`
    };
    
    broadcast({
        type: 'delegation',
        leader: 'CLAUDE',
        delegation: delegation,
        timestamp: new Date().toISOString()
    });
    
    // Execute in parallel with real API calls
    const promises = Object.entries(delegation).map(async ([model, subtask]) => {
        if (model === 'CLAUDE') return null;
        
        try {
            const response = await hub.models[model].processMessage({
                role: 'user',
                content: subtask
            });
            
            return { model, response, status: 'success' };
        } catch (error) {
            return { model, error: error.message, status: 'error' };
        }
    });
    
    const results = await Promise.all(promises);
    
    broadcast({
        type: 'collaboration_complete',
        results: results.filter(r => r !== null),
        timestamp: new Date().toISOString()
    });
    
    res.json({ success: true, results });
});

// Serve the display HTML
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'realtime-display.html'));
});

// Start server
app.listen(PORT, () => {
    console.log(`
╔════════════════════════════════════════╗
║   LIVE TEAM SERVER RUNNING             ║
║   Open: http://localhost:${PORT}         ║
║   Watch real API calls in browser      ║
╚════════════════════════════════════════╝
    `);
    
    initializeHub().then(() => {
        console.log('✅ Hub initialized, ready for real API calls');
    });
});