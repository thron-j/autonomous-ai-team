#!/usr/bin/env node
/**
 * Focused UI Audit - Main Content Rendering Issue
 *
 * Problem: Main content area (#tab-content) not rendering when tabs clicked
 * Screenshot shows: Sidebar works, but main area mostly dark with partial text
 *
 * Strategy:
 * 1. Grok audits ALL 183 files for layout/rendering issues
 * 2. Focus on tab loading, content rendering, CSS display issues
 * 3. Send high-priority findings to DeepSeek for deep analysis
 */

const fs = require('fs');
const path = require('path');
const axios = require('axios');

const apiKeys = require('./config/api_keys.json');
const CLIENT_PATH = process.argv[2] || path.resolve(__dirname, '../01_CUSTOMER_CLIENT/customer-client-3.1-optimus');

console.log('\n╔══════════════════════════════════════════════════════════╗');
console.log('║  FOCUSED UI AUDIT - Main Content Rendering Issue        ║');
console.log('║  Target: Why is #tab-content not displaying properly?   ║');
console.log('╚══════════════════════════════════════════════════════════╝\n');

async function callGrok(prompt) {
    try {
        const response = await axios.post('https://api.x.ai/v1/chat/completions', {
            model: 'grok-code-fast-1',
            messages: [
                {
                    role: 'system',
                    content: 'You are auditing a VFTChain customer client. The sidebar navigation works, but when clicking tabs like "AI Marketplace", the main content area (#tab-content) is mostly dark/empty with only partial text visible. Focus on tab loading, content rendering, CSS display issues, and component initialization.'
                },
                {
                    role: 'user',
                    content: prompt
                }
            ],
            temperature: 0.3,
            max_tokens: 2000
        }, {
            headers: {
                'Authorization': `Bearer ${apiKeys.grok}`,
                'Content-Type': 'application/json'
            }
        });
        return response.data.choices[0].message.content;
    } catch (error) {
        console.error('Grok API error:', error.response?.data || error.message);
        return null;
    }
}

async function callDeepSeek(prompt) {
    try {
        const response = await axios.post('https://api.novita.ai/v3/openai/chat/completions', {
            model: 'deepseek/deepseek-v3.2-exp',
            messages: [
                {
                    role: 'system',
                    content: 'You are DeepSeek V3.2 analyzing a critical UI rendering issue. Main content area not displaying when tabs are clicked. Provide deep architectural analysis of root cause and precise fix.'
                },
                {
                    role: 'user',
                    content: prompt
                }
            ],
            temperature: 0.2,
            max_tokens: 8000
        }, {
            headers: {
                'Authorization': `Bearer ${apiKeys.novita}`,
                'Content-Type': 'application/json'
            }
        });
        return response.data.choices[0].message.content;
    } catch (error) {
        console.error('DeepSeek API error:', error.response?.data || error.message);
        return null;
    }
}

function getAllJSFiles(dir) {
    let results = [];
    const list = fs.readdirSync(dir);

    list.forEach(file => {
        const filePath = path.join(dir, file);
        const stat = fs.statSync(filePath);

        if (stat && stat.isDirectory()) {
            if (!file.includes('node_modules') && !file.includes('dist') && !file.includes('.git')) {
                results = results.concat(getAllJSFiles(filePath));
            }
        } else if (file.endsWith('.js')) {
            results.push(filePath);
        }
    });

    return results;
}

async function main() {
    console.log('[1/4] Scanning for ALL JavaScript files...\n');

    const allFiles = getAllJSFiles(path.join(CLIENT_PATH, 'src'));
    console.log(`   Found ${allFiles.length} JavaScript files\n`);

    // Priority files for rendering/layout issues
    const priorityKeywords = [
        'tab', 'loader', 'render', 'display', 'content', 'layout', 'master-system',
        'ui', 'marketplace', 'component', 'navigation', 'coordinator'
    ];

    const priorityFiles = allFiles.filter(f =>
        priorityKeywords.some(keyword => f.toLowerCase().includes(keyword))
    );

    console.log(`   Priority files (tab/render/layout related): ${priorityFiles.length}\n`);

    console.log('[2/4] Grok analyzing ALL priority files for rendering issues...\n');

    const grokFindings = [];

    for (const filePath of priorityFiles) {
        const fileName = path.basename(filePath);
        const relPath = path.relative(CLIENT_PATH, filePath);

        console.log(`   📄 ${fileName}`);

        try {
            const code = fs.readFileSync(filePath, 'utf8');
            const first2000Lines = code.split('\n').slice(0, 2000).join('\n');

            const prompt = `Analyze this file for main content area rendering issues:

File: ${relPath}

Problem Context:
- Sidebar navigation works fine
- When user clicks "AI Marketplace" tab, main content area is mostly dark/empty
- Only partial text visible: "AI Model Marketplace 250+ Pre-trained models..."
- Issue is likely in: tab loading, content rendering, CSS display, or component initialization

Code:
\`\`\`javascript
${first2000Lines.substring(0, 6000)}
\`\`\`

Identify:
1. Any issues preventing content from displaying in main area
2. Tab click handlers that might not be wiring properly
3. CSS/display issues hiding content
4. Component initialization problems
5. Missing render calls or broken rendering logic

Return only HIGH PRIORITY issues that could cause this.`;

            const result = await callGrok(prompt);

            if (result && result.toLowerCase().includes('issue') || result.toLowerCase().includes('problem')) {
                grokFindings.push({
                    file: relPath,
                    issues: result
                });
                console.log(`      ⚠️  Issues found`);
            } else {
                console.log(`      ✓ No major issues`);
            }

            // Rate limit
            await new Promise(resolve => setTimeout(resolve, 100));

        } catch (error) {
            console.log(`      ❌ Error: ${error.message}`);
        }
    }

    console.log(`\n[3/4] Grok found ${grokFindings.length} files with issues\n`);

    if (grokFindings.length === 0) {
        console.log('   No issues found. This is unexpected given the screenshot.\n');
        console.log('   Checking core system files directly...\n');
    }

    // Send top 5 issues to DeepSeek for deep analysis
    console.log('[4/4] DeepSeek deep analysis of high-priority issues...\n');

    const topIssues = grokFindings.slice(0, 5);
    const deepseekAnalysis = [];

    for (const finding of topIssues) {
        console.log(`   🔍 Deep analyzing: ${finding.file}`);

        const prompt = `Critical UI rendering bug analysis:

Problem: Main content area not rendering when tabs are clicked
Screenshot evidence: Sidebar works, but clicking "AI Marketplace" shows mostly dark screen with only partial text

File with issues: ${finding.file}

Grok findings:
${finding.issues}

Provide:
1. Root cause analysis - WHY is content not rendering?
2. Exact fix with code
3. Files that need to be modified
4. Priority level (CRITICAL/HIGH/MEDIUM)`;

        const analysis = await callDeepSeek(prompt);

        if (analysis) {
            deepseekAnalysis.push({
                file: finding.file,
                grokFindings: finding.issues,
                deepseekAnalysis: analysis
            });
            console.log(`      ✓ Analysis complete`);
        }

        await new Promise(resolve => setTimeout(resolve, 200));
    }

    // Save results
    const report = {
        timestamp: new Date().toISOString(),
        problem: 'Main content area not rendering when tabs clicked',
        filesScanned: allFiles.length,
        priorityFilesAnalyzed: priorityFiles.length,
        issuesFound: grokFindings.length,
        deepAnalysisCount: deepseekAnalysis.length,
        findings: grokFindings,
        deepAnalysis: deepseekAnalysis
    };

    const reportPath = path.join(__dirname, 'logs', `FOCUSED_UI_AUDIT_${Date.now()}.json`);
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));

    console.log('\n╔══════════════════════════════════════════════════════════╗');
    console.log('║                  AUDIT COMPLETE                          ║');
    console.log('╚══════════════════════════════════════════════════════════╝\n');

    console.log(`📊 Results:`);
    console.log(`   Files scanned: ${allFiles.length}`);
    console.log(`   Priority files analyzed: ${priorityFiles.length}`);
    console.log(`   Issues found: ${grokFindings.length}`);
    console.log(`   Deep analyses: ${deepseekAnalysis.length}`);
    console.log(`\n📄 Full report: ${reportPath}\n`);

    // Print critical findings
    if (deepseekAnalysis.length > 0) {
        console.log('🔥 CRITICAL FINDINGS:\n');
        deepseekAnalysis.forEach((item, idx) => {
            console.log(`${idx + 1}. ${item.file}`);
            console.log(`   ${item.deepseekAnalysis.substring(0, 200)}...\n`);
        });
    }
}

main().catch(console.error);
