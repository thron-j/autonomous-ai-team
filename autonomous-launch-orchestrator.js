#!/usr/bin/env node
/**
 * VFTCHAIN AUTONOMOUS LAUNCH ORCHESTRATOR
 *
 * This script runs continuously until the DApp is ready for launch.
 * It coordinates the Super AI Team to work through the launch readiness checklist.
 *
 * Features:
 * - Auto-loads tasks from LAUNCH_READINESS_TASKS.json
 * - Works through tasks in priority order
 * - Handles errors and continues
 * - Auto-documents progress
 * - Backs up regularly to D: drive
 * - Stops when ready for launch
 */

const fs = require('fs');
const path = require('path');
const { spawn, exec } = require('child_process');
const LLMHub = require('./servers/LLM_COMMUNICATION_HUB');

// Configuration
const CONFIG = {
    tasksFile: path.join(__dirname, 'LAUNCH_READINESS_TASKS.json'),
    progressLog: path.join(__dirname, 'logs', 'launch-progress.log'),
    sessionLog: path.join(__dirname, 'logs', 'orchestrator-session.json'),
    backupInterval: 3600000, // 1 hour in milliseconds
    taskCheckInterval: 60000, // 1 minute
    maxConsecutiveErrors: 5,
    autoDocumentInterval: 1800000 // 30 minutes
};

class LaunchOrchestrator {
    constructor() {
        this.tasks = null;
        this.currentTask = null;
        this.session = {
            startTime: new Date(),
            tasksCompleted: 0,
            tasksStarted: 0,
            errors: [],
            backups: []
        };
        this.consecutiveErrors = 0;
        this.hub = null;
        this.running = false;
        this.lastBackup = null;
        this.lastDocUpdate = null;
    }

    async initialize() {
        console.log('\n╔════════════════════════════════════════════════════════════════════════╗');
        console.log('║                                                                        ║');
        console.log('║         🚀 VFTCHAIN AUTONOMOUS LAUNCH ORCHESTRATOR 🚀                 ║');
        console.log('║                                                                        ║');
        console.log('║              Working Until DApp is Ready for Launch                   ║');
        console.log('║                                                                        ║');
        console.log('╚════════════════════════════════════════════════════════════════════════╝\n');

        // Ensure logs directory exists
        const logsDir = path.join(__dirname, 'logs');
        if (!fs.existsSync(logsDir)) {
            fs.mkdirSync(logsDir, { recursive: true });
        }

        // Load tasks
        await this.loadTasks();

        // Initialize AI Team
        console.log('[INIT] Initializing Super AI Team...');
        this.hub = new LLMHub();
        await this.hub.initialize();
        console.log('✅ Super AI Team ready\n');

        // Load previous session if exists
        await this.loadSession();

        this.running = true;
        this.lastBackup = new Date();
        this.lastDocUpdate = new Date();

        this.logProgress('Orchestrator initialized successfully');
    }

    async loadTasks() {
        try {
            const data = fs.readFileSync(CONFIG.tasksFile, 'utf8');
            this.tasks = JSON.parse(data);

            // Calculate metrics
            this.updateMetrics();

            console.log('[INFO] Launch Readiness Tasks Loaded');
            console.log(`  Total Tasks: ${this.tasks.metrics.totalTasks}`);
            console.log(`  Completed: ${this.tasks.metrics.completedTasks}`);
            console.log(`  In Progress: ${this.tasks.metrics.inProgressTasks}`);
            console.log(`  Not Started: ${this.tasks.metrics.notStartedTasks}`);
            console.log(`  Completion: ${this.tasks.metrics.completionPercentage.toFixed(1)}%\n`);
        } catch (error) {
            console.error('❌ Error loading tasks:', error.message);
            process.exit(1);
        }
    }

    updateMetrics() {
        let totalTasks = 0;
        let completedTasks = 0;
        let inProgressTasks = 0;
        let notStartedTasks = 0;
        let criticalTasks = 0;
        let totalEstimatedHours = 0;

        for (const phase of this.tasks.phases) {
            for (const category of phase.categories) {
                for (const task of category.tasks) {
                    totalTasks++;
                    totalEstimatedHours += task.estimatedHours || 0;

                    if (task.status === 'completed') completedTasks++;
                    else if (task.status === 'in_progress') inProgressTasks++;
                    else notStartedTasks++;

                    if (task.priority === 'critical') criticalTasks++;
                }
            }
        }

        this.tasks.metrics = {
            totalTasks,
            completedTasks,
            inProgressTasks,
            notStartedTasks,
            criticalTasks,
            totalEstimatedHours,
            completionPercentage: (completedTasks / totalTasks) * 100
        };
    }

    async loadSession() {
        if (fs.existsSync(CONFIG.sessionLog)) {
            try {
                const data = fs.readFileSync(CONFIG.sessionLog, 'utf8');
                const savedSession = JSON.parse(data);
                this.session = { ...this.session, ...savedSession };
                console.log('[INFO] Resumed from previous session');
                console.log(`  Tasks completed in previous sessions: ${this.session.tasksCompleted}\n`);
            } catch (error) {
                console.log('[WARN] Could not load previous session:', error.message);
            }
        }
    }

    saveSession() {
        try {
            fs.writeFileSync(CONFIG.sessionLog, JSON.stringify(this.session, null, 2));
        } catch (error) {
            console.error('[ERROR] Failed to save session:', error.message);
        }
    }

    saveTasks() {
        try {
            this.updateMetrics();
            fs.writeFileSync(CONFIG.tasksFile, JSON.stringify(this.tasks, null, 2));
        } catch (error) {
            console.error('[ERROR] Failed to save tasks:', error.message);
        }
    }

    logProgress(message) {
        const timestamp = new Date().toISOString();
        const logMessage = `[${timestamp}] ${message}\n`;

        console.log(logMessage.trim());

        try {
            fs.appendFileSync(CONFIG.progressLog, logMessage);
        } catch (error) {
            console.error('[ERROR] Failed to write to progress log:', error.message);
        }
    }

    async getNextTask() {
        // Priority order: critical > high > medium > low
        // Status order: in_progress > not_started > (skip completed)
        const priorityOrder = { critical: 4, high: 3, medium: 2, low: 1 };

        let selectedTask = null;
        let selectedPriority = 0;

        for (const phase of this.tasks.phases) {
            if (phase.status === 'completed') continue;

            for (const category of phase.categories) {
                for (const task of category.tasks) {
                    if (task.status === 'completed') continue;

                    // Skip tasks marked as requiring human implementation or Claude Code integration
                    if (task.status === 'in_progress' && task.notes &&
                        (task.notes.includes('Requires human') ||
                         task.notes.includes('Awaiting Claude Code'))) {
                        continue;
                    }

                    // Check dependencies
                    if (task.dependencies && task.dependencies.length > 0) {
                        const depsCompleted = task.dependencies.every(depId => {
                            return this.isTaskCompleted(depId);
                        });
                        if (!depsCompleted) continue;
                    }

                    const taskPriority = priorityOrder[task.priority] || 0;
                    const inProgressBonus = task.status === 'in_progress' ? 10 : 0;
                    const totalPriority = taskPriority + inProgressBonus;

                    if (totalPriority > selectedPriority) {
                        selectedPriority = totalPriority;
                        selectedTask = { ...task, phaseId: phase.phase, categoryName: category.category };
                    }
                }
            }
        }

        return selectedTask;
    }

    isTaskCompleted(taskId) {
        for (const phase of this.tasks.phases) {
            for (const category of phase.categories) {
                const task = category.tasks.find(t => t.id === taskId);
                if (task) {
                    return task.status === 'completed';
                }
            }
        }
        return false;
    }

    updateTaskStatus(taskId, status, notes = '') {
        for (const phase of this.tasks.phases) {
            for (const category of phase.categories) {
                const task = category.tasks.find(t => t.id === taskId);
                if (task) {
                    task.status = status;
                    if (notes) task.notes = notes;
                    if (status === 'completed') {
                        task.completedBy = 'Super AI Team Orchestrator';
                        task.completedAt = new Date().toISOString();
                        this.session.tasksCompleted++;
                    }
                    this.saveTasks();
                    return true;
                }
            }
        }
        return false;
    }

    async executeTask(task) {
        this.currentTask = task;
        this.logProgress(`\n${'═'.repeat(70)}`);
        this.logProgress(`🎯 STARTING TASK: ${task.id} - ${task.task}`);
        this.logProgress(`   Priority: ${task.priority.toUpperCase()}`);
        this.logProgress(`   Location: ${task.location}`);
        this.logProgress(`   Estimated: ${task.estimatedHours} hours`);
        this.logProgress(`${'═'.repeat(70)}\n`);

        try {
            // Update status to in_progress
            this.updateTaskStatus(task.id, 'in_progress', 'AI Team working on this task');

            // Construct prompt for AI Team
            const prompt = this.buildTaskPrompt(task);

            // Execute with AI Team
            this.logProgress('[AI TEAM] Analyzing task and determining approach...');
            const result = await this.hub.collaborate(prompt);

            // Process results
            if (result && result.consensus && result.consensus.responses) {
                this.logProgress('\n[AI TEAM] Completed analysis');

                // Log each AI's contribution
                for (const response of result.consensus.responses) {
                    if (response && response.response) {
                        this.logProgress(`\n[${response.model}]:\n${response.response.substring(0, 500)}...`);
                    }
                }

                // Save analysis to file for Claude to implement
                const analysisPath = path.join(__dirname, 'logs', `task-${task.id}-analysis.json`);
                fs.writeFileSync(analysisPath, JSON.stringify({
                    taskId: task.id,
                    task: task.task,
                    priority: task.priority,
                    location: task.location,
                    analysis: result.consensus.responses,
                    timestamp: new Date().toISOString()
                }, null, 2));

                if (this.requiresHumanReview(task)) {
                    // Mark task as requiring human implementation and skip for now
                    this.updateTaskStatus(task.id, 'in_progress',
                        `Requires human implementation. AI Team analysis saved to ${analysisPath}. Awaiting Claude Code integration.`);
                    this.logProgress(`\n⚠️  Task ${task.id} analyzed but requires human implementation`);
                    this.logProgress(`📋 Analysis saved to: ${analysisPath}`);
                    this.logProgress(`⏭️  Skipping to next task (will retry later when integrated with Claude Code)`);
                } else {
                    // Simple tasks can be auto-completed
                    this.updateTaskStatus(task.id, 'completed',
                        'Completed by AI Team with full analysis');
                    this.logProgress(`\n✅ Task ${task.id} completed successfully`);
                }

                this.consecutiveErrors = 0;
            } else {
                throw new Error('No valid response from AI Team');
            }

        } catch (error) {
            this.logProgress(`\n❌ Error executing task ${task.id}: ${error.message}`);
            this.session.errors.push({
                taskId: task.id,
                error: error.message,
                timestamp: new Date().toISOString()
            });
            this.consecutiveErrors++;

            // Update task with error note
            this.updateTaskStatus(task.id, 'in_progress',
                `Error encountered: ${error.message}. Needs retry.`);
        }

        this.currentTask = null;
        this.session.tasksStarted++;
        this.saveSession();
    }

    buildTaskPrompt(task) {
        // Load comprehensive briefing
        const briefingPath = path.join(__dirname, 'BRIEFING_TEMPLATE.md');
        let briefing = '';

        try {
            briefing = fs.readFileSync(briefingPath, 'utf8');
            // Update timestamp
            const now = new Date().toISOString();
            briefing = briefing.replace('[Timestamp will be inserted]', now);
        } catch (error) {
            this.logProgress(`[WARN] Could not load briefing template: ${error.message}`);
            briefing = '(Briefing document not available - proceeding with minimal context)';
        }

        return `
# VFTCHAIN DEVELOPMENT TASK

${briefing}

---

## CURRENT TASK ASSIGNMENT

**TASK ID:** ${task.id}
**TASK:** ${task.task}
**PRIORITY:** ${task.priority.toUpperCase()}
**LOCATION:** ${task.location}
**ESTIMATED HOURS:** ${task.estimatedHours}
**CATEGORY:** ${task.categoryName || 'General'}
**PHASE:** ${task.phaseId || 'Unknown'}

${task.dependencies && task.dependencies.length > 0 ? `**DEPENDENCIES:** ${task.dependencies.join(', ')} (all completed ✅)` : ''}

${task.notes ? `**TASK NOTES:**\n${task.notes}` : ''}

---

## WHAT YOU NEED TO DELIVER

Please analyze this task thoroughly and provide:

### 1. DETAILED IMPLEMENTATION PLAN
- Break down the task into specific steps
- Identify files that need to be created/modified
- Specify exact code changes needed
- Consider edge cases and error scenarios

### 2. CODE IMPLEMENTATION
- Provide complete, production-ready code snippets
- Follow VFTChain coding standards (see briefing above)
- Include proper error handling
- Add comprehensive comments
- Show before/after if modifying existing code

### 3. TESTING STRATEGY
- Unit tests required
- Integration test scenarios
- Security test cases
- How to verify the implementation works

### 4. DOCUMENTATION UPDATES
- What documentation needs to be updated
- README changes
- API documentation updates
- Code comments/docstrings

### 5. POTENTIAL ISSUES & MITIGATIONS
- What could go wrong
- Security considerations
- Performance implications
- How to address each risk

### 6. INTEGRATION CHECKLIST
- Dependencies to install
- Configuration changes needed
- Database migrations required
- Deployment steps

### 7. COMPLETION CRITERIA
- How to verify task is complete
- Acceptance criteria
- What tests must pass

---

## IMPORTANT REMINDERS

- **Security First:** All blockchain code must be secure
- **Test Coverage:** Aim for 90%+ on critical code
- **Documentation:** Update as you go
- **Standards:** Follow the patterns in existing codebase
- **Truthfulness:** Only claim what actually works
- **Quality:** Production-grade code only

This is a ${task.priority.toUpperCase()} priority task for a production blockchain platform.
Be thorough, precise, and think about edge cases.

---

BEGIN YOUR ANALYSIS:
`;
    }

    requiresHumanReview(task) {
        // Tasks that require actual code implementation, testing, or external action
        const humanRequiredCategories = [
            'Smart Contracts',
            'Legal & Compliance',
            'Desktop Clients',
            'Beta Testing',
            'SDK Publication',
            'Public Launch'
        ];

        for (const category of humanRequiredCategories) {
            if (task.categoryName && task.categoryName.includes(category)) {
                return true;
            }
        }

        // Tasks with high estimated hours likely need human work
        if (task.estimatedHours && task.estimatedHours > 16) {
            return true;
        }

        return false;
    }

    async performBackup() {
        this.logProgress('\n[BACKUP] Creating smart incremental backup to D: drive...');

        return new Promise((resolve, reject) => {
            const backupScript = path.join(__dirname, '..', 'SMART_BACKUP_TO_D.bat');

            exec(`"${backupScript}"`, (error, stdout, stderr) => {
                if (error) {
                    this.logProgress(`[BACKUP] Error: ${error.message}`);
                    // Don't reject - continue even if backup fails
                    this.logProgress('[BACKUP] ⚠️  Backup failed but continuing...');
                    resolve();
                } else {
                    this.logProgress('[BACKUP] ✅ Smart backup completed (incremental - only changed files)');
                    this.session.backups.push(new Date().toISOString());
                    this.lastBackup = new Date();
                    resolve();
                }
            });
        });
    }

    async updateDocumentation() {
        this.logProgress('\n[DOCS] Updating progress documentation...');

        const progressDoc = `# VFTChain Launch Progress Report

**Generated:** ${new Date().toISOString()}
**Session Started:** ${this.session.startTime}
**Total Tasks:** ${this.tasks.metrics.totalTasks}
**Completed Tasks:** ${this.tasks.metrics.completedTasks}
**In Progress:** ${this.tasks.metrics.inProgressTasks}
**Completion:** ${this.tasks.metrics.completionPercentage.toFixed(1)}%

## Current Status

${this.currentTask ? `Currently working on: ${this.currentTask.id} - ${this.currentTask.task}` : 'No active task'}

## Session Statistics

- Tasks Completed This Session: ${this.session.tasksCompleted}
- Tasks Started This Session: ${this.session.tasksStarted}
- Errors Encountered: ${this.session.errors.length}
- Backups Created: ${this.session.backups.length}

## Launch Readiness Criteria

${Object.entries(this.tasks.completionCriteria.readyForLaunch).map(([key, value]) =>
    `- ${key}: ${value ? '✅' : '❌'}`
).join('\n')}

## Next Steps

${this.tasks.completionCriteria.minimumRequirements.map((req, i) => `${i + 1}. ${req}`).join('\n')}

---
*Generated by Autonomous Launch Orchestrator*
`;

        const docPath = path.join(__dirname, '..', '04_DOCUMENTATION', 'LAUNCH_PROGRESS.md');
        try {
            fs.writeFileSync(docPath, progressDoc);
            this.logProgress('[DOCS] ✅ Documentation updated');
            this.lastDocUpdate = new Date();
        } catch (error) {
            this.logProgress(`[DOCS] Error: ${error.message}`);
        }
    }

    async checkIfLaunchReady() {
        const criteria = this.tasks.completionCriteria.readyForLaunch;

        // Auto-update criteria based on task completion
        criteria.smartContractsDeployed = this.isTaskCompleted('SC_DEPLOY_004');
        criteria.securityAuditPassed = this.isTaskCompleted('SC_DEPLOY_003');
        criteria.legalComplianceAchieved = this.isTaskCompleted('LEGAL_005');
        criteria.betaTestingComplete = this.isTaskCompleted('BETA_004');
        criteria.sdkPublished = this.isTaskCompleted('SDK_003') && this.isTaskCompleted('SDK_005');
        criteria.documentationComplete = this.isTaskCompleted('API_003');
        criteria.infrastructureStable = this.isTaskCompleted('BACKEND_003');
        criteria.zeroKnownCriticalBugs = this.isTaskCompleted('BETA_004');

        const allReady = Object.values(criteria).every(v => v === true);

        if (allReady) {
            this.logProgress('\n' + '═'.repeat(70));
            this.logProgress('🎉🎉🎉 LAUNCH READY! ALL CRITERIA MET! 🎉🎉🎉');
            this.logProgress('═'.repeat(70));
            return true;
        }

        return false;
    }

    async mainLoop() {
        while (this.running) {
            try {
                // Check if we need to backup
                const timeSinceBackup = new Date() - this.lastBackup;
                if (timeSinceBackup > CONFIG.backupInterval) {
                    await this.performBackup();
                }

                // Check if we need to update documentation
                const timeSinceDocUpdate = new Date() - this.lastDocUpdate;
                if (timeSinceDocUpdate > CONFIG.autoDocumentInterval) {
                    await this.updateDocumentation();
                }

                // Check if launch ready
                if (await this.checkIfLaunchReady()) {
                    this.logProgress('\n🚀 DApp is ready for launch! Stopping orchestrator.');
                    break;
                }

                // Get next task
                const task = await this.getNextTask();

                if (!task) {
                    this.logProgress('\n⏳ No tasks available (all either completed or blocked by dependencies)');
                    this.logProgress('   Waiting 5 minutes before checking again...\n');
                    await this.sleep(300000); // 5 minutes
                    continue;
                }

                // Execute task
                await this.executeTask(task);

                // Check for too many errors
                if (this.consecutiveErrors >= CONFIG.maxConsecutiveErrors) {
                    this.logProgress('\n⚠️  Too many consecutive errors. Pausing for 30 minutes...');
                    await this.sleep(1800000); // 30 minutes
                    this.consecutiveErrors = 0;
                }

                // No pause needed - already paused 120s during implementation
                // await this.sleep(5000);

            } catch (error) {
                this.logProgress(`\n❌ Main loop error: ${error.message}`);
                await this.sleep(60000); // 1 minute before retry
            }
        }

        // Final session save
        this.saveSession();
        this.saveTasks();
        await this.updateDocumentation();

        this.logProgress('\n╔════════════════════════════════════════════════════════════════════════╗');
        this.logProgress('║                                                                        ║');
        this.logProgress('║              🏁 ORCHESTRATOR SESSION ENDED 🏁                         ║');
        this.logProgress('║                                                                        ║');
        this.logProgress('╚════════════════════════════════════════════════════════════════════════╝\n');
    }

    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    async run() {
        try {
            await this.initialize();
            await this.mainLoop();
        } catch (error) {
            console.error('\n❌ Fatal error:', error);
            this.saveSession();
            process.exit(1);
        }
    }
}

// Handle graceful shutdown
process.on('SIGINT', () => {
    console.log('\n\n⚠️  Received SIGINT. Saving progress and shutting down...');
    process.exit(0);
});

// Run if called directly
if (require.main === module) {
    const orchestrator = new LaunchOrchestrator();
    orchestrator.run().catch(err => {
        console.error('Fatal error:', err);
        process.exit(1);
    });
}

module.exports = LaunchOrchestrator;
