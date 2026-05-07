/**
 * Example Usage of VFTChain AI Team Orchestrator
 * Demonstrates single entry point and basic operations
 */

const { start } = require('./SUPER_AI_TEAM_ULTIMATE_V2');

async function main() {
    console.log('Starting VFTChain AI Team...\n');

    // Initialize the orchestrator
    const orchestrator = await start({
        deploy: true,     // Deploy all improvements
        monitor: false    // Don't start monitoring (for this example)
    });

    console.log('\n=== AI Team Initialized ===\n');

    // Example 1: Execute a code optimization task
    console.log('Example 1: Code Optimization Task');
    const codeTask = await orchestrator.executeTask({
        description: 'Optimize the customer-client GPU detection code',
        type: 'code_optimization',
        priority: 'high'
    });
    console.log('Result:', codeTask.success ? '✅ Success' : '❌ Failed');

    // Example 2: Execute a security audit task
    console.log('\nExample 2: Security Audit Task');
    const securityTask = await orchestrator.executeTask({
        description: 'Audit wallet integration for security vulnerabilities',
        type: 'security_audit',
        priority: 'critical'
    });
    console.log('Result:', securityTask.success ? '✅ Success' : '❌ Failed');

    // Example 3: Search AI models database
    console.log('\nExample 3: Search AI Models');
    const llamaModels = orchestrator.models.search('llama', { tier: 'Free' });
    console.log('Found Llama models:', llamaModels.length);
    llamaModels.forEach(model => {
        console.log(`  - ${model.name} (${model.provider})`);
    });

    // Example 4: Check blockchain integration
    console.log('\nExample 4: Blockchain Integration');
    const blockchain = await orchestrator.blockchain.connect();
    console.log('Supported chains:', blockchain.chains.join(', '));

    console.log('\n=== All Examples Complete ===\n');
}

// Run examples
main().catch(err => {
    console.error('Error:', err);
    process.exit(1);
});
