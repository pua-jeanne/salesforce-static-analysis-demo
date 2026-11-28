import { readFileSync } from 'node:fs';

const [reportPath, scanOutcome] = process.argv.slice(2);
const severityNames = ['Critical', 'High', 'Moderate', 'Low', 'Info'];
const maxFindings = 50;

function markdownCell(value) {
  return String(value ?? '—')
    .replace(/[\r\n]+/g, ' ')
    .replace(/[&<>"'`|\\[\]*_~!:]/g, character => `&#${character.charCodeAt(0)};`);
}

function readFindings() {
  try {
    const report = JSON.parse(readFileSync(reportPath, 'utf8'));
    if (Array.isArray(report.violations) && report.violationCounts?.total === report.violations.length) {
      return report.violations;
    }
  } catch {
    // The analyzer or one of its setup steps may have failed before writing JSON.
  }
  return null;
}

const findings = readFindings();
const lines = ['## Apex static analysis', ''];

if (findings === null || !['success', 'failure'].includes(scanOutcome) || (scanOutcome === 'failure' && !findings.length)) {
  lines.push('**Scan results unavailable.** Check the workflow logs for the setup or analyzer error.');
} else {
  const counts = severityNames.map((name, index) =>
    `${name}: ${findings.filter(finding => finding.severity === index + 1).length}`);
  lines.push(
    scanOutcome === 'success' ? '**Passed.**' : '**Failed.** Review the findings and rerun the check after fixing them.',
    '',
    `**${findings.length} ${findings.length === 1 ? 'finding' : 'findings'}** · ${counts.join(' · ')}`,
  );
  if (findings.length) {
    lines.push('', '| Severity | Rule | Location | Finding and next step |', '| --- | --- | --- | --- |');
    for (const finding of findings.sort((a, b) => a.severity - b.severity).slice(0, maxFindings)) {
      const location = finding.locations?.[finding.primaryLocationIndex ?? 0];
      const file = location?.file ? [location.file, location.startLine].filter(Boolean).join(':') : 'Unavailable';
      const guidance = finding.engine === 'pmd' && finding.rule === 'AvoidDebugStatements'
        ? 'Remove the debug statement and push the fix to rerun the check.'
        : finding.message;
      lines.push(`| ${[severityNames[finding.severity - 1] ?? 'Unknown', finding.rule, file, guidance].map(markdownCell).join(' | ')} |`);
    }
    if (findings.length > maxFindings) lines.push('', `Showing the first ${maxFindings} findings by severity.`);
  }
  lines.push('', 'Download the **salesforce-code-analyzer** run artifact for the full HTML and JSON reports.');
}

console.log(lines.join('\n'));
