/**
 * FAST TWO-PHASE AUDIT STRATEGY
 * Phase 1: Grok does fast initial scan of all files
 * Phase 2: DeepSeek reviews Grok's findings (targeted deep analysis)
 * Phase 3: Implementation
 */

const fs = require('fs').promises;
const path = require('path');
const axios = require('axios');

const CLIENT_DIR = 'E:/VFT_POUW/VFTCHAIN_PRODUCTION_FINAL/01_CUSTOMER_CLIENT/customer-client-3.1-optimus';
const LOGS_DIR = path.join(__dirname, 'logs');

// API Configuration
const GROK_API_KEY = process.env.XAI_API_KEY;
const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY;

async function callGrokFast(prompt, fileContent) {
    try {
        const response = await axios.post('https://api.x.ai/v1/chat/completions', {
            model: 'grok-code-fast-1',
            messages: [{
                role: 'user',
                content: `${prompt}\n\nFile content:\n${fileContent.substring(0, 4000)}`
            }],
            temperature: 0.3,
            max_tokens: 500
        }, {
            headers: {
                'Authorization': `Bearer ${GROK_API_KEY}`,
                'Content-Type': 'application/json'
            },
            timeout: 15000
        });

        return response.data.choices[0].message.content;
    } catch (error) {
        console.error('[GROK-ERROR]', error.message);
        return null;
    }
}

async function callDeepSeekTargeted(prompt, context) {
    try {
        const response = await axios.post('https://api.deepseek.com/chat/completions', {
            model: 'deepseek-chat',
            messages: [{
                role: 'user',
                content: `${prompt}\n\nContext from Grok:\n${context}`
            }],
            temperature: 0.3,
            max_tokens: 1000
        }, {
            headers: {
                'Authorization': `Bearer ${DEEPSEEK_API_KEY}`,
                'Content-Type': 'application/json'
            },
            timeout: 30000
        });

        return response.data.choices[0].message.content;
    } catch (error) {
        console.error('[DEEPSEEK-ERROR]', error.message);
        return null;
    }
}

async function findAllUIFiles() {
    const uiFiles = [];

    async function scanDir(dir) {
        try {
            const entries = await fs.readdir(dir, { withFileTypes: true });

            for (const entry of entries) {
                const fullPath = path.join(dir, entry.name);

                if (entry.isDirectory()) {
                    if (!entry.name.includes('node_modules') && !entry.name.startsWith('.')) {
                        await scanDir(fullPath);
                    }
                } else if (entry.isFile()) {
                    const ext = path.extname(entry.name);
                    if (['.js', '.html', '.css'].includes(ext)) {
                        uiFiles.push(fullPath);
                    }
                }
            }
        } catch (error) {
            // Skip inaccessible directories
        }
    }

    await scanDir(path.join(CLIENT_DIR, 'src'));
    await scanDir(path.join(CLIENT_DIR, 'dist'));

    return uiFiles;
}

async function phase1_GrokFastScan() {
    console.log('\n╔════════════════════════════════════════════════════════════════╗');
    console.log('║  PHASE 1: GROK FAST SCAN - All UI Files                       ║');
    console.log('╚════════════════════════════════════════════════════════════════╝\n');

    const files = await findAllUIFiles();
    console.log(`[PHASE-1] Found ${files.length} UI files to scan\n`);

    const grokFindings = {
        timestamp: new Date().toISOString(),
        totalFiles: files.length,
        issues: [],
        summary: {}
    };

    const auditPrompt = `Quick UI audit: Check for:
1. Missing UI elements (buttons, forms, modals)
2. Broken navigation (showTab, routing)
3. Wallet connection issues
4. Z-index conflicts
5. Missing event handlers

Report ONLY issues found. Be concise.`;

    let processed = 0;
    const batchSize = 10;

    for (let i = 0; i < files.length; i += batchSize) {
        const batch = files.slice(i, i + batchSize);
        const batchPromises = batch.map(async (file) => {
            try {
                const content = await fs.readFile(file, 'utf8');
                const relativePath = path.relative(CLIENT_DIR, file);

                const analysis = await callGrokFast(auditPrompt, content);

                if (analysis && !analysis.includes('No issues') && !analysis.includes('looks good')) {
                    grokFindings.issues.push({
                        file: relativePath,
                        issues: analysis
                    });
                    console.log(`❌ [${relativePath}]`);
                    console.log(`   ${analysis.substring(0, 100)}...\n`);
                } else {
                    console.log(`✅ [${relativePath}]`);
                }

                processed++;
                if (processed % 20 === 0) {
                    console.log(`[PROGRESS] ${processed}/${files.length} files scanned (${Math.round(processed/files.length*100)}%)\n`);
                }
            } catch (error) {
                console.log(`⚠️ [${file}] Error: ${error.message}`);
            }
        });

        await Promise.all(batchPromises);

        // Rate limiting: small delay between batches
        await new Promise(resolve => setTimeout(resolve, 2000));
    }

    // Categorize issues
    const categories = {
        navigation: [],
        wallet: [],
        ui_elements: [],
        z_index: [],
        event_handlers: [],
        other: []
    };

    grokFindings.issues.forEach(issue => {
        const text = issue.issues.toLowerCase();
        if (text.includes('showtab') || text.includes('navigation') || text.includes('routing')) {
            categories.navigation.push(issue);
        } else if (text.includes('wallet') || text.includes('connect')) {
            categories.wallet.push(issue);
        } else if (text.includes('z-index') || text.includes('modal') || text.includes('overlay')) {
            categories.z_index.push(issue);
        } else if (text.includes('button') || text.includes('form') || text.includes('input')) {
            categories.ui_elements.push(issue);
        } else if (text.includes('handler') || text.includes('click') || text.includes('event')) {
            categories.event_handlers.push(issue);
        } else {
            categories.other.push(issue);
        }
    });

    grokFindings.summary = {
        navigation_issues: categories.navigation.length,
        wallet_issues: categories.wallet.length,
        ui_element_issues: categories.ui_elements.length,
        z_index_issues: categories.z_index.length,
        event_handler_issues: categories.event_handlers.length,
        other_issues: categories.other.length
    };

    grokFindings.categories = categories;

    // Save Phase 1 results
    await fs.writeFile(
        path.join(LOGS_DIR, 'phase1-grok-findings.json'),
        JSON.stringify(grokFindings, null, 2)
    );

    console.log('\n╔════════════════════════════════════════════════════════════════╗');
    console.log('║  PHASE 1 COMPLETE - Grok Fast Scan Results                    ║');
    console.log('╚════════════════════════════════════════════════════════════════╝\n');
    console.log(`Total Issues Found: ${grokFindings.issues.length}\n`);
    console.log('Issue Categories:');
    console.log(`  🔴 Navigation: ${categories.navigation.length}`);
    console.log(`  🔴 Wallet: ${categories.wallet.length}`);
    console.log(`  🔴 UI Elements: ${categories.ui_elements.length}`);
    console.log(`  🔴 Z-Index: ${categories.z_index.length}`);
    console.log(`  🔴 Event Handlers: ${categories.event_handlers.length}`);
    console.log(`  🔴 Other: ${categories.other.length}\n`);

    return grokFindings;
}

async function phase2_DeepSeekReview(grokFindings) {
    console.log('\n╔════════════════════════════════════════════════════════════════╗');
    console.log('║  PHASE 2: DEEPSEEK TARGETED REVIEW - Grok Findings            ║');
    console.log('╚════════════════════════════════════════════════════════════════╝\n');

    const deepSeekAnalysis = {
        timestamp: new Date().toISOString(),
        critical_fixes: [],
        implementation_plan: []
    };

    // Analyze each category
    const categories = Object.keys(grokFindings.categories);

    for (const category of categories) {
        const issues = grokFindings.categories[category];

        if (issues.length === 0) continue;

        console.log(`\n[DEEPSEEK] Analyzing ${category} (${issues.length} issues)...`);

        const context = issues.map(issue =>
            `File: ${issue.file}\nIssues: ${issue.issues}`
        ).join('\n\n');

        const deepPrompt = `You are reviewing UI issues found by Grok in the Customer Client 3.1 Optimus.

Category: ${category}
Number of files with issues: ${issues.length}

Analyze these issues and provide:
1. Root cause of the problems
2. Priority (Critical/High/Medium/Low)
3. Specific fix needed (file + code change)
4. Implementation order

Be specific and actionable.`;

        const analysis = await callDeepSeekTargeted(deepPrompt, context);

        if (analysis) {
            deepSeekAnalysis.critical_fixes.push({
                category,
                file_count: issues.length,
                analysis,
                affected_files: issues.map(i => i.file)
            });

            console.log(`✅ [${category}] Analysis complete`);
            console.log(analysis.substring(0, 200) + '...\n');
        }

        // Rate limit
        await new Promise(resolve => setTimeout(resolve, 3000));
    }

    // Get overall implementation plan
    console.log('\n[DEEPSEEK] Creating implementation plan...');

    const planPrompt = `Based on all UI issues found, create a prioritized implementation plan.

Issues summary:
${JSON.stringify(grokFindings.summary, null, 2)}

Provide:
1. Fix order (what to fix first)
2. Quick wins (fast fixes with high impact)
3. Critical blockers (must fix before anything works)
4. Testing strategy

Be specific with file names and line numbers.`;

    const plan = await callDeepSeekTargeted(planPrompt, JSON.stringify(deepSeekAnalysis.critical_fixes, null, 2));

    if (plan) {
        deepSeekAnalysis.implementation_plan = plan;
        console.log('✅ Implementation plan created\n');
    }

    // Save Phase 2 results
    await fs.writeFile(
        path.join(LOGS_DIR, 'phase2-deepseek-analysis.json'),
        JSON.stringify(deepSeekAnalysis, null, 2)
    );

    console.log('\n╔════════════════════════════════════════════════════════════════╗');
    console.log('║  PHASE 2 COMPLETE - DeepSeek Review Results                   ║');
    console.log('╚════════════════════════════════════════════════════════════════╝\n');

    return deepSeekAnalysis;
}

async function generateImplementationReport(grokFindings, deepSeekAnalysis) {
    const report = `# FAST AUDIT REPORT - Customer Client 3.1 Optimus
**Date**: ${new Date().toISOString()}
**Strategy**: Grok Fast Scan → DeepSeek Targeted Review
**Status**: ✅ COMPLETE

---

## 📊 PHASE 1: Grok Fast Scan Results

**Files Scanned**: ${grokFindings.totalFiles}
**Issues Found**: ${grokFindings.issues.length}

### Issue Breakdown
- 🔴 **Navigation Issues**: ${grokFindings.summary.navigation_issues}
- 🔴 **Wallet Issues**: ${grokFindings.summary.wallet_issues}
- 🔴 **UI Element Issues**: ${grokFindings.summary.ui_element_issues}
- 🔴 **Z-Index Issues**: ${grokFindings.summary.z_index_issues}
- 🔴 **Event Handler Issues**: ${grokFindings.summary.event_handler_issues}
- 🔴 **Other Issues**: ${grokFindings.summary.other_issues}

---

## 🔍 PHASE 2: DeepSeek Targeted Analysis

${deepSeekAnalysis.critical_fixes.map(fix => `
### ${fix.category.toUpperCase()}
**Affected Files**: ${fix.file_count}

${fix.analysis}

**Files**:
${fix.affected_files.map(f => `- ${f}`).join('\n')}

---
`).join('\n')}

## 🚀 IMPLEMENTATION PLAN

${deepSeekAnalysis.implementation_plan}

---

## 📁 Detailed Findings

See:
- \`logs/phase1-grok-findings.json\` - Full Grok scan results
- \`logs/phase2-deepseek-analysis.json\` - DeepSeek analysis

---

**Next Steps**: Implement fixes in priority order
`;

    await fs.writeFile(
        path.join(CLIENT_DIR, 'FAST_AUDIT_REPORT.md'),
        report
    );

    console.log('\n✅ Full report saved to: FAST_AUDIT_REPORT.md\n');
}

// Main execution
(async function main() {
    try {
        console.log('\n🚀 Starting Fast Two-Phase Audit Strategy...\n');

        const grokFindings = await phase1_GrokFastScan();
        const deepSeekAnalysis = await phase2_DeepSeekReview(grokFindings);
        await generateImplementationReport(grokFindings, deepSeekAnalysis);

        console.log('\n✅ AUDIT COMPLETE!\n');
        console.log('Files created:');
        console.log('  1. logs/phase1-grok-findings.json');
        console.log('  2. logs/phase2-deepseek-analysis.json');
        console.log('  3. FAST_AUDIT_REPORT.md\n');

    } catch (error) {
        console.error('\n❌ AUDIT FAILED:', error.message);
        console.error(error.stack);
        process.exit(1);
    }
})();
