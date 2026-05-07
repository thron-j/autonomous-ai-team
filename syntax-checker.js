/**
 * JavaScript Syntax Error Scanner
 * Scans all .js files in a directory for syntax errors
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

// Configuration
const TARGET_DIR = path.resolve('E:\\VFT_POUW\\VFTCHAIN_PRODUCTION_FINAL\\01_CUSTOMER_CLIENT\\customer-client-3.1-optimus\\src');
const REPORT_PATH = path.resolve('E:\\VFT_POUW\\VFTCHAIN_PRODUCTION_FINAL\\09_SUPER_AI_TEAM\\logs\\syntax-errors-report.txt');

// Results storage
const results = {
  totalFiles: 0,
  scannedFiles: 0,
  filesWithErrors: [],
  filesWithoutErrors: [],
  errors: [],
  skippedFiles: []
};

/**
 * Recursively find all .js files in a directory
 */
function findJsFiles(dir, fileList = []) {
  try {
    const files = fs.readdirSync(dir);

    files.forEach(file => {
      const filePath = path.join(dir, file);

      try {
        const stat = fs.statSync(filePath);

        if (stat.isDirectory()) {
          findJsFiles(filePath, fileList);
        } else if (stat.isFile() && file.endsWith('.js')) {
          fileList.push(filePath);
        }
      } catch (err) {
        results.skippedFiles.push({
          file: filePath,
          reason: `Cannot access: ${err.message}`
        });
      }
    });
  } catch (err) {
    console.error(`Error reading directory ${dir}: ${err.message}`);
  }

  return fileList;
}

/**
 * Check a single file for syntax errors
 */
function checkFileSyntax(filePath) {
  try {
    const code = fs.readFileSync(filePath, 'utf8');

    // Try to parse the code using VM module
    try {
      new vm.Script(code, { filename: filePath });
      return null; // No errors
    } catch (syntaxError) {
      return {
        file: filePath,
        error: syntaxError.message,
        line: syntaxError.lineNumber || extractLineNumber(syntaxError.stack),
        column: syntaxError.columnNumber || null,
        stack: syntaxError.stack
      };
    }
  } catch (readError) {
    return {
      file: filePath,
      error: `File read error: ${readError.message}`,
      line: null,
      column: null,
      stack: readError.stack
    };
  }
}

/**
 * Extract line number from error stack if not directly available
 */
function extractLineNumber(stack) {
  if (!stack) return null;

  const match = stack.match(/:(\d+):(\d+)/);
  return match ? parseInt(match[1]) : null;
}

/**
 * Format error for display
 */
function formatError(errorInfo) {
  let formatted = `\n${'='.repeat(80)}\n`;
  formatted += `FILE: ${errorInfo.file}\n`;
  formatted += `${'='.repeat(80)}\n`;
  formatted += `ERROR: ${errorInfo.error}\n`;

  if (errorInfo.line) {
    formatted += `LINE: ${errorInfo.line}`;
    if (errorInfo.column) {
      formatted += `, COLUMN: ${errorInfo.column}`;
    }
    formatted += '\n';
  }

  formatted += `\nSTACK TRACE:\n${errorInfo.stack}\n`;

  return formatted;
}

/**
 * Generate comprehensive report
 */
function generateReport() {
  const timestamp = new Date().toISOString();
  let report = '';

  report += '╔' + '═'.repeat(78) + '╗\n';
  report += '║' + ' '.repeat(20) + 'JAVASCRIPT SYNTAX ERROR REPORT' + ' '.repeat(28) + '║\n';
  report += '╚' + '═'.repeat(78) + '╝\n\n';

  report += `Generated: ${timestamp}\n`;
  report += `Scan Directory: ${TARGET_DIR}\n\n`;

  // Summary Section
  report += '╔' + '═'.repeat(78) + '╗\n';
  report += '║' + ' '.repeat(30) + 'SUMMARY' + ' '.repeat(41) + '║\n';
  report += '╚' + '═'.repeat(78) + '╝\n\n';

  report += `Total Files Found:       ${results.totalFiles}\n`;
  report += `Files Scanned:           ${results.scannedFiles}\n`;
  report += `Files with Errors:       ${results.filesWithErrors.length}\n`;
  report += `Files without Errors:    ${results.filesWithoutErrors.length}\n`;
  report += `Files Skipped:           ${results.skippedFiles.length}\n\n`;

  // Error Rate
  const errorRate = results.scannedFiles > 0
    ? ((results.filesWithErrors.length / results.scannedFiles) * 100).toFixed(2)
    : 0;
  report += `Error Rate:              ${errorRate}%\n\n`;

  // Files with Errors Section
  if (results.filesWithErrors.length > 0) {
    report += '\n╔' + '═'.repeat(78) + '╗\n';
    report += '║' + ' '.repeat(25) + 'FILES WITH ERRORS' + ' '.repeat(36) + '║\n';
    report += '╚' + '═'.repeat(78) + '╝\n';

    results.filesWithErrors.forEach((file, index) => {
      report += `\n${index + 1}. ${file}\n`;
    });

    report += '\n\n╔' + '═'.repeat(78) + '╗\n';
    report += '║' + ' '.repeat(25) + 'DETAILED ERRORS' + ' '.repeat(38) + '║\n';
    report += '╚' + '═'.repeat(78) + '╝\n';

    results.errors.forEach(errorInfo => {
      report += formatError(errorInfo);
    });
  } else {
    report += '\n' + '★'.repeat(80) + '\n';
    report += ' '.repeat(20) + 'NO SYNTAX ERRORS FOUND!\n';
    report += '★'.repeat(80) + '\n\n';
  }

  // Skipped Files Section
  if (results.skippedFiles.length > 0) {
    report += '\n╔' + '═'.repeat(78) + '╗\n';
    report += '║' + ' '.repeat(27) + 'SKIPPED FILES' + ' '.repeat(38) + '║\n';
    report += '╚' + '═'.repeat(78) + '╝\n\n';

    results.skippedFiles.forEach((skip, index) => {
      report += `${index + 1}. ${skip.file}\n`;
      report += `   Reason: ${skip.reason}\n\n`;
    });
  }

  // Files without Errors (Sample - first 20)
  if (results.filesWithoutErrors.length > 0) {
    report += '\n╔' + '═'.repeat(78) + '╗\n';
    report += '║' + ' '.repeat(22) + 'FILES WITHOUT ERRORS' + ' '.repeat(36) + '║\n';
    report += '╚' + '═'.repeat(78) + '╝\n\n';

    const sampleSize = Math.min(20, results.filesWithoutErrors.length);
    report += `Showing ${sampleSize} of ${results.filesWithoutErrors.length} clean files:\n\n`;

    for (let i = 0; i < sampleSize; i++) {
      report += `${i + 1}. ${results.filesWithoutErrors[i]}\n`;
    }

    if (results.filesWithoutErrors.length > 20) {
      report += `\n... and ${results.filesWithoutErrors.length - 20} more files without errors.\n`;
    }
  }

  report += '\n' + '═'.repeat(80) + '\n';
  report += 'END OF REPORT\n';
  report += '═'.repeat(80) + '\n';

  return report;
}

/**
 * Main execution
 */
function main() {
  console.log('JavaScript Syntax Error Scanner');
  console.log('================================\n');

  console.log(`Scanning directory: ${TARGET_DIR}`);
  console.log('Finding all .js files...\n');

  // Find all JS files
  const jsFiles = findJsFiles(TARGET_DIR);
  results.totalFiles = jsFiles.length;

  console.log(`Found ${results.totalFiles} JavaScript files.`);
  console.log('Checking syntax...\n');

  // Check each file
  jsFiles.forEach((file, index) => {
    const relPath = path.relative(TARGET_DIR, file);
    process.stdout.write(`\rProgress: ${index + 1}/${results.totalFiles} - ${relPath.substring(0, 50)}...`);

    const errorInfo = checkFileSyntax(file);
    results.scannedFiles++;

    if (errorInfo) {
      results.filesWithErrors.push(file);
      results.errors.push(errorInfo);
    } else {
      results.filesWithoutErrors.push(file);
    }
  });

  console.log('\n\nScan complete!\n');

  // Generate report
  console.log('Generating report...');
  const report = generateReport();

  // Save report
  try {
    fs.writeFileSync(REPORT_PATH, report, 'utf8');
    console.log(`\nReport saved to: ${REPORT_PATH}`);
  } catch (err) {
    console.error(`\nError saving report: ${err.message}`);
    console.log('\n--- REPORT CONTENT ---\n');
    console.log(report);
  }

  // Display summary
  console.log('\n' + '='.repeat(80));
  console.log('SCAN SUMMARY');
  console.log('='.repeat(80));
  console.log(`Total Files:         ${results.totalFiles}`);
  console.log(`Scanned:             ${results.scannedFiles}`);
  console.log(`With Errors:         ${results.filesWithErrors.length}`);
  console.log(`Without Errors:      ${results.filesWithoutErrors.length}`);
  console.log(`Skipped:             ${results.skippedFiles.length}`);
  console.log('='.repeat(80));

  if (results.filesWithErrors.length > 0) {
    console.log('\n⚠ ERRORS FOUND ⚠');
    console.log('\nFiles with syntax errors:');
    results.filesWithErrors.forEach((file, index) => {
      console.log(`  ${index + 1}. ${path.relative(TARGET_DIR, file)}`);
    });
    process.exit(1);
  } else {
    console.log('\n✓ All files passed syntax check!');
    process.exit(0);
  }
}

// Run the scanner
main();
