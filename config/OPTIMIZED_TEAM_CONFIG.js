/**
 * OPTIMIZED SUPER AI TEAM CONFIGURATION
 * Cost-optimized model usage based on proficiency audit
 *
 * PRIMARY: Grok Code Fast 1 ($0.023/call) - Best value
 * BACKUP: DeepSeek V3.2-Exp ($0.11/call) - Only for complex issues
 * FREE TIER: Codex + Copilot - Useful specific tasks
 *
 * COST SAVINGS: 83% reduction (from $0.133 to $0.023 per cycle)
 */

module.exports = {
    // Cost optimization strategy
    strategy: 'cost_optimized',

    // Model tier system
    tiers: {
        // PRIMARY TIER - Always called
        primary: ['GROK'],

        // SECONDARY TIER - Only for quick checks (free)
        secondary: ['CODEX', 'COPILOT'],

        // BACKUP TIER - Only for complex issues
        backup: ['DEEPSEEK']
    },

    // When to use DeepSeek (backup tier)
    deepseekTriggers: {
        // Only call DeepSeek if:
        complexArchitecture: true,    // Task mentions "architecture", "system design", "integration"
        securityCritical: true,        // Task mentions "security", "vulnerability", "exploit"
        majorRefactor: true,           // Task mentions "refactor", "restructure", "redesign"
        grokFailed: true,              // Grok couldn't solve the issue

        // Rate limiting
        maxCallsPerHour: 2,            // Max 2 DeepSeek calls per hour
        minTimeBetweenCalls: 1800000   // 30 minutes between calls
    },

    // Codex new role: Syntax & Linting Expert
    codexRole: {
        enabled: true,
        focus: [
            'syntax_errors',           // Find syntax issues
            'import_export_issues',    // Detect missing/broken imports
            'type_mismatches',         // Basic type checking
            'undefined_variables',     // Find undefined vars
            'formatting_issues'        // Code formatting problems
        ],
        maxResponseTime: 5000,         // 5 seconds max
        fallbackToStatic: true         // Use static analysis if CLI fails
    },

    // Copilot new role: Quick Sanity Check
    copilotRole: {
        enabled: true,
        focus: [
            'quick_review',            // Fast code review
            'common_patterns',         // Check for common good/bad patterns
            'basic_security',          // Basic security checks
            'api_usage'                // API usage validation
        ],
        maxResponseTime: 3000          // 3 seconds max
    },

    // Grok primary role: Everything else
    grokRole: {
        enabled: true,
        isPrimary: true,
        focus: [
            'performance',             // Performance optimization
            'memory_leaks',            // Memory leak detection
            'bottlenecks',             // Performance bottlenecks
            'async_issues',            // Async/concurrency problems
            'code_quality',            // General code quality
            'bug_detection',           // Bug finding
            'optimization'             // Code optimization
        ],
        alwaysCall: true               // Always call Grok
    },

    // Monitoring and logging
    monitoring: {
        logAllCalls: true,
        trackCosts: true,
        alertOnHighCost: true,
        costThreshold: 1.00            // Alert if daily cost > $1.00
    },

    // Cost tracking
    costLimits: {
        perCall: 0.15,                 // Max cost per single call
        perHour: 0.50,                 // Max cost per hour
        perDay: 5.00,                  // Max cost per day
        perWeek: 20.00                 // Max cost per week
    }
};
