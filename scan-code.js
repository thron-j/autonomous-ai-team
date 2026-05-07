#!/usr/bin/env node
/**
 * SUPER AI TEAM - CODE SCANNER
 * Easy command-line tool to have the AI team analyze code
 */

const LLMHub = require('./servers/LLM_COMMUNICATION_HUB');
const path = require('path');

// Get file path from command line
const filePath = process.argv[2];

if (!filePath) {
    console.log(`
╔══════════════════════════════════════════════════════════════════╗
║           🤖 SUPER AI TEAM - CODE SCANNER 🤖                    ║
╚══════════════════════════════════════════════════════════════════╝

Usage:
  node scan-code.js <file-path>
  node scan-code.js "E:/path/to/your/file.js"

Example:
  node scan-code.js "../01_CUSTOMER_CLIENT/customer-client-3.1-optimus/main.js"

The AI team will analyze the code for:
  • Bugs and logic errors (LLAMA)
  • Performance issues (GROK)
  • Missing tests (GEMINI)
  • UI/UX problems (CHATGPT)
  • Code quality (COPILOT)
  • Security vulnerabilities (MISTRAL)
    `);
    process.exit(1);
}

// Resolve to absolute path
const absolutePath = path.isAbsolute(filePath) ? filePath : path.resolve(filePath);

(async () => {
    console.log('\n🚀 Initializing Super AI Team...\n');

    const hub = new LLMHub();
    await hub.initialize();

    console.log(`\n📁 Analyzing: ${absolutePath}\n`);

    const task = `Analyze and find all errors, bugs, and issues in ${absolutePath}.

Scan for:
1. JavaScript/TypeScript errors
2. Undefined variables and missing imports
3. Logic errors and edge cases
4. Performance bottlenecks
5. UI/UX issues
6. Security vulnerabilities
7. Missing error handling
8. Code quality issues

Provide specific line numbers and actionable fixes.`;

    const result = await hub.collaborate(task);

    console.log('\n╔══════════════════════════════════════════════════════════════════╗');
    console.log('║                  🎯 AI TEAM ANALYSIS RESULTS 🎯                 ║');
    console.log('╚══════════════════════════════════════════════════════════════════╝\n');

    // Extract and display each AI's analysis
    if (result.consensus && result.consensus.responses) {
        for (const response of result.consensus.responses) {
            if (response.model && response.response) {
                console.log(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
                console.log(`🤖 ${response.model} Analysis:`);
                console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
                console.log(response.response);
                console.log();
            }
        }
    }

    console.log('\n✅ Analysis complete!\n');
    process.exit(0);
})().catch(err => {
    console.error('\n❌ Error:', err.message);
    process.exit(1);
});
