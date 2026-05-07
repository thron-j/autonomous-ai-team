/**
 * REAL-TIME LLM COLLABORATION SERVER
 * Actual API calls with live streaming to frontend
 */

const express = require('express');
const cors = require('cors');
const path = require('path');
const LLMCommunicationHub = require('./LLM_COMMUNICATION_HUB');
// const { PromptOptimizer } = require('./PROMPT_OPTIMIZER'); // Module not found, commenting out

const app = express();
const PORT = 3003;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

// Store active connections for SSE
const clients = new Set();

// LLM Hub instance
let hub = null;
// let optimizer = new PromptOptimizer(); // Commenting out as module not found

// Initialize hub on startup
async function initializeHub() {
    hub = new LLMCommunicationHub();
    const success = await hub.initialize();
    if (success) {
        console.log('✅ LLM Hub initialized successfully');
        broadcastToClients({ type: 'status', message: 'Hub initialized', status: 'ready' });
    } else {
        console.error('❌ Failed to initialize hub');
        broadcastToClients({ type: 'status', message: 'Hub initialization failed', status: 'error' });
    }
    return success;
}

// SSE endpoint for real-time updates
app.get('/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    
    // Add client to set
    clients.add(res);
    
    // Send initial connection message
    res.write(`data: ${JSON.stringify({ type: 'connected', message: 'Connected to LLM Hub' })}\n\n`);
    
    // Remove client on disconnect
    req.on('close', () => {
        clients.delete(res);
    });
});

// Broadcast to all connected clients
function broadcastToClients(data) {
    const message = `data: ${JSON.stringify(data)}\n\n`;
    clients.forEach(client => {
        client.write(message);
    });
}

// API endpoint to start collaboration
app.post('/collaborate', async (req, res) => {
    const { task } = req.body;
    
    if (!hub) {
        const initialized = await initializeHub();
        if (!initialized) {
            return res.status(500).json({ error: 'Hub not initialized' });
        }
    }
    
    try {
        // Start collaboration with real-time updates
        broadcastToClients({ 
            type: 'start', 
            model: 'claude', 
            message: 'Starting collaboration...' 
        });
        
        // Claude analyzes the task
        const optimizedTask = optimizer.optimizePrompt(task, 'CLAUDE');
        broadcastToClients({ 
            type: 'message', 
            model: 'claude', 
            message: `Analyzing: ${task.substring(0, 50)}...`,
            status: 'processing'
        });
        
        // Delegate to team
        const delegation = await delegateWithUpdates(task);
        
        // Execute in parallel with real-time updates
        const responses = await executeWithUpdates(delegation);
        
        // Synthesize results
        broadcastToClients({ 
            type: 'message', 
            model: 'consensus', 
            message: 'Synthesizing responses...',
            status: 'processing'
        });
        
        const consensus = await hub.synthesizeResponses(responses);
        
        // Final consensus
        broadcastToClients({ 
            type: 'complete', 
            model: 'consensus', 
            message: 'Collaboration complete',
            result: consensus,
            cost: hub.costTracker.total,
            tokens: hub.tokenCount
        });
        
        res.json({ 
            success: true, 
            result: consensus,
            cost: hub.costTracker.total,
            tokens: hub.tokenCount
        });
        
    } catch (error) {
        console.error('Collaboration error:', error);
        broadcastToClients({ 
            type: 'error', 
            message: error.message 
        });
        res.status(500).json({ error: error.message });
    }
});

// Delegate with real-time updates
async function delegateWithUpdates(task) {
    const delegation = {
        LLAMA: `Generate code fix for: ${task}`,
        GROK: `Optimize performance for: ${task}`,
        GEMINI: `Create tests for: ${task}`,
        CHATGPT_MINI: `UI improvements for: ${task}`,
        COPILOT: `Review patterns in: ${task}`
    };
    
    // Broadcast delegation
    Object.entries(delegation).forEach(([model, subtask]) => {
        broadcastToClients({ 
            type: 'delegate', 
            model: model.toLowerCase(), 
            message: subtask.substring(0, 50) + '...'
        });
    });
    
    return delegation;
}

// Execute with real-time updates
async function executeWithUpdates(delegation) {
    const promises = Object.entries(delegation).map(async ([model, task]) => {
        if (model === 'CLAUDE') return null;
        
        const modelKey = model.toLowerCase();
        
        // Start processing
        broadcastToClients({ 
            type: 'processing', 
            model: modelKey, 
            message: 'Processing...',
            status: 'active'
        });
        
        try {
            // Make actual API call
            const response = await hub.models[model].processMessage({
                role: 'user',
                content: task
            });
            
            // Broadcast success
            broadcastToClients({ 
                type: 'response', 
                model: modelKey, 
                message: response ? response.substring(0, 100) : 'Complete',
                status: 'success'
            });
            
            // Update token count
            const tokens = optimizer.estimateTokens(task + (response || ''));
            hub.tokenCount += tokens;
            
            // Update cost
            const cost = calculateCost(model, tokens);
            hub.costTracker.total += cost;
            hub.costTracker.byModel[model] = (hub.costTracker.byModel[model] || 0) + cost;
            
            broadcastToClients({ 
                type: 'stats', 
                tokens: hub.tokenCount,
                cost: hub.costTracker.total
            });
            
            return { model, response };
            
        } catch (error) {
            // Broadcast error
            broadcastToClients({ 
                type: 'error', 
                model: modelKey, 
                message: error.message,
                status: 'error'
            });
            return { model, error: error.message };
        }
    });
    
    return Promise.all(promises);
}

// Calculate cost per model
function calculateCost(model, tokens) {
    const rates = {
        LLAMA: 0.0002,      // $0.20 per 1M tokens
        GROK: 0.01,         // Flat rate
        GEMINI: 0,          // Free via GitHub
        CHATGPT_MINI: 0,    // Free via GitHub  
        COPILOT: 0          // Subscription
    };
    
    return (tokens / 1000) * (rates[model] || 0);
}

// API status endpoint
app.get('/status', async (req, res) => {
    const status = {
        hub: hub ? 'initialized' : 'not initialized',
        models: {}
    };
    
    if (hub) {
        for (const [key, model] of Object.entries(hub.models)) {
            try {
                // Quick ping test
                const result = await model.processMessage({ 
                    role: 'system', 
                    content: 'ping' 
                });
                status.models[key] = 'connected';
            } catch (error) {
                status.models[key] = 'disconnected';
            }
        }
    }
    
    res.json(status);
});

// Serve the HTML interface
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'realtime-llm-hub.html'));
});

// Start server
app.listen(PORT, async () => {
    console.log(`\n${'='.repeat(60)}`);
    console.log(`🚀 REAL-TIME LLM HUB SERVER`);
    console.log(`${'='.repeat(60)}`);
    console.log(`📡 Server running at http://localhost:${PORT}`);
    console.log(`🌐 Open browser to see real-time collaboration`);
    console.log(`${'='.repeat(60)}\n`);
    
    // Initialize hub on startup
    await initializeHub();
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\n👋 Shutting down server...');
    clients.forEach(client => {
        client.write(`data: ${JSON.stringify({ type: 'shutdown' })}\n\n`);
        client.end();
    });
    process.exit(0);
});