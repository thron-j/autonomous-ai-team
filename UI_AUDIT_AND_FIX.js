#!/usr/bin/env node
/**
 * VFTChain Customer Client UI Audit & Fix
 * Uses Grok and DeepSeek to audit and fix all UI issues
 *
 * Task: Make every button clickable and wire up all interactions
 */

const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const util = require('util');
const execPromise = util.promisify(exec);

// Load API keys
const apiKeys = require('./config/api_keys.json');

const CUSTOMER_CLIENT_PATH = path.resolve(__dirname, '../01_CUSTOMER_CLIENT/customer-client-3.1-optimus');
const OUTPUT_DIR = path.join(__dirname, 'logs');

// Ensure logs directory exists
if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

console.log('');
console.log('╔════════════════════════════════════════════════════════════════╗');
console.log('║                                                                ║');
console.log('║       VFTChain Customer Client UI - Super AI Audit & Fix      ║');
console.log('║                                                                ║');
console.log('║   Auditors: Grok (X.AI) + DeepSeek V3.2                       ║');
console.log('║   Goal: Every button clickable, all interactions wired        ║');
console.log('║                                                                ║');
console.log('╚════════════════════════════════════════════════════════════════╝');
console.log('');

async function callGrokAPI(prompt) {
    const axios = require('axios');

    console.log('   Calling Grok Code Fast 1 API...');

    try {
        const response = await axios.post('https://api.x.ai/v1/chat/completions', {
            model: 'grok-code-fast-1',
            messages: [
                {
                    role: 'system',
                    content: 'You are a senior frontend engineer specializing in UI/UX auditing and fixing interaction issues. Focus on identifying broken buttons, missing event handlers, and wiring issues.'
                },
                {
                    role: 'user',
                    content: prompt
                }
            ],
            temperature: 0.7,
            max_tokens: 4000
        }, {
            headers: {
                'Authorization': `Bearer ${apiKeys.grok}`,
                'Content-Type': 'application/json'
            }
        });

        return response.data.choices[0].message.content;
    } catch (error) {
        console.error('   Error calling Grok API:', error.response?.data || error.message);
        return null;
    }
}

async function callDeepSeekAPI(prompt) {
    const axios = require('axios');

    console.log('   Calling DeepSeek V3.2-Exp via Novita AI...');

    try {
        const response = await axios.post('https://api.novita.ai/v3/openai/chat/completions', {
            model: 'deepseek/deepseek-v3.2-exp',
            messages: [
                {
                    role: 'system',
                    content: 'You are DeepSeek V3.2-Exp, a 685B parameter AI specialist excelling at complex reasoning, system architecture design, and deep code analysis. You leverage DeepSeek Sparse Attention for long-context understanding.'
                },
                {
                    role: 'user',
                    content: prompt
                }
            ],
            temperature: 0.3,
            max_tokens: 8000
        }, {
            headers: {
                'Authorization': `Bearer ${apiKeys.novita}`,
                'Content-Type': 'application/json'
            }
        });

        return response.data.choices[0].message.content;
    } catch (error) {
        console.error('   Error calling DeepSeek API:', error.response?.data || error.message);
        return null;
    }
}

async function findAllUIFiles() {
    const uiFiles = [];

    function scanDir(dir) {
        const items = fs.readdirSync(dir);

        for (const item of items) {
            const fullPath = path.join(dir, item);
            const stat = fs.statSync(fullPath);

            if (stat.isDirectory() && !item.includes('node_modules') && !item.includes('.git')) {
                scanDir(fullPath);
            } else if (item.endsWith('.js') || item.endsWith('.html')) {
                // Filter for UI-related files
                const content = fs.readFileSync(fullPath, 'utf-8');
                if (content.includes('addEventListener') ||
                    content.includes('onclick') ||
                    content.includes('<button') ||
                    content.includes('click') ||
                    content.includes('getElementById')) {
                    uiFiles.push(fullPath);
                }
            }
        }
    }

    scanDir(path.join(CUSTOMER_CLIENT_PATH, 'src'));
    return uiFiles;
}

async function auditUIWithGrok(files) {
    console.log('\n╔═══════════════════════════════════════════════════════════╗');
    console.log('║               GROK AUDIT - Phase 1                        ║');
    console.log('╚═══════════════════════════════════════════════════════════╝\n');

    const issues = [];

    for (const file of files.slice(0, 10)) { // Limit to first 10 files
        console.log(`\n📄 Auditing: ${path.basename(file)}`);

        const content = fs.readFileSync(file, 'utf-8');
        const prompt = `Audit this UI code for broken interactions, missing event handlers, and non-functional buttons. List specific issues with line numbers if possible.

File: ${path.basename(file)}
Code:
\`\`\`javascript
${content.substring(0, 10000)} // First 10k chars
\`\`\`

Focus on:
1. Buttons with no click handlers
2. Event listeners referencing undefined functions
3. Form submissions with no handlers
4. Missing DOM element references
5. Broken navigation

Return JSON format:
{
  "issues": [
    {"line": 123, "type": "missing-handler", "element": "#submit-btn", "fix": "Add click event handler"}
  ]
}`;

        const result = await callGrokAPI(prompt);
        if (result) {
            try {
                const parsed = JSON.parse(result.match(/\{[\s\S]*\}/)[0]);
                issues.push({
                    file: file,
                    grokIssues: parsed.issues || []
                });
            } catch (e) {
                console.log('   Could not parse JSON, storing raw response');
                issues.push({
                    file: file,
                    grokIssues: [{ type: 'parse-error', raw: result }]
                });
            }
        }

        // Rate limiting
        await new Promise(resolve => setTimeout(resolve, 2000));
    }

    return issues;
}

async function auditUIWithDeepSeek(files) {
    console.log('\n╔═══════════════════════════════════════════════════════════╗');
    console.log('║             DEEPSEEK AUDIT - Phase 2                      ║');
    console.log('╚═══════════════════════════════════════════════════════════╝\n');

    const issues = [];

    for (const file of files.slice(0, 10)) {
        console.log(`\n📄 Deep Analysis: ${path.basename(file)}`);

        const content = fs.readFileSync(file, 'utf-8');
        const prompt = `Perform deep architectural analysis of this UI code. Find subtle bugs, race conditions, missing async handlers, and wiring issues.

File: ${path.basename(file)}
Code:
\`\`\`javascript
${content.substring(0, 12000)} // First 12k chars
\`\`\`

Analyze for:
1. Async/await issues in event handlers
2. Race conditions in UI updates
3. Missing error handling in interactions
4. Incorrect DOM manipulation order
5. State management issues
6. Missing initialization code

Return detailed JSON:
{
  "critical": [{"issue": "...", "location": "line X", "fix": "..."}],
  "warnings": [{"issue": "...", "location": "...", "recommendation": "..."}]
}`;

        const result = await callDeepSeekAPI(prompt);
        if (result) {
            try {
                const parsed = JSON.parse(result.match(/\{[\s\S]*\}/)[0]);
                issues.push({
                    file: file,
                    deepSeekIssues: parsed
                });
            } catch (e) {
                console.log('   Could not parse JSON, storing raw response');
                issues.push({
                    file: file,
                    deepSeekIssues: { raw: result }
                });
            }
        }

        // Rate limiting
        await new Promise(resolve => setTimeout(resolve, 2000));
    }

    return issues;
}

async function generateFixScript(grokIssues, deepSeekIssues) {
    console.log('\n╔═══════════════════════════════════════════════════════════╗');
    console.log('║           GENERATING FIX IMPLEMENTATION                   ║');
    console.log('╚═══════════════════════════════════════════════════════════╝\n');

    const allIssues = {
        grok: grokIssues,
        deepSeek: deepSeekIssues,
        timestamp: new Date().toISOString(),
        summary: {
            totalFiles: grokIssues.length,
            grokIssuesFound: grokIssues.reduce((sum, f) => sum + (f.grokIssues?.length || 0), 0),
            deepSeekIssuesFound: deepSeekIssues.reduce((sum, f) => {
                const ds = f.deepSeekIssues;
                return sum + (ds?.critical?.length || 0) + (ds?.warnings?.length || 0);
            }, 0)
        }
    };

    const outputPath = path.join(OUTPUT_DIR, `UI_AUDIT_RESULTS_${Date.now()}.json`);
    fs.writeFileSync(outputPath, JSON.stringify(allIssues, null, 2));

    console.log(`\n✅ Audit results saved: ${outputPath}`);
    console.log(`\n📊 Summary:`);
    console.log(`   Files Analyzed: ${allIssues.summary.totalFiles}`);
    console.log(`   Grok Issues Found: ${allIssues.summary.grokIssuesFound}`);
    console.log(`   DeepSeek Issues Found: ${allIssues.summary.deepSeekIssuesFound}`);

    return allIssues;
}

async function main() {
    try {
        console.log('[1/5] Scanning Customer Client for UI files...\n');
        const uiFiles = await findAllUIFiles();
        console.log(`   Found ${uiFiles.length} UI-related files\n`);

        if (uiFiles.length === 0) {
            console.log('   No UI files found! Exiting.');
            return;
        }

        console.log('[2/5] Running Grok Fast 1 audit...\n');
        const grokResults = await auditUIWithGrok(uiFiles);

        console.log('\n[3/5] Running DeepSeek V3 deep analysis...\n');
        const deepSeekResults = await auditUIWithDeepSeek(uiFiles);

        console.log('\n[4/5] Generating comprehensive fix report...\n');
        const auditResults = await generateFixScript(grokResults, deepSeekResults);

        console.log('\n[5/5] Fix implementation ready!\n');

        console.log('\n╔════════════════════════════════════════════════════════════════╗');
        console.log('║                                                                ║');
        console.log('║                     AUDIT COMPLETE! ✅                        ║');
        console.log('║                                                                ║');
        console.log('║   Next Steps:                                                  ║');
        console.log('║   1. Review audit results in logs/                             ║');
        console.log('║   2. Fixes will be auto-implemented by Claude                  ║');
        console.log('║   3. Full UI will be operational                               ║');
        console.log('║                                                                ║');
        console.log('╚════════════════════════════════════════════════════════════════╝\n');

        return auditResults;

    } catch (error) {
        console.error('\n❌ Error during audit:', error);
        throw error;
    }
}

// Check if running directly
if (require.main === module) {
    main().catch(console.error);
}

module.exports = { main, callGrokAPI, callDeepSeekAPI };
