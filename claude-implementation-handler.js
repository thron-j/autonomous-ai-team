#!/usr/bin/env node
/**
 * CLAUDE CODE IMPLEMENTATION HANDLER
 *
 * This script allows Claude Code to pick up analysis files from the
 * autonomous orchestrator and mark tasks as ready for implementation.
 *
 * Usage:
 * - node claude-implementation-handler.js list        # List pending tasks
 * - node claude-implementation-handler.js show <id>   # Show task analysis
 * - node claude-implementation-handler.js complete <id> # Mark task as completed
 */

const fs = require('fs');
const path = require('path');

const CONFIG = {
    logsDir: path.join(__dirname, 'logs'),
    tasksFile: path.join(__dirname, 'LAUNCH_READINESS_TASKS.json')
};

class ClaudeImplementationHandler {
    constructor() {
        this.tasks = this.loadTasks();
    }

    loadTasks() {
        try {
            const data = fs.readFileSync(CONFIG.tasksFile, 'utf8');
            return JSON.parse(data);
        } catch (error) {
            console.error('Error loading tasks:', error.message);
            process.exit(1);
        }
    }

    saveTasks() {
        try {
            fs.writeFileSync(CONFIG.tasksFile, JSON.stringify(this.tasks, null, 2));
            console.log('✅ Tasks file updated');
        } catch (error) {
            console.error('Error saving tasks:', error.message);
        }
    }

    listPendingAnalysis() {
        console.log('\n📋 PENDING ANALYSIS FILES\n');
        console.log('═'.repeat(70));

        const analysisFiles = fs.readdirSync(CONFIG.logsDir)
            .filter(f => f.startsWith('task-') && f.endsWith('-analysis.json'))
            .sort();

        if (analysisFiles.length === 0) {
            console.log('\n✅ No pending analysis files found');
            console.log('   All tasks have been processed!\n');
            return;
        }

        for (const file of analysisFiles) {
            try {
                const filePath = path.join(CONFIG.logsDir, file);
                const analysis = JSON.parse(fs.readFileSync(filePath, 'utf8'));

                console.log(`\n📄 ${file}`);
                console.log(`   Task ID: ${analysis.taskId}`);
                console.log(`   Task: ${analysis.task}`);
                console.log(`   Priority: ${analysis.priority.toUpperCase()}`);
                console.log(`   Location: ${analysis.location}`);
                console.log(`   Analyzed: ${new Date(analysis.timestamp).toLocaleString()}`);

                // Check task status
                const taskStatus = this.getTaskStatus(analysis.taskId);
                if (taskStatus) {
                    console.log(`   Status: ${taskStatus.status}`);
                    if (taskStatus.notes) {
                        console.log(`   Notes: ${taskStatus.notes.substring(0, 60)}...`);
                    }
                }
            } catch (error) {
                console.log(`   ❌ Error reading file: ${error.message}`);
            }
        }

        console.log('\n' + '═'.repeat(70));
        console.log(`\nTotal pending: ${analysisFiles.length}`);
        console.log('\nCommands:');
        console.log('  node claude-implementation-handler.js show <task-id>     # View full analysis');
        console.log('  node claude-implementation-handler.js complete <task-id> # Mark as completed\n');
    }

    showAnalysis(taskId) {
        const file = `task-${taskId}-analysis.json`;
        const filePath = path.join(CONFIG.logsDir, file);

        if (!fs.existsSync(filePath)) {
            console.log(`\n❌ Analysis file not found: ${file}`);
            console.log('   Available files:');
            const files = fs.readdirSync(CONFIG.logsDir)
                .filter(f => f.startsWith('task-') && f.endsWith('-analysis.json'));
            files.forEach(f => console.log(`   - ${f.replace('task-', '').replace('-analysis.json', '')}`));
            return;
        }

        try {
            const analysis = JSON.parse(fs.readFileSync(filePath, 'utf8'));

            console.log('\n' + '═'.repeat(70));
            console.log(`TASK ANALYSIS: ${taskId}`);
            console.log('═'.repeat(70));
            console.log(`\nTask: ${analysis.task}`);
            console.log(`Priority: ${analysis.priority.toUpperCase()}`);
            console.log(`Location: ${analysis.location}`);
            console.log(`Analyzed: ${new Date(analysis.timestamp).toLocaleString()}`);
            console.log('\n' + '─'.repeat(70));
            console.log('AI TEAM ANALYSIS:');
            console.log('─'.repeat(70));

            for (const response of analysis.analysis) {
                if (response && response.model && response.response) {
                    console.log(`\n🤖 ${response.model}:`);
                    console.log('─'.repeat(70));
                    console.log(response.response);
                    console.log();
                }
            }

            console.log('═'.repeat(70));
            console.log('\nNext steps:');
            console.log(`1. Implement the code based on the analysis above`);
            console.log(`2. Test the implementation`);
            console.log(`3. Mark as complete: node claude-implementation-handler.js complete ${taskId}\n`);

        } catch (error) {
            console.log(`\n❌ Error reading analysis: ${error.message}`);
        }
    }

    completeTask(taskId, implementationNotes = '') {
        // Find and update the task
        let taskFound = false;

        for (const phase of this.tasks.phases) {
            for (const category of phase.categories) {
                const task = category.tasks.find(t => t.id === taskId);
                if (task) {
                    taskFound = true;
                    task.status = 'completed';
                    task.completedBy = 'Claude Code (Manual Implementation)';
                    task.completedAt = new Date().toISOString();
                    task.notes = implementationNotes || 'Implemented by Claude Code based on AI Team analysis';

                    console.log(`\n✅ Task ${taskId} marked as COMPLETED`);
                    console.log(`   Task: ${task.task}`);
                    console.log(`   Completed: ${task.completedAt}`);

                    this.saveTasks();

                    // Archive the analysis file
                    const analysisFile = path.join(CONFIG.logsDir, `task-${taskId}-analysis.json`);
                    if (fs.existsSync(analysisFile)) {
                        const archiveFile = path.join(CONFIG.logsDir, `task-${taskId}-analysis-completed.json`);
                        fs.renameSync(analysisFile, archiveFile);
                        console.log(`   Analysis file archived to: ${path.basename(archiveFile)}`);
                    }

                    break;
                }
            }
            if (taskFound) break;
        }

        if (!taskFound) {
            console.log(`\n❌ Task ${taskId} not found in tasks file`);
            console.log('   Make sure the task ID is correct');
        }
    }

    getTaskStatus(taskId) {
        for (const phase of this.tasks.phases) {
            for (const category of phase.categories) {
                const task = category.tasks.find(t => t.id === taskId);
                if (task) {
                    return {
                        status: task.status,
                        notes: task.notes
                    };
                }
            }
        }
        return null;
    }

    showStats() {
        let total = 0;
        let completed = 0;
        let pending = 0;
        let inProgress = 0;

        for (const phase of this.tasks.phases) {
            for (const category of phase.categories) {
                for (const task of category.tasks) {
                    total++;
                    if (task.status === 'completed') completed++;
                    else if (task.status === 'in_progress') inProgress++;
                    else pending++;
                }
            }
        }

        console.log('\n📊 TASK STATISTICS\n');
        console.log('═'.repeat(70));
        console.log(`Total Tasks:     ${total}`);
        console.log(`Completed:       ${completed} (${((completed/total)*100).toFixed(1)}%)`);
        console.log(`In Progress:     ${inProgress}`);
        console.log(`Pending:         ${pending}`);
        console.log('═'.repeat(70));
    }
}

// Main execution
const args = process.argv.slice(2);
const command = args[0];
const handler = new ClaudeImplementationHandler();

if (!command || command === 'list') {
    handler.listPendingAnalysis();
    handler.showStats();
} else if (command === 'show' && args[1]) {
    handler.showAnalysis(args[1]);
} else if (command === 'complete' && args[1]) {
    const notes = args.slice(2).join(' ');
    handler.completeTask(args[1], notes);
} else if (command === 'stats') {
    handler.showStats();
} else {
    console.log(`
Claude Code Implementation Handler

Usage:
  node claude-implementation-handler.js list              # List all pending analysis files
  node claude-implementation-handler.js show <task-id>    # Show detailed analysis for a task
  node claude-implementation-handler.js complete <task-id> [notes] # Mark task as completed
  node claude-implementation-handler.js stats             # Show task statistics

Examples:
  node claude-implementation-handler.js list
  node claude-implementation-handler.js show CLIENT_001
  node claude-implementation-handler.js complete CLIENT_001 "Implemented job wizard and wallet integration"
`);
}
