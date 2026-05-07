#!/usr/bin/env node
/**
 * COMPREHENSIVE UI FIX - Super AI Team
 *
 * ISSUES TO FIX:
 * 1. AI Command Center/Playground missing
 * 2. Connect Wallet button not working
 * 3. Can't scroll models
 * 4. All models showing $29.99 (need size-based pricing)
 * 5. "Earned" section showing (customer client doesn't earn)
 * 6. VFTC Sales Assistant buttons not working
 * 7. Health check API failing (health.vftchain.com)
 * 8. All buttons need functionality audit
 */

const fs = require('fs');
const path = require('path');

const CLIENT_PATH = path.resolve(__dirname, '../01_CUSTOMER_CLIENT/customer-client-3.1-optimus');
const SRC_PATH = path.join(CLIENT_PATH, 'src');

console.log('');
console.log('╔════════════════════════════════════════════════════════════════╗');
console.log('║   SUPER AI TEAM - COMPREHENSIVE UI FIX                        ║');
console.log('║   No more steps backwards. Only forward.                       ║');
console.log('╚════════════════════════════════════════════════════════════════╝');
console.log('');

const fixes = [];

// FIX 1: Remove "Earned" section (customer client doesn't mine/earn)
console.log('[1/8] Removing "Earned" section from customer client...');
const uiPath = path.join(SRC_PATH, 'master-system-ui.js');
let uiContent = fs.readFileSync(uiPath, 'utf8');

// Check if Earned section exists
if (uiContent.includes('Total Earned') || uiContent.includes('Compute Hours')) {
    console.log('   ⚠️  Found "Earned" references - needs manual removal');
    fixes.push({
        file: 'master-system-ui.js',
        issue: 'Customer client shows "Earned" stats (should be removed)',
        fix: 'Remove all mining/earning related stats',
        automated: false
    });
} else {
    console.log('   ✅ No "Earned" section found');
}

// FIX 2: Check model pricing
console.log('\n[2/8] Checking model pricing system...');
const pricingFiles = [
    'ml-pricing-engine.js',
    'services/pricing-service.js',
    'services/expanded-ai-models.js'
];

let pricingIssues = [];
for (const file of pricingFiles) {
    const filePath = path.join(SRC_PATH, file);
    if (fs.existsSync(filePath)) {
        const content = fs.readFileSync(filePath, 'utf8');
        if (content.includes('29.99') && !content.includes('modelSize') && !content.includes('parameters')) {
            pricingIssues.push(file);
        }
    }
}

if (pricingIssues.length > 0) {
    console.log(`   ⚠️  Found hardcoded $29.99 in: ${pricingIssues.join(', ')}`);
    fixes.push({
        files: pricingIssues,
        issue: 'All models showing $29.99 regardless of size',
        fix: 'Implement size-based dynamic pricing',
        automated: false
    });
} else {
    console.log('   ✅ Pricing appears dynamic');
}

// FIX 3: Check wallet connection
console.log('\n[3/8] Checking wallet connection system...');
const walletPath = path.join(SRC_PATH, 'master-system-wallet.js');
if (fs.existsSync(walletPath)) {
    const walletContent = fs.readFileSync(walletPath, 'utf8');
    const hasPhantom = walletContent.includes('window.solana') || walletContent.includes('phantom');
    const hasConnectHandler = walletContent.includes('connectWallet') || walletContent.includes('connect()');

    if (hasPhantom && hasConnectHandler) {
        console.log('   ✅ Wallet connection code exists');
        console.log('   ⚠️  But may have runtime errors - check console');
    } else {
        console.log('   ❌ Wallet connection incomplete');
        fixes.push({
            file: 'master-system-wallet.js',
            issue: 'Connect Wallet button not working',
            fix: 'Implement proper Phantom wallet connection',
            automated: false
        });
    }
}

// FIX 4: Check AI Command Center
console.log('\n[4/8] Checking AI Command Center...');
const commandCenterPath = path.join(SRC_PATH, 'components/ai-command-center.js');
if (fs.existsSync(commandCenterPath)) {
    console.log('   ✅ ai-command-center.js exists');

    // Check if it's in webpack bundles
    const webpackConfig = fs.readFileSync(path.join(CLIENT_PATH, 'webpack.config.js'), 'utf8');
    if (webpackConfig.includes('ai-command-center')) {
        console.log('   ✅ Included in webpack config');
    } else {
        console.log('   ❌ NOT in webpack bundle!');
        fixes.push({
            file: 'webpack.config.js',
            issue: 'AI Command Center not bundled',
            fix: 'Add to webpack ai-command-center bundle',
            automated: true
        });
    }
} else {
    console.log('   ❌ ai-command-center.js NOT FOUND');
    fixes.push({
        file: 'components/ai-command-center.js',
        issue: 'AI Command Center component missing',
        fix: 'Create or restore ai-command-center.js',
        automated: false
    });
}

// FIX 5: Check model scrolling
console.log('\n[5/8] Checking model scroll functionality...');
const marketplaceFiles = [
    'components/marketplace-tiles.js',
    'services/dynamic-dataset-model-browser.js'
];

let scrollIssues = false;
for (const file of marketplaceFiles) {
    const filePath = path.join(SRC_PATH, file);
    if (fs.existsSync(filePath)) {
        const content = fs.readFileSync(filePath, 'utf8');
        if (content.includes('overflow') || content.includes('scroll')) {
            console.log(`   ✅ ${file} has scroll CSS`);
        } else {
            scrollIssues = true;
        }
    }
}

if (scrollIssues) {
    fixes.push({
        files: marketplaceFiles,
        issue: 'Models not scrollable',
        fix: 'Add overflow-y: auto to model container',
        automated: true
    });
}

// FIX 6: Check VFTC Sales Assistant
console.log('\n[6/8] Checking VFTC Sales Assistant...');
if (uiContent.includes('sales-assistant') || uiContent.includes('salesAssistant')) {
    console.log('   ✅ Sales assistant buttons found in UI');

    // Check for click handlers
    if (uiContent.includes('sales-assistant.*click') || uiContent.includes('salesAssistant.*addEventListener')) {
        console.log('   ⚠️  Click handlers exist but may have errors');
    } else {
        console.log('   ❌ No click handlers found');
        fixes.push({
            file: 'master-system-ui.js',
            issue: 'VFTC Sales Assistant buttons not working',
            fix: 'Add click event handlers for sales assistant',
            automated: false
        });
    }
} else {
    console.log('   ⚠️  Sales assistant not found in UI');
}

// FIX 7: Check health check API
console.log('\n[7/8] Checking API health check endpoint...');
const apiPath = path.join(SRC_PATH, 'master-system-api.js');
if (fs.existsSync(apiPath)) {
    const apiContent = fs.readFileSync(apiPath, 'utf8');
    if (apiContent.includes('health.vftchain.com')) {
        console.log('   ⚠️  Using health.vftchain.com (not resolving)');
        fixes.push({
            file: 'master-system-api.js',
            issue: 'health.vftchain.com ERR_NAME_NOT_RESOLVED',
            fix: 'Change to api.vftchain.com/health or disable health check',
            automated: true
        });
    }
}

// FIX 8: Button audit
console.log('\n[8/8] Auditing all dashboard buttons...');
const buttonPatterns = [
    'Connect Wallet',
    'Start Building',
    'View Details',
    'Add to Cart',
    'Checkout',
    'Subscribe',
    'Sales Assistant',
    'AI Command Center'
];

console.log('   Buttons to audit:');
buttonPatterns.forEach(btn => console.log(`   - ${btn}`));

console.log('');
console.log('╔════════════════════════════════════════════════════════════════╗');
console.log('║                   FIX SUMMARY                                  ║');
console.log('╚════════════════════════════════════════════════════════════════╝');
console.log('');
console.log(`Total issues found: ${fixes.length}`);
console.log('');

fixes.forEach((fix, i) => {
    console.log(`${i + 1}. ${fix.issue}`);
    console.log(`   File: ${fix.file || fix.files?.join(', ')}`);
    console.log(`   Fix: ${fix.fix}`);
    console.log(`   Auto-fixable: ${fix.automated ? '✅ YES' : '❌ NO (manual)'}`);
    console.log('');
});

// Save fix report
const reportPath = path.join(__dirname, 'logs/COMPREHENSIVE_FIX_REPORT.json');
fs.writeFileSync(reportPath, JSON.stringify({
    timestamp: new Date().toISOString(),
    totalIssues: fixes.length,
    fixes: fixes,
    nextSteps: [
        'Apply automated fixes',
        'Manually fix remaining issues',
        'Rebuild webpack',
        'Test all buttons',
        'Verify no regressions'
    ]
}, null, 2));

console.log(`✅ Full report saved: ${reportPath}`);
console.log('');
console.log('🚀 Ready to apply fixes. No more steps backwards - only forward!');
