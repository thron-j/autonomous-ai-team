/**
 * Code Consolidation Tool
 * Automates the consolidation of duplicate files according to CONSOLIDATION_PLAN.md
 */

const fs = require('fs');
const path = require('path');

const BASE_PATH = 'E:/VFT_POUW/VFTCHAIN_PRODUCTION_FINAL/01_CUSTOMER_CLIENT/customer-client-3.1-optimus';

const consolidationRules = {
    aiBuilder: {
        canonical: 'src/components/ai-builder-wizard.js',
        filesToRemove: [
            'src/complete-ai-builder-system.js',
            'src/ultimate-ai-builder-wizard.js',
            'src/ai-builder-enhancements.js',
            'src/ai-builder-navigation.js',
            'src/components/ai-builder-core.js',
            'src/components/ai-builder-enhanced.js',
            'src/components/ai-builder-ui.js',
            'src/tab-content-ai-builder-enhanced.js',
            'src/unified-ai-builder-launcher.js'
        ],
        filesToKeep: [
            'src/components/ai-builder-wizard.js',  // Canonical
            'src/components/ai-builder-loader.js',  // Utility
            'src/tab-content-ai-builder.js'         // Tab integration
        ]
    },
    cart: {
        canonical: 'src/master-system-cart.js',
        filesToRemove: [
            'src/ai-cart-system.js.DISABLED',
            'src/components/ai-cart-system.js.DISABLED',
            'src/restore-sophisticated-cart.js.DISABLED'
        ],
        filesToKeep: [
            'src/master-system-cart.js'
        ]
    },
    tabs: {
        keepStructure: true,
        filesToRemove: [
            // These will be reorganized, not removed
        ],
        reorganize: {
            'src/modules/tab-system/tab-core.js': [
                'src/tab-loader-system.js',
                'src/tab-loader-core.js',
                'src/modules/tab-loader-bridge.js',
                'src/modules/tab-system-core.js'
            ]
        }
    }
};

class ConsolidationTool {
    constructor() {
        this.stats = {
            filesRemoved: 0,
            filesRenamed: 0,
            filesCreated: 0,
            errors: []
        };
        this.dryRun = true; // Safety first
    }

    /**
     * Set dry run mode
     */
    setDryRun(dryRun) {
        this.dryRun = dryRun;
        console.log(`Dry run mode: ${this.dryRun ? 'ON (no changes will be made)' : 'OFF (will make changes)'}`);
    }

    /**
     * Remove duplicate AI Builder files
     */
    consolidateAIBuilder() {
        console.log('\n========================================');
        console.log('AI BUILDER CONSOLIDATION');
        console.log('========================================\n');

        const canonical = path.join(BASE_PATH, consolidationRules.aiBuilder.canonical);

        if (!fs.existsSync(canonical)) {
            console.error(`❌ Canonical file not found: ${canonical}`);
            this.stats.errors.push(`Canonical AI Builder file not found`);
            return;
        }

        console.log(`✅ Canonical file exists: ${consolidationRules.aiBuilder.canonical}`);
        console.log('\nFiles to remove:');

        for (const fileToRemove of consolidationRules.aiBuilder.filesToRemove) {
            const fullPath = path.join(BASE_PATH, fileToRemove);

            if (fs.existsSync(fullPath)) {
                console.log(`  - ${fileToRemove}`);

                if (!this.dryRun) {
                    try {
                        // Backup before removing
                        const backupPath = fullPath + '.backup';
                        fs.copyFileSync(fullPath, backupPath);
                        fs.unlinkSync(fullPath);
                        this.stats.filesRemoved++;
                        console.log(`    ✅ Removed (backup created)`);
                    } catch (error) {
                        console.log(`    ❌ Error: ${error.message}`);
                        this.stats.errors.push({ file: fileToRemove, error: error.message });
                    }
                } else {
                    console.log(`    (would remove in live mode)`);
                }
            } else {
                console.log(`  - ${fileToRemove} (already removed)`);
            }
        }

        console.log('\nFiles to keep:');
        for (const fileToKeep of consolidationRules.aiBuilder.filesToKeep) {
            const fullPath = path.join(BASE_PATH, fileToKeep);
            const exists = fs.existsSync(fullPath) ? '✅' : '❌ MISSING';
            console.log(`  ${exists} ${fileToKeep}`);
        }
    }

    /**
     * Remove duplicate Cart files
     */
    consolidateCart() {
        console.log('\n========================================');
        console.log('CART SYSTEM CONSOLIDATION');
        console.log('========================================\n');

        const canonical = path.join(BASE_PATH, consolidationRules.cart.canonical);

        if (!fs.existsSync(canonical)) {
            console.error(`❌ Canonical file not found: ${canonical}`);
            this.stats.errors.push(`Canonical Cart file not found`);
            return;
        }

        console.log(`✅ Canonical file exists: ${consolidationRules.cart.canonical}`);
        console.log('\nFiles to remove:');

        for (const fileToRemove of consolidationRules.cart.filesToRemove) {
            const fullPath = path.join(BASE_PATH, fileToRemove);

            if (fs.existsSync(fullPath)) {
                console.log(`  - ${fileToRemove}`);

                if (!this.dryRun) {
                    try {
                        fs.unlinkSync(fullPath);
                        this.stats.filesRemoved++;
                        console.log(`    ✅ Removed`);
                    } catch (error) {
                        console.log(`    ❌ Error: ${error.message}`);
                        this.stats.errors.push({ file: fileToRemove, error: error.message });
                    }
                } else {
                    console.log(`    (would remove in live mode)`);
                }
            } else {
                console.log(`  - ${fileToRemove} (already removed or doesn't exist)`);
            }
        }
    }

    /**
     * Generate dependency report
     */
    generateDependencyReport() {
        console.log('\n========================================');
        console.log('DEPENDENCY ANALYSIS');
        console.log('========================================\n');

        console.log('Scanning for imports of files to be removed...\n');

        const filesToCheck = [
            ...consolidationRules.aiBuilder.filesToRemove,
            ...consolidationRules.cart.filesToRemove
        ];

        const srcDir = path.join(BASE_PATH, 'src');
        const dependencies = this.scanForDependencies(srcDir, filesToCheck);

        if (Object.keys(dependencies).length === 0) {
            console.log('✅ No dependencies found on files to be removed.');
        } else {
            console.log('⚠️  Dependencies found:');
            for (const [file, importedBy] of Object.entries(dependencies)) {
                console.log(`\n  ${file} is imported by:`);
                importedBy.forEach(importer => console.log(`    - ${importer}`));
            }
        }

        return dependencies;
    }

    /**
     * Scan for dependencies
     */
    scanForDependencies(dir, filesToCheck) {
        const dependencies = {};

        const scanDirectory = (currentDir) => {
            const entries = fs.readdirSync(currentDir, { withFileTypes: true });

            for (const entry of entries) {
                const fullPath = path.join(currentDir, entry.name);

                if (entry.isDirectory()) {
                    if (entry.name !== 'node_modules' && entry.name !== '_archive') {
                        scanDirectory(fullPath);
                    }
                } else if (entry.isFile() && entry.name.endsWith('.js')) {
                    const content = fs.readFileSync(fullPath, 'utf8');

                    for (const fileToCheck of filesToCheck) {
                        const fileName = path.basename(fileToCheck, '.js');
                        const importPattern = new RegExp(`(import|require).*${fileName}`, 'g');

                        if (importPattern.test(content)) {
                            if (!dependencies[fileToCheck]) {
                                dependencies[fileToCheck] = [];
                            }
                            const relativePath = path.relative(BASE_PATH, fullPath);
                            dependencies[fileToCheck].push(relativePath);
                        }
                    }
                }
            }
        };

        if (fs.existsSync(dir)) {
            scanDirectory(dir);
        }

        return dependencies;
    }

    /**
     * Generate final report
     */
    generateReport() {
        console.log('\n========================================');
        console.log('CONSOLIDATION SUMMARY');
        console.log('========================================\n');

        console.log(`Mode: ${this.dryRun ? 'DRY RUN (no changes made)' : 'LIVE (changes applied)'}`);
        console.log(`Files removed: ${this.stats.filesRemoved}`);
        console.log(`Files renamed: ${this.stats.filesRenamed}`);
        console.log(`Files created: ${this.stats.filesCreated}`);
        console.log(`Errors: ${this.stats.errors.length}`);

        if (this.stats.errors.length > 0) {
            console.log('\nErrors encountered:');
            this.stats.errors.forEach(err => {
                console.log(`  - ${typeof err === 'string' ? err : `${err.file}: ${err.error}`}`);
            });
        }

        // Calculate reduction
        const beforeCount = consolidationRules.aiBuilder.filesToRemove.length +
                           consolidationRules.cart.filesToRemove.length +
                           consolidationRules.aiBuilder.filesToKeep.length +
                           consolidationRules.cart.filesToKeep.length;
        const afterCount = consolidationRules.aiBuilder.filesToKeep.length +
                          consolidationRules.cart.filesToKeep.length;
        const reduction = ((1 - afterCount / beforeCount) * 100).toFixed(1);

        console.log(`\nFile count reduction:`);
        console.log(`  Before: ${beforeCount} files`);
        console.log(`  After: ${afterCount} files`);
        console.log(`  Reduction: ${reduction}%`);

        console.log('\n========================================\n');
    }

    /**
     * Run consolidation
     */
    run(mode = 'dry-run') {
        console.log('\n╔═══════════════════════════════════════╗');
        console.log('║   CODE CONSOLIDATION TOOL             ║');
        console.log('╚═══════════════════════════════════════╝\n');

        this.setDryRun(mode === 'dry-run');

        // Step 1: Check dependencies
        const dependencies = this.generateDependencyReport();

        if (Object.keys(dependencies).length > 0 && !this.dryRun) {
            console.log('\n⚠️  Warning: Dependencies found. Please update imports before running in live mode.');
            console.log('Run in dry-run mode to see details.');
            return;
        }

        // Step 2: Consolidate AI Builder
        this.consolidateAIBuilder();

        // Step 3: Consolidate Cart
        this.consolidateCart();

        // Step 4: Generate report
        this.generateReport();

        if (this.dryRun) {
            console.log('To apply changes, run with: node consolidate-duplicates.js live');
        }
    }
}

// Run if called directly
if (require.main === module) {
    const mode = process.argv[2] || 'dry-run';
    const tool = new ConsolidationTool();
    tool.run(mode);
}

module.exports = ConsolidationTool;
