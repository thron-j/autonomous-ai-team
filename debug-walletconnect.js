/**
 * WALLETCONNECT DEBUG - DeepSeek Targeted Analysis
 * Diagnoses why WalletConnect modules aren't being exposed to renderer
 */

const fs = require('fs').promises;
const path = require('path');
const axios = require('axios');

const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY;
const CLIENT_DIR = 'E:/VFT_POUW/VFTCHAIN_PRODUCTION_FINAL/01_CUSTOMER_CLIENT/customer-client-3.1-optimus';

// Files to analyze
const FILES_TO_ANALYZE = [
    'preload-optimus.js',
    'src/services/walletconnect-init-browser.js',
    'src/services/walletconnect-solana-browser.js',
    'main.js'
];

async function callDeepSeek(prompt, context) {
    try {
        console.log('[DeepSeek] Analyzing...');
        const response = await axios.post('https://api.deepseek.com/chat/completions', {
            model: 'deepseek-chat',
            messages: [{
                role: 'system',
                content: 'You are an expert Electron and WalletConnect debugger with 650 reasoning parameters. Analyze the code and provide specific, actionable fixes.'
            }, {
                role: 'user',
                content: `${prompt}\n\n${context}`
            }],
            temperature: 0.1,
            max_tokens: 2000
        }, {
            headers: {
                'Authorization': `Bearer ${DEEPSEEK_API_KEY}`,
                'Content-Type': 'application/json'
            },
            timeout: 60000
        });

        return response.data.choices[0].message.content;
    } catch (error) {
        console.error('[DeepSeek ERROR]', error.response?.data || error.message);
        return null;
    }
}

async function analyzeWalletConnectIssue() {
    console.log('\n=== WALLETCONNECT DEBUG WITH DEEPSEEK ===\n');

    // Read relevant files
    const fileContents = {};
    for (const file of FILES_TO_ANALYZE) {
        try {
            const filePath = path.join(CLIENT_DIR, file);
            const content = await fs.readFile(filePath, 'utf-8');
            fileContents[file] = content;
            console.log(`✅ Read ${file} (${content.length} bytes)`);
        } catch (error) {
            console.error(`❌ Failed to read ${file}:`, error.message);
        }
    }

    // Prepare context
    const context = `
ERROR SYMPTOMS:
1. "WalletConnect modules not exposed by preload script"
2. window.WalletConnectSignClient is undefined
3. window.WalletConnectUtils is undefined
4. TypeError: t.init is not a function

ELECTRON CONFIGURATION:
- Electron 27 (Node.js 18.17.1)
- nodeIntegration: false
- contextIsolation: true
- Uses preload script with contextBridge

WALLETCONNECT VERSIONS:
- @walletconnect/sign-client@2.22.4
- @walletconnect/qrcode-modal@1.8.0

FILES:
${Object.entries(fileContents).map(([name, content]) => `
--- ${name} ---
${content}
`).join('\n')}
`;

    const prompt = `
CRITICAL DEBUGGING TASK:

The WalletConnect v2 modules are being loaded in the preload script using require(),
then exposed to the renderer via contextBridge.exposeInMainWorld(), but they are NOT
appearing in the renderer process (window.WalletConnectSignClient is undefined).

Analyze the code and identify:
1. WHY the contextBridge isn't exposing the modules
2. WHAT is causing the failure
3. EXACT fix needed (provide code)

Focus on:
- The try/catch in preload-optimus.js lines 304-320
- Whether the modules are loading successfully
- If contextBridge is working correctly
- Alternative approaches if contextBridge won't work

Provide a SPECIFIC, WORKING solution with exact code changes.
`;

    const analysis = await callDeepSeek(prompt, context);

    if (analysis) {
        console.log('\n=== DEEPSEEK ANALYSIS ===\n');
        console.log(analysis);

        // Save to file
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const logPath = path.join(__dirname, 'logs', `walletconnect-debug-${timestamp}.txt`);
        await fs.mkdir(path.join(__dirname, 'logs'), { recursive: true });
        await fs.writeFile(logPath, `DEEPSEEK WALLETCONNECT DEBUG\n\n${analysis}`, 'utf-8');
        console.log(`\n✅ Analysis saved to: ${logPath}`);
    } else {
        console.error('\n❌ DeepSeek analysis failed');
    }
}

// Run the analysis
analyzeWalletConnectIssue().catch(console.error);
