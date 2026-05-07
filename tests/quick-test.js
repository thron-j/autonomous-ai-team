/**
 * Quick Test - Verifies 7-AI system without making external API calls
 */

const { start, AITeamOrchestrator, TeamConfig } = require('./SUPER_AI_TEAM_ULTIMATE_V2');

async function quickTest() {
    console.log('╔════════════════════════════════════════════════════════════╗');
    console.log('║       VFTChain 7-AI System - Quick Verification Test      ║');
    console.log('╚════════════════════════════════════════════════════════════╝\n');

    let passed = 0;
    let failed = 0;

    // Test 1: Team Configuration
    console.log('TEST 1: Team Configuration');
    const expectedMembers = ['Claude', 'Llama', 'Grok', 'Gemini', 'ChatGPT', 'Copilot', 'Mistral'];
    const actualMembers = Object.keys(TeamConfig);

    if (actualMembers.length === 7) {
        console.log('✅ PASS: 7 AI team members configured');
        passed++;
    } else {
        console.log(`❌ FAIL: Expected 7 members, got ${actualMembers.length}`);
        failed++;
    }

    expectedMembers.forEach(member => {
        if (TeamConfig[member]) {
            console.log(`✅ ${member}: ${TeamConfig[member].model} - ${TeamConfig[member].role}`);
            passed++;
        } else {
            console.log(`❌ ${member}: NOT FOUND`);
            failed++;
        }
    });

    // Test 2: Llama 3.3 70B Configuration
    console.log('\nTEST 2: Llama 3.3 70B Instruct Configuration');
    if (TeamConfig.Llama && TeamConfig.Llama.model === 'Llama 3.3 70B Instruct') {
        console.log(`✅ PASS: Llama 3.3 70B Instruct correctly configured`);
        console.log(`   Role: ${TeamConfig.Llama.role}`);
        console.log(`   Specialties: ${TeamConfig.Llama.specialties.join(', ')}`);
        passed++;
    } else {
        console.log('❌ FAIL: Llama 3.3 70B Instruct not found');
        failed++;
    }

    // Test 3: System Initialization
    console.log('\nTEST 3: System Initialization (no external calls)');
    try {
        const orchestrator = new AITeamOrchestrator();
        console.log('✅ PASS: Orchestrator instance created');
        passed++;

        if (orchestrator.performance) {
            console.log('✅ PASS: Performance optimizer present');
            passed++;
        }
        if (orchestrator.models) {
            console.log('✅ PASS: Model database present');
            passed++;
        }
        if (orchestrator.blockchain) {
            console.log('✅ PASS: Blockchain integration present');
            passed++;
        }
        if (orchestrator.security) {
            console.log('✅ PASS: Security system present');
            passed++;
        }
        if (orchestrator.collaboration) {
            console.log('✅ PASS: Collaboration engine present');
            passed++;
        }
        if (orchestrator.llmHub) {
            console.log('✅ PASS: LLM hub present');
            passed++;
        }
    } catch (error) {
        console.log(`❌ FAIL: ${error.message}`);
        failed++;
    }

    // Test 4: Model Database
    console.log('\nTEST 4: AI Model Database');
    try {
        const orchestrator = new AITeamOrchestrator();
        const llamaModels = orchestrator.models.search('Llama 3.3');

        if (llamaModels.length > 0) {
            console.log(`✅ PASS: Found Llama 3.3 in database`);
            console.log(`   ${llamaModels[0].name} (${llamaModels[0].provider}) - ${llamaModels[0].tier}`);
            passed++;
        } else {
            console.log('❌ FAIL: Llama 3.3 not found in database');
            failed++;
        }

        const allModels = orchestrator.models.getAllModels();
        if (allModels.language && allModels.language.length > 0) {
            console.log(`✅ PASS: ${allModels.language.length} language models in database`);
            passed++;
        }
    } catch (error) {
        console.log(`❌ FAIL: ${error.message}`);
        failed++;
    }

    // Test 5: Entry Point Function
    console.log('\nTEST 5: Single Entry Point');
    if (typeof start === 'function') {
        console.log('✅ PASS: start() function exported');
        passed++;
    } else {
        console.log('❌ FAIL: start() function not found');
        failed++;
    }

    // Results
    const total = passed + failed;
    const passRate = ((passed / total) * 100).toFixed(2);

    console.log('\n╔════════════════════════════════════════════════════════════╗');
    console.log('║                      TEST SUMMARY                          ║');
    console.log('╚════════════════════════════════════════════════════════════╝\n');
    console.log(`Total Tests:  ${total}`);
    console.log(`✅ Passed:    ${passed}`);
    console.log(`❌ Failed:    ${failed}`);
    console.log(`Pass Rate:    ${passRate}%\n`);

    if (failed === 0) {
        console.log('╔════════════════════════════════════════════════════════════╗');
        console.log('║  STATUS: ✅ ALL TESTS PASSED - 7-AI SYSTEM READY          ║');
        console.log('╚════════════════════════════════════════════════════════════╝\n');
    } else {
        console.log('╔════════════════════════════════════════════════════════════╗');
        console.log('║  STATUS: ⚠️  SOME TESTS FAILED                            ║');
        console.log('╚════════════════════════════════════════════════════════════╝\n');
    }

    process.exit(failed > 0 ? 1 : 0);
}

quickTest().catch(err => {
    console.error('Fatal error:', err);
    process.exit(1);
});
