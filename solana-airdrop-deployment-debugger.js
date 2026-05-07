#!/usr/bin/env node
/**
 * VFTCHAIN SOLANA AIRDROP DEPLOYMENT DEBUGGER
 *
 * Uses Super AI Team to analyze and resolve Solana program deployment failures
 *
 * Context:
 * - 10 build attempts failed on EC2 i-040c85f25b9a98d0b
 * - Main issues: Cargo.lock v4 incompatibility, Windows path separators, Anchor CLI conflicts
 * - No .so file ever successfully created
 * - Program ID: Fg6PaFpoGXkYsidMpWTK6W2BeZ7FEfcYkg476zPFsLnS
 * - Wallet: 54uCzbsuq7E74zLvnBRpnfrpAPS8dsGBXRAU7kW8t44h (0.598 SOL)
 *
 * Features:
 * - Root cause analysis using Super AI Team collaboration
 * - Multi-perspective debugging (architecture, build, deployment)
 * - Generates actionable deployment strategy
 * - Creates comprehensive fix documentation
 */

const fs = require('fs');
const path = require('path');
const LLMHub = require('./servers/LLM_COMMUNICATION_HUB');

// Configuration
const CONFIG = {
    ec2Instance: 'i-040c85f25b9a98d0b',
    s3ProgramZip: 's3://vftchain-airdrop-data/deployment/anchor-program.zip',
    programSize: '37.6 MB',
    programId: 'Fg6PaFpoGXkYsidMpWTK6W2BeZ7FEfcYkg476zPFsLnS',
    wallet: '54uCzbsuq7E74zLvnBRpnfrpAPS8dsGBXRAU7kW8t44h',
    walletBalance: '0.598 SOL',
    targetNetwork: 'mainnet',
    failedAttempts: 10,
    outputDir: path.join(__dirname, 'logs', 'solana-deployment-analysis')
};

const KNOWN_ISSUES = {
    cargoLockV4: {
        description: 'Cargo.lock v4 incompatible with Rust 1.90.0',
        impact: 'Build fails during dependency resolution',
        severity: 'CRITICAL'
    },
    windowsPathSeparators: {
        description: 'Windows-created zip file has backslash path separators',
        impact: 'Extraction fails on Linux EC2 instance',
        severity: 'CRITICAL'
    },
    anchorCliConflicts: {
        description: 'Anchor CLI installation conflicts',
        impact: 'Build process cannot initialize properly',
        severity: 'HIGH'
    },
    noSoFileCreated: {
        description: 'No .so file has ever been successfully created',
        impact: 'Cannot deploy to Solana network',
        severity: 'CRITICAL'
    }
};

class SolanaDeploymentDebugger {
    constructor() {
        this.hub = null;
        this.analysisResults = {
            timestamp: new Date().toISOString(),
            rootCauses: [],
            solutions: [],
            deploymentStrategy: null,
            risks: [],
            estimatedTimeToFix: null
        };
    }

    async initialize() {
        console.log('\n╔════════════════════════════════════════════════════════════════════════╗');
        console.log('║                                                                        ║');
        console.log('║         🔧 SOLANA AIRDROP DEPLOYMENT DEBUGGER 🔧                      ║');
        console.log('║                Super AI Team Analysis                                 ║');
        console.log('║                                                                        ║');
        console.log('╚════════════════════════════════════════════════════════════════════════╝\n');

        // Ensure output directory exists
        if (!fs.existsSync(CONFIG.outputDir)) {
            fs.mkdirSync(CONFIG.outputDir, { recursive: true });
        }

        // Initialize AI Team
        console.log('[INIT] Initializing Super AI Team...');
        this.hub = new LLMHub();
        await this.hub.initialize();
        console.log('✅ Super AI Team ready\n');

        this.logInfo('Deployment Context Loaded:');
        this.logInfo(`  EC2 Instance: ${CONFIG.ec2Instance}`);
        this.logInfo(`  Program Location: ${CONFIG.s3ProgramZip} (${CONFIG.programSize})`);
        this.logInfo(`  Program ID: ${CONFIG.programId}`);
        this.logInfo(`  Wallet: ${CONFIG.wallet} (${CONFIG.walletBalance} available)`);
        this.logInfo(`  Target Network: ${CONFIG.targetNetwork}`);
        this.logInfo(`  Failed Attempts: ${CONFIG.failedAttempts}\n`);
    }

    logInfo(message) {
        console.log(`[INFO] ${message}`);
    }

    logSection(title) {
        console.log('\n' + '═'.repeat(70));
        console.log(`  ${title}`);
        console.log('═'.repeat(70) + '\n');
    }

    async analyzeRootCauses() {
        this.logSection('PHASE 1: ROOT CAUSE ANALYSIS');

        const prompt = `# SOLANA AIRDROP PROGRAM DEPLOYMENT FAILURE ANALYSIS

## CONTEXT
We have a Solana airdrop program that has failed to deploy after 10 attempts on an EC2 Linux instance.

## ENVIRONMENT DETAILS
- **EC2 Instance:** ${CONFIG.ec2Instance} (Amazon Linux 2/Ubuntu)
- **Program Source:** ${CONFIG.s3ProgramZip} (${CONFIG.programSize})
- **Program ID:** ${CONFIG.programId} (configured but not deployed)
- **Wallet:** ${CONFIG.wallet} (${CONFIG.walletBalance} available)
- **Target Network:** Solana ${CONFIG.targetNetwork}
- **Build Tool:** Anchor Framework (Rust-based)

## KNOWN ISSUES IDENTIFIED

### 1. Cargo.lock v4 Incompatibility (CRITICAL)
- **Issue:** Cargo.lock file is version 4, but Rust 1.90.0 only supports up to version 3
- **Error Pattern:** "unknown field \`version\`, expected one of..."
- **Impact:** Build fails during initial dependency resolution
- **Root Cause:** Cargo.lock was generated with newer Rust toolchain than what's installed on EC2

### 2. Windows Path Separators (CRITICAL)
- **Issue:** Source code was zipped on Windows with backslash path separators (\\)
- **Error Pattern:** File extraction fails, paths not recognized on Linux
- **Impact:** Cannot properly extract and build project structure
- **Root Cause:** Cross-platform incompatibility in zip file creation

### 3. Anchor CLI Installation Conflicts (HIGH)
- **Issue:** Multiple/conflicting Anchor CLI versions or incomplete installation
- **Error Pattern:** "anchor command not found" or version mismatches
- **Impact:** Build process cannot initialize Anchor project properly
- **Root Cause:** Possibly manual installation conflicts with cargo-installed version

### 4. No .so File Creation (CRITICAL)
- **Issue:** Build never completes successfully - no compiled .so file produced
- **Error Pattern:** Build stops before reaching compilation stage
- **Impact:** Cannot deploy to Solana network (no deployable artifact)
- **Root Cause:** Combination of issues 1-3 preventing build completion

## BUILD ENVIRONMENT REQUIREMENTS
For successful Solana/Anchor builds, we need:
- Rust toolchain (1.75.0+ recommended for Anchor 0.30+)
- Solana CLI (1.18.0+)
- Anchor CLI matching project version
- Compatible Cargo.lock (v3 format for Rust < 1.77)
- Node.js/Yarn for Anchor project
- Linux environment with proper file permissions

## YOUR MISSION

Analyze this deployment failure scenario and provide:

### 1. ROOT CAUSE RANKING
Rank the four known issues by:
- Impact on build failure (which issue blocks first?)
- Cascading effects (which issues cause other issues?)
- Fix complexity (easiest to hardest)

### 2. DEPENDENCY CHAIN ANALYSIS
Map out the dependency chain:
- What must be fixed before other fixes can work?
- Are there hidden dependencies we missed?
- What's the critical path to a successful build?

### 3. RUST/CARGO VERSION ANALYSIS
Specifically for the Cargo.lock v4 issue:
- What Rust version created this Cargo.lock?
- What's the minimum Rust version needed?
- Should we upgrade Rust on EC2 or downgrade Cargo.lock?
- How do we regenerate Cargo.lock to v3 format?

### 4. PATH SEPARATOR FIX STRATEGY
For the Windows path separator issue:
- Is this fixable post-extraction with sed/find commands?
- Or do we need to recreate the zip on Linux?
- What files are affected (just Cargo.toml or source files too)?
- Can we automate the fix in the deployment script?

### 5. ANCHOR CLI RESOLUTION
For the Anchor CLI conflicts:
- What's the recommended installation method for EC2?
- How do we detect/remove conflicting installations?
- What version should we use?
- Is there a version pinning strategy?

### 6. BUILD VERIFICATION STRATEGY
How do we verify each fix works:
- What commands confirm Rust/Cargo are working?
- How to test file extraction before full build?
- What's the minimum build command to test compilation?
- Where should the .so file appear when successful?

### 7. DEPLOYMENT READINESS CHECKLIST
Once build succeeds, what else is needed:
- Is 0.598 SOL enough for mainnet deployment?
- What pre-deployment verification should we run?
- Should we test on devnet first?
- What are the deployment command parameters?

## CRITICAL QUESTIONS

1. **Chicken-and-egg:** If we can't extract files properly (issue #2), we can't fix Cargo.lock (issue #1). Which do we solve first?

2. **Toolchain versions:** What exact versions of Rust, Solana CLI, and Anchor CLI should be installed on the EC2 instance?

3. **Fresh start vs. fix in place:** Should we wipe the EC2 build environment and start fresh, or fix the existing setup?

4. **Source code location:** Where is the actual source code for this program? Can we access it to fix issues before zipping?

5. **Previous build artifacts:** Are there any successful local builds we can reference for correct configuration?

## DELIVERABLES NEEDED

Provide detailed, actionable answers for each analysis section above. Think like a DevOps engineer debugging a production deployment failure. Be specific, precise, and prioritize solutions that can be executed remotely on EC2.

Consider cross-platform issues, dependency management, and the full build pipeline from source to deployable artifact.`;

        console.log('[AI TEAM] Starting root cause analysis...\n');
        console.log('This may take 1-2 minutes as multiple AI models collaborate...\n');

        const result = await this.hub.collaborate(prompt);

        if (result && result.consensus && result.consensus.responses) {
            console.log('\n✅ Root cause analysis complete!\n');

            // Save individual responses
            for (const response of result.consensus.responses) {
                if (response && response.response) {
                    console.log('━'.repeat(70));
                    console.log(`🤖 ${response.model} Analysis:`);
                    console.log('━'.repeat(70));
                    console.log(response.response.substring(0, 1000) + '...\n');

                    this.analysisResults.rootCauses.push({
                        model: response.model,
                        analysis: response.response,
                        timestamp: new Date().toISOString()
                    });
                }
            }

            // Save full analysis
            const analysisFile = path.join(CONFIG.outputDir, 'root-cause-analysis.json');
            fs.writeFileSync(analysisFile, JSON.stringify(this.analysisResults.rootCauses, null, 2));
            console.log(`\n📄 Full analysis saved to: ${analysisFile}\n`);
        } else {
            throw new Error('No valid response from AI Team during root cause analysis');
        }
    }

    async generateSolutions() {
        this.logSection('PHASE 2: SOLUTION GENERATION');

        const prompt = `# SOLANA AIRDROP DEPLOYMENT - SOLUTION IMPLEMENTATION

Based on the root cause analysis completed in Phase 1, now provide SPECIFIC, EXECUTABLE solutions.

## CONTEXT RECAP
- 10 failed deployment attempts on EC2 ${CONFIG.ec2Instance}
- Critical issues: Cargo.lock v4, Windows paths, Anchor CLI, no .so output
- Target: Deploy to Solana ${CONFIG.targetNetwork}
- Available funds: ${CONFIG.walletBalance}

## REQUIRED DELIVERABLES

### 1. STEP-BY-STEP FIX SCRIPT

Provide a complete bash script that can be run on the EC2 instance to:
- Clean up any problematic installations
- Install correct versions of all tools
- Fix the extracted source code
- Execute a successful build
- Verify the .so file is created

**Format:** Provide actual bash commands, not pseudocode.

### 2. RUST TOOLCHAIN SETUP

Exact commands to:
\`\`\`bash
# Detect current Rust version
# Install/update to correct version
# Verify installation
\`\`\`

### 3. CARGO.LOCK FIX

If we need to regenerate Cargo.lock to v3:
\`\`\`bash
# Command to regenerate Cargo.lock
# How to verify it's v3 format
\`\`\`

### 4. PATH SEPARATOR FIX

Script to fix Windows path separators in extracted files:
\`\`\`bash
# Find and fix all files with backslashes
# Verify fix worked
\`\`\`

### 5. ANCHOR CLI INSTALLATION

Clean installation of Anchor CLI:
\`\`\`bash
# Remove any existing installations
# Install correct version
# Verify with 'anchor --version'
\`\`\`

### 6. BUILD VERIFICATION

Minimal build command to test:
\`\`\`bash
# Navigate to project directory
# Run build
# Verify .so file location
\`\`\`

### 7. DEPLOYMENT COMMAND

Once build succeeds, exact deployment command:
\`\`\`bash
# Solana program deploy command
# With all necessary flags
# To ${CONFIG.targetNetwork}
\`\`\`

### 8. ROLLBACK PLAN

If deployment fails after successful build:
\`\`\`bash
# How to safely rollback
# How to preserve build artifacts
# How to retry without rebuilding
\`\`\`

## CRITICAL REQUIREMENTS

- All commands must be executable on Amazon Linux 2 or Ubuntu
- Handle potential errors gracefully
- Include verification steps after each major action
- Consider network connectivity issues
- Log all output for debugging

## ALTERNATIVE APPROACHES

If the main approach fails, provide 2 alternative strategies:

**Alternative 1:** Fresh environment approach
**Alternative 2:** Local build + deploy approach

## RISK MITIGATION

For each solution step, identify:
- What could go wrong?
- How to detect the failure?
- How to recover?

Provide production-ready, battle-tested commands that account for real-world deployment scenarios.`;

        console.log('[AI TEAM] Generating deployment solutions...\n');

        const result = await this.hub.collaborate(prompt);

        if (result && result.consensus && result.consensus.responses) {
            console.log('\n✅ Solutions generated!\n');

            for (const response of result.consensus.responses) {
                if (response && response.response) {
                    console.log('━'.repeat(70));
                    console.log(`🤖 ${response.model} Solutions:`);
                    console.log('━'.repeat(70));
                    console.log(response.response.substring(0, 1000) + '...\n');

                    this.analysisResults.solutions.push({
                        model: response.model,
                        solutions: response.response,
                        timestamp: new Date().toISOString()
                    });
                }
            }

            // Save solutions
            const solutionsFile = path.join(CONFIG.outputDir, 'deployment-solutions.json');
            fs.writeFileSync(solutionsFile, JSON.stringify(this.analysisResults.solutions, null, 2));
            console.log(`\n📄 Solutions saved to: ${solutionsFile}\n`);
        } else {
            throw new Error('No valid response from AI Team during solution generation');
        }
    }

    async createDeploymentStrategy() {
        this.logSection('PHASE 3: DEPLOYMENT STRATEGY SYNTHESIS');

        const prompt = `# FINAL DEPLOYMENT STRATEGY - EXECUTIVE SUMMARY

Synthesize all previous analysis into a single, clear deployment strategy.

## OBJECTIVE
Get the Solana airdrop program successfully deployed to ${CONFIG.targetNetwork} with ${CONFIG.walletBalance} available.

## DELIVERABLE FORMAT

### EXECUTIVE SUMMARY
[2-3 sentences: What's the main problem and the fix?]

### CRITICAL PATH (Ordered Steps)
1. [First thing to fix]
2. [Second thing to fix]
3. ...
[Continue until deployment]

### TIME ESTIMATE
- Setup: X minutes
- Build: Y minutes
- Deploy: Z minutes
- **Total: N minutes**

### SUCCESS CRITERIA
How do we know each step worked?
- Step 1 success indicator: ...
- Step 2 success indicator: ...

### RECOMMENDED APPROACH
**Should we:**
- [ ] Fix in place on EC2
- [ ] Rebuild environment on EC2
- [ ] Build locally and deploy
- [ ] Use a different approach

**Why?** [Justification]

### IMMEDIATE NEXT ACTIONS
What should a human operator do RIGHT NOW?

1. First command to run: \`...\`
2. What to check: ...
3. Next command: \`...\`

### RISK ASSESSMENT
**BLOCKER RISKS (Must address)**
- Risk 1: [description] - Mitigation: [how to avoid]

**WARNING RISKS (Monitor)**
- Risk A: [description] - Mitigation: [how to avoid]

### DEPLOYMENT COST ESTIMATE
- Current balance: ${CONFIG.walletBalance}
- Estimated deployment cost: X SOL
- Buffer needed: Y SOL
- **Verdict:** [SUFFICIENT / NEED MORE / BORDERLINE]

### CONTINGENCY PLAN
If the main strategy fails:
- Plan B: [alternative approach]
- Plan C: [last resort]

### POST-DEPLOYMENT VERIFICATION
How to verify the program deployed correctly:
1. [verification step]
2. [verification step]

## KEY INSIGHTS

What are the 3 most important things we learned from this analysis?

1. ...
2. ...
3. ...

## CONFIDENCE LEVEL

Rate confidence in this strategy:
- Rust/Cargo fix: X/10
- Path separator fix: Y/10
- Build success: Z/10
- Deployment success: W/10
- **Overall: N/10**

Provide a clear, actionable strategy that a DevOps engineer can execute immediately.`;

        console.log('[AI TEAM] Synthesizing deployment strategy...\n');

        const result = await this.hub.collaborate(prompt);

        if (result && result.consensus && result.consensus.responses) {
            console.log('\n✅ Deployment strategy complete!\n');

            let synthesizedStrategy = '';

            for (const response of result.consensus.responses) {
                if (response && response.response) {
                    console.log('━'.repeat(70));
                    console.log(`🤖 ${response.model} Strategy:`);
                    console.log('━'.repeat(70));
                    console.log(response.response.substring(0, 1000) + '...\n');

                    synthesizedStrategy += `\n\n## ${response.model} Perspective\n\n${response.response}`;
                }
            }

            this.analysisResults.deploymentStrategy = synthesizedStrategy;

            // Save strategy
            const strategyFile = path.join(CONFIG.outputDir, 'deployment-strategy.md');
            fs.writeFileSync(strategyFile, `# VFTCHAIN SOLANA AIRDROP DEPLOYMENT STRATEGY

**Generated:** ${new Date().toISOString()}
**EC2 Instance:** ${CONFIG.ec2Instance}
**Program ID:** ${CONFIG.programId}
**Target Network:** ${CONFIG.targetNetwork}

${synthesizedStrategy}

---

## CONFIGURATION REFERENCE

\`\`\`json
${JSON.stringify(CONFIG, null, 2)}
\`\`\`

## KNOWN ISSUES REFERENCE

\`\`\`json
${JSON.stringify(KNOWN_ISSUES, null, 2)}
\`\`\`
`);
            console.log(`\n📄 Strategy document saved to: ${strategyFile}\n`);
        } else {
            throw new Error('No valid response from AI Team during strategy synthesis');
        }
    }

    async generateComprehensiveReport() {
        this.logSection('GENERATING COMPREHENSIVE REPORT');

        const reportContent = `# SOLANA AIRDROP DEPLOYMENT DEBUG REPORT

**Generated:** ${this.analysisResults.timestamp}
**EC2 Instance:** ${CONFIG.ec2Instance}
**Program Location:** ${CONFIG.s3ProgramZip}
**Program ID:** ${CONFIG.programId}
**Wallet:** ${CONFIG.wallet} (${CONFIG.walletBalance})
**Target Network:** ${CONFIG.targetNetwork}
**Failed Attempts:** ${CONFIG.failedAttempts}

---

## EXECUTIVE SUMMARY

This report contains the Super AI Team's analysis of ${CONFIG.failedAttempts} failed Solana airdrop program deployment attempts on EC2 instance ${CONFIG.ec2Instance}.

### Known Issues Analyzed

${Object.entries(KNOWN_ISSUES).map(([key, issue]) => `
#### ${issue.description}
- **Severity:** ${issue.severity}
- **Impact:** ${issue.impact}
`).join('\n')}

---

## ROOT CAUSE ANALYSIS

${this.analysisResults.rootCauses.length} AI models provided root cause analysis:

${this.analysisResults.rootCauses.map((rc, i) => `
### Analysis ${i + 1}: ${rc.model}
**Timestamp:** ${rc.timestamp}

${rc.analysis}

---
`).join('\n')}

---

## SOLUTIONS

${this.analysisResults.solutions.length} AI models provided solutions:

${this.analysisResults.solutions.map((sol, i) => `
### Solution Set ${i + 1}: ${sol.model}
**Timestamp:** ${sol.timestamp}

${sol.solutions}

---
`).join('\n')}

---

## DEPLOYMENT STRATEGY

${this.analysisResults.deploymentStrategy || 'Strategy generation in progress...'}

---

## FILES GENERATED

This analysis generated the following files in \`${CONFIG.outputDir}\`:

1. \`root-cause-analysis.json\` - Detailed root cause analysis from each AI model
2. \`deployment-solutions.json\` - Specific solutions from each AI model
3. \`deployment-strategy.md\` - Synthesized deployment strategy
4. \`comprehensive-report.md\` - This report

---

## NEXT STEPS

### Immediate Actions

1. **Review the deployment strategy** in \`deployment-strategy.md\`
2. **Choose the recommended approach** (fix in place, rebuild, or local build)
3. **Execute the fix script** generated in the solutions phase
4. **Monitor build progress** on EC2 instance
5. **Verify .so file creation** before attempting deployment
6. **Test deployment on devnet** (recommended) before mainnet
7. **Execute mainnet deployment** if all tests pass

### Success Indicators

- ✅ Cargo.lock regenerated to v3 format
- ✅ All path separators converted to forward slashes
- ✅ Anchor CLI installed and verified
- ✅ Build completes without errors
- ✅ .so file exists in target/deploy/
- ✅ Deployment to devnet succeeds (if testing)
- ✅ Deployment to mainnet succeeds
- ✅ Program ID matches expected: ${CONFIG.programId}

### Risk Mitigation

- **Insufficient SOL:** Current balance is ${CONFIG.walletBalance}. Mainnet deployment typically costs 0.1-0.5 SOL. ⚠️ **May need more SOL**
- **Build environment:** Consider using a fresh EC2 instance if fixes don't work
- **Deployment testing:** Strongly recommend devnet testing before mainnet
- **Backup strategy:** Keep a copy of the working build artifacts

---

## SUPER AI TEAM COLLABORATION SUMMARY

This analysis was performed by the Super AI Team with the following AI models collaborating:

- **Claude Sonnet 4.5:** Lead Code Analyst - Architecture & Best Practices
- **Grok Code Fast 1:** Performance Expert - Build Optimization
- **DeepSeek V3.2 (685B):** Chief Reasoning Architect - Deep Analysis
- **GitHub Copilot:** Security & Patterns Expert

Each model provided independent analysis from their specialization, creating a comprehensive multi-perspective solution.

---

## CONTACT & SUPPORT

- **EC2 Instance:** ${CONFIG.ec2Instance}
- **AWS Region:** us-east-1 (assumed)
- **S3 Bucket:** vftchain-airdrop-data

For further debugging, collect:
- Full build logs from EC2
- Rust/Cargo/Anchor version outputs
- Contents of Cargo.toml and Cargo.lock
- Directory structure of extracted program

---

**Report Generated by:** VFTCHAIN Super AI Team
**Timestamp:** ${new Date().toISOString()}
`;

        const reportFile = path.join(CONFIG.outputDir, 'comprehensive-report.md');
        fs.writeFileSync(reportFile, reportContent);

        // Also save as JSON
        const jsonReport = path.join(CONFIG.outputDir, 'analysis-results.json');
        fs.writeFileSync(jsonReport, JSON.stringify(this.analysisResults, null, 2));

        console.log('\n✅ Comprehensive report generated!\n');
        console.log(`📄 Markdown Report: ${reportFile}`);
        console.log(`📄 JSON Data: ${jsonReport}\n`);

        return reportFile;
    }

    async run() {
        try {
            await this.initialize();

            // Phase 1: Root Cause Analysis
            await this.analyzeRootCauses();
            await this.sleep(2000); // Brief pause between phases

            // Phase 2: Solution Generation
            await this.generateSolutions();
            await this.sleep(2000);

            // Phase 3: Deployment Strategy
            await this.createDeploymentStrategy();
            await this.sleep(2000);

            // Generate final report
            const reportPath = await this.generateComprehensiveReport();

            // Display final summary
            this.logSection('ANALYSIS COMPLETE');
            console.log('✅ All phases completed successfully!\n');
            console.log('📊 RESULTS SUMMARY:\n');
            console.log(`   Root Causes Analyzed: ${this.analysisResults.rootCauses.length} AI perspectives`);
            console.log(`   Solutions Generated: ${this.analysisResults.solutions.length} AI perspectives`);
            console.log(`   Deployment Strategy: Complete`);
            console.log(`   Comprehensive Report: ${reportPath}\n`);

            console.log('📁 OUTPUT DIRECTORY:\n');
            console.log(`   ${CONFIG.outputDir}\n`);

            console.log('🎯 NEXT STEPS:\n');
            console.log('   1. Review the deployment-strategy.md file');
            console.log('   2. Connect to EC2 instance:', CONFIG.ec2Instance);
            console.log('   3. Execute the recommended fix script');
            console.log('   4. Monitor build progress');
            console.log('   5. Deploy when .so file is successfully created\n');

            console.log('╔════════════════════════════════════════════════════════════════════════╗');
            console.log('║                                                                        ║');
            console.log('║                    🎉 ANALYSIS SUCCESSFUL 🎉                          ║');
            console.log('║                                                                        ║');
            console.log('╚════════════════════════════════════════════════════════════════════════╝\n');

        } catch (error) {
            console.error('\n❌ Fatal error during analysis:', error.message);
            console.error('Stack trace:', error.stack);
            process.exit(1);
        }
    }

    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// Handle graceful shutdown
process.on('SIGINT', () => {
    console.log('\n\n⚠️  Analysis interrupted. Partial results may be saved.');
    process.exit(0);
});

// Run if called directly
if (require.main === module) {
    const analyzer = new SolanaDeploymentDebugger();
    analyzer.run().catch(err => {
        console.error('Fatal error:', err);
        process.exit(1);
    });
}

module.exports = SolanaDeploymentDebugger;
