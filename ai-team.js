#!/usr/bin/env node
/**
 * SUPER AI TEAM - DIRECT CLI INTERFACE
 * Use the AI team directly from command line
 */

const LLMHub = require('./servers/LLM_COMMUNICATION_HUB');
const readline = require('readline');

// Get command from arguments
const args = process.argv.slice(2);
const command = args.join(' ');

async function runTeam() {
    console.log('\n🤖 SUPER AI TEAM - DIRECT CLI');
    console.log('═'.repeat(60));

    const hub = new LLMHub();
    await hub.initialize();

    if (command) {
        // Direct command mode
        console.log(`\n📋 Task: ${command}\n`);
        const result = await hub.collaborate(command);

        console.log('\n' + '═'.repeat(60));
        console.log('🎯 RESULTS FROM SUPER AI TEAM');
        console.log('═'.repeat(60) + '\n');

        if (result.consensus && result.consensus.responses) {
            for (const response of result.consensus.responses) {
                if (response && response.response) {
                    console.log(`\n${'━'.repeat(60)}`);
                    console.log(`🤖 ${response.model} Analysis:`);
                    console.log('━'.repeat(60));
                    console.log(response.response);
                    console.log();
                }
            }
        }

        console.log('✅ Analysis complete!\n');
        process.exit(0);
    } else {
        // Interactive mode
        console.log('\n💡 Interactive Mode - Type your questions/tasks below');
        console.log('   Commands: exit, quit, help\n');

        const rl = readline.createInterface({
            input: process.stdin,
            output: process.stdout,
            prompt: '🤖 AI Team> '
        });

        rl.prompt();

        rl.on('line', async (line) => {
            const input = line.trim();

            if (!input) {
                rl.prompt();
                return;
            }

            if (input === 'exit' || input === 'quit') {
                console.log('\n👋 Goodbye!\n');
                process.exit(0);
            }

            if (input === 'help') {
                console.log(`
📚 SUPER AI TEAM HELP

Commands:
  exit, quit     - Exit the program
  help           - Show this help

Just type your question or task and press Enter!

Examples:
  - "Explain how async/await works"
  - "Find bugs in this code: [paste code]"
  - "What's the best way to optimize React performance?"
  - "Review this function for security issues"

The full team will analyze your request:
  • Claude - Architecture & Best Practices
  • Codex - Logic & Code Analysis
  • Grok - Performance Optimization
  • DeepSeek - Deep Reasoning & Architecture
  • Copilot - Security & Patterns
`);
                rl.prompt();
                return;
            }

            console.log(`\n📋 Processing: ${input}\n`);

            try {
                const result = await hub.collaborate(input);

                console.log('\n' + '═'.repeat(60));
                console.log('🎯 RESULTS FROM SUPER AI TEAM');
                console.log('═'.repeat(60) + '\n');

                if (result.consensus && result.consensus.responses) {
                    for (const response of result.consensus.responses) {
                        if (response && response.response) {
                            console.log(`\n${'━'.repeat(60)}`);
                            console.log(`🤖 ${response.model} Analysis:`);
                            console.log('━'.repeat(60));
                            console.log(response.response);
                            console.log();
                        }
                    }
                }

                console.log('✅ Analysis complete!\n');
            } catch (error) {
                console.error(`\n❌ Error: ${error.message}\n`);
            }

            rl.prompt();
        });

        rl.on('close', () => {
            console.log('\n👋 Goodbye!\n');
            process.exit(0);
        });
    }
}

runTeam().catch(err => {
    console.error('\n❌ Fatal error:', err.message);
    process.exit(1);
});
