import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const [reportPath, scanOutcome, dashboardPath] = process.argv.slice(2);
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
const available = findings !== null && ['success', 'failure'].includes(scanOutcome)
  && (scanOutcome === 'success' || findings.length > 0);
const failed = scanOutcome === 'failure';
const counts = severityNames.map((_, index) =>
  findings?.filter(finding => finding.severity === index + 1).length ?? 0);
const rows = (findings ?? []).sort((a, b) => a.severity - b.severity).slice(0, maxFindings).map(finding => {
  const location = finding.locations?.[finding.primaryLocationIndex ?? 0];
  return {
    rule: finding.rule,
    severity: severityNames[finding.severity - 1] ?? 'Unknown',
    file: location?.file ? [location.file, location.startLine].filter(Boolean).join(':') : 'Unavailable',
    guidance: finding.engine === 'pmd' && finding.rule === 'AvoidDebugStatements'
      ? 'Remove the debug statement and push the fix to rerun the check.'
      : finding.message,
  };
});
const lines = ['## Apex static analysis', ''];

if (!available) {
  lines.push('**⚪ Scan results unavailable.** Check the workflow logs for the setup or analyzer error.');
} else {
  lines.push(
    failed ? '**🔴 Failed.** Review the findings and rerun the check after fixing them.'
      : findings.length ? '**🟡 Passed with findings.**' : '**🟢 Passed.**',
    '',
    `**${findings.length} ${findings.length === 1 ? 'finding' : 'findings'}** · ${severityNames.map((name, index) => `${name}: ${counts[index]}`).join(' · ')}`,
  );
  if (rows.length) {
    lines.push('', '| Severity | Rule | Location | Finding and next step |', '| --- | --- | --- | --- |');
    for (const { severity, rule, file, guidance } of rows) {
      lines.push(`| ${[severity, rule, file, guidance].map(markdownCell).join(' | ')} |`);
    }
    if (findings.length > maxFindings) lines.push('', `Showing the first ${maxFindings} findings by severity.`);
  }
}
lines.push('', 'Download the **salesforce-code-analyzer** run artifact and open **pr-quality-report.html** for the visual dashboard.');

if (dashboardPath) {
  const event = process.env.GITHUB_EVENT_PATH ? JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8')) : {};
  const pull = event.pull_request;
  const title = pull ? `PR #${pull.number}: ${pull.title}` : process.env.GITHUB_REF_NAME || 'Apex static analysis';
  const status = !available ? 'Scan unavailable' : failed ? 'Static analysis failed'
    : findings.length ? 'Passed with warnings' : 'Static analysis passed';
  const tone = !available ? 'moderate' : failed ? 'critical' : 'passed';
  const nextStep = !available ? 'Check the workflow logs for the setup or analyzer error.'
    : failed ? 'Fix the blocking finding and rerun the check.' : 'Static analysis complete. Review any remaining findings.';
  const metrics = available ? `<dl>${severityNames.map((name, index) => `
    <div><dt>${name}</dt><dd class="${name.toLowerCase()}">${counts[index]}</dd></div>`).join('')}</dl>` : '';
  const details = available && rows.length ? `<ul>${rows.map(row => `
    <li><small>${markdownCell(row.rule)} / ${markdownCell(row.file)}</small>
    <p>${markdownCell(row.guidance)}</p>
    <span class="${row.severity.toLowerCase()}">${row.severity}</span></li>`).join('')}</ul>` : '';
  mkdirSync(dirname(dashboardPath), { recursive: true });
  writeFileSync(dashboardPath, `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>PR quality report</title>
<style>
* { box-sizing: border-box; }
body { margin: 0; background: #f6f8fc; color: #142135; font: 16px/1.55 system-ui, sans-serif; }
main { max-width: 960px; margin: 0 auto; padding: clamp(20px, 5vw, 68px); }
h1 { font-size: clamp(28px, 5vw, 42px); margin: 0; letter-spacing: -.035em; }
header p { margin: 4px 0 24px; color: #43546a; }
section { border-radius: 20px; padding: clamp(20px, 4vw, 38px); background: #171d29; color: #f2f6fc; overflow-wrap: anywhere; }
h2 { font-size: clamp(20px, 3vw, 26px); margin: 0 0 6px; line-height: 1.25; }
.status { margin: 0; font-weight: 750; text-transform: uppercase; }
dl { display: grid; grid-template-columns: repeat(5, 1fr); gap: 12px; margin: 24px 0; }
dl div { display: flex; flex-direction: column-reverse; }
dt, small { color: #b9c5d5; }
dd { margin: 0; font-size: clamp(26px, 6vw, 48px); font-weight: 800; line-height: 1.15; }
ul { list-style: none; padding: 0; margin: 0 0 24px; }
li { border-top: 1px solid #354052; padding: 16px 0; }
li p { margin: 3px 0; font-weight: 650; }
.next { border-top: 1px solid #354052; margin: 20px 0 0; padding-top: 16px; font-weight: 700; }
.passed { color: #5af18e; }
.critical { color: #ff8188; }
.high { color: #ff9f55; }
.moderate { color: #ffce53; }
.low { color: #82baff; }
.info, .unknown { color: #b9c5d5; }
@media (max-width: 540px) { dl { grid-template-columns: repeat(auto-fit, minmax(70px, 1fr)); } }
@media print { body, section { print-color-adjust: exact; } li { break-inside: avoid; } }
</style>
</head>
<body><main>
<header><h1>PR quality report</h1><p>Salesforce Code Analyzer · Apex static analysis</p></header>
<section aria-label="Scan results">
<h2>${markdownCell(title)}</h2>
<p class="status ${tone}">${status}</p>
${metrics}
${details}
${available && findings.length > maxFindings ? `<p>Showing the first ${maxFindings} findings by severity. See the native reports for the full list.</p>` : ''}
<p class="next ${tone}">${nextStep}</p>
</section>
</main></body>
</html>`);
}

console.log(lines.join('\n'));
