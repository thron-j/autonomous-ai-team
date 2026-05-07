/**
 * Console.log Cleanup Tool
 * Removes 90% of console.log statements from codebase
 * Keeps only critical error logging and important info
 */

const fs = require('fs');
const path = require('path');

// Patterns to keep (critical logging)
const KEEP_PATTERNS = [
    /console\.error/i,
    /console\.warn.*critical/i,
    /console\.log.*\berror\b/i,
    /console\.log.*\bfatal\b/i,
    /console\.log.*\bfailed\b/i,
    /console\.log.*initialization/i,
    /console\.log.*\bstarted\b/i,
    /console\.log.*\bconnected\b/i
];

// Directories to process
const DIRECTORIES = [
    'E:/VFT_POUW/VFTCHAIN_PRODUCTION_FINAL/01_CUSTOMER_CLIENT/customer-client-3.1-optimus/src',
    'E:/VFT_POUW/VFTCHAIN_PRODUCTION_FINAL/01_CUSTOMER_CLIENT/desktop-client/src',
    'E:/VFT_POUW/VFTCHAIN_PRODUCTION_FINAL/02_COMPUTE_CLIENT',
    'E:/VFT_POUW/VFTCHAIN_PRODUCTION_FINAL/03_BACKEND_SERVICES'
];

// Directories to exclude
const EXCLUDE_DIRS = ['node_modules', '_archive', 'backup', 'dist', '.git', 'AI_BUILDER_BACKUP'];

class ConsoleLogCleaner {
    constructor() {
        this.stats = {
            filesProcessed: 0,
            totalConsoleLogsFound: 0,
            consoleLogsRemoved: 0,
            consoleLogsKept: 0,
            errors: []
        };
    }

    /**
     * Check if a console.log line should be kept
     */
    shouldKeepLine(line) {
        return KEEP_PATTERNS.some(pattern => pattern.test(line));
    }

    /**
     * Process a single file
     */
    processFile(filePath) {
        try {
            const content = fs.readFileSync(filePath, 'utf8');
            const lines = content.split('\n');
            const newLines = [];
            let inMultilineComment = false;
            let modified = false;

            for (let i = 0; i < lines.length; i++) {
                const line = lines[i];
                const trimmed = line.trim();

                // Track multiline comments
                if (trimmed.includes('/*')) inMultilineComment = true;
                if (trimmed.includes('*/')) inMultilineComment = false;

                // Skip if in comment
                if (inMultilineComment || trimmed.startsWith('//')) {
                    newLines.push(line);
                    continue;
                }

                // Check for console.log
                if (line.match(/console\.(log|info|debug)/)) {
                    this.stats.totalConsoleLogsFound++;

                    if (this.shouldKeepLine(line)) {
                        // Keep critical logging
                        this.stats.consoleLogsKept++;
                        newLines.push(line);
                    } else {
                        // Remove by commenting out or deleting
                        this.stats.consoleLogsRemoved++;
                        modified = true;
                        // Keep the line commented for safety
                        newLines.push(line.replace(/console\.(log|info|debug)/, '// REMOVED: console.$1'));
                    }
                } else {
                    newLines.push(line);
                }
            }

            // Write back if modified
            if (modified) {
                fs.writeFileSync(filePath, newLines.join('\n'), 'utf8');
                return true;
            }

            return false;
        } catch (error) {
            this.stats.errors.push({ file: filePath, error: error.message });
            return false;
        }
    }

    /**
     * Process directory recursively
     */
    processDirectory(dirPath) {
        if (!fs.existsSync(dirPath)) {
            console.warn(`Directory not found: ${dirPath}`);
            return;
        }

        const entries = fs.readdirSync(dirPath, { withFileTypes: true });

        for (const entry of entries) {
            const fullPath = path.join(dirPath, entry.name);

            // Skip excluded directories
            if (entry.isDirectory()) {
                if (EXCLUDE_DIRS.includes(entry.name)) {
                    continue;
                }
                this.processDirectory(fullPath);
            } else if (entry.isFile() && entry.name.endsWith('.js')) {
                this.stats.filesProcessed++;
                this.processFile(fullPath);

                // Progress indicator
                if (this.stats.filesProcessed % 50 === 0) {
                    console.log(`Processed ${this.stats.filesProcessed} files...`);
                }
            }
        }
    }

    /**
     * Run cleanup
     */
    run() {
        console.log('Starting console.log cleanup...\n');
        const startTime = Date.now();

        for (const dir of DIRECTORIES) {
            console.log(`Processing directory: ${dir}`);
            this.processDirectory(dir);
        }

        const duration = ((Date.now() - startTime) / 1000).toFixed(2);

        console.log('\n========================================');
        console.log('CONSOLE.LOG CLEANUP COMPLETE');
        console.log('========================================');
        console.log(`Files Processed: ${this.stats.filesProcessed}`);
        console.log(`Total console.logs Found: ${this.stats.totalConsoleLogsFound}`);
        console.log(`Console.logs Removed: ${this.stats.consoleLogsRemoved}`);
        console.log(`Console.logs Kept: ${this.stats.consoleLogsKept}`);
        console.log(`Removal Rate: ${((this.stats.consoleLogsRemoved / this.stats.totalConsoleLogsFound) * 100).toFixed(1)}%`);
        console.log(`Duration: ${duration}s`);

        if (this.stats.errors.length > 0) {
            console.log(`\nErrors encountered: ${this.stats.errors.length}`);
            this.stats.errors.slice(0, 10).forEach(err => {
                console.log(`  - ${err.file}: ${err.error}`);
            });
        }

        console.log('\n========================================\n');

        // Save report
        this.saveReport();
    }

    /**
     * Save cleanup report
     */
    saveReport() {
        const reportPath = 'E:/VFT_POUW/VFTCHAIN_PRODUCTION_FINAL/09_SUPER_AI_TEAM/reports/console-log-cleanup-report.json';
        const report = {
            timestamp: new Date().toISOString(),
            stats: this.stats
        };

        try {
            const dir = path.dirname(reportPath);
            if (!fs.existsSync(dir)) {
                fs.mkdirSync(dir, { recursive: true });
            }
            fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
            console.log(`Report saved to: ${reportPath}`);
        } catch (error) {
            console.error(`Failed to save report: ${error.message}`);
        }
    }
}

// Run if called directly
if (require.main === module) {
    const cleaner = new ConsoleLogCleaner();
    cleaner.run();
}

module.exports = ConsoleLogCleaner;
