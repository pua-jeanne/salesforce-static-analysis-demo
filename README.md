# Salesforce static analysis demo

GitHub Actions runs Salesforce Code Analyzer v5 against sample Apex. It requires no Salesforce org, credentials, or AI service.

## How the setup works

- `code-analyzer.yml` registers the custom PMD ruleset in `config/pmd/apex-method-length.xml`.
- The workflow at `.github/workflows/apex-analysis.yml` runs the built-in `AvoidDebugStatements` rule and the custom `ApexMethodMax25Lines` rule. The demo threshold is 5, so a finding from either selected rule fails the check.
- `scripts/summarize-analysis.mjs` turns the Salesforce Code Analyzer JSON into a Markdown summary and the styled `pr-quality-report.html` dashboard. The workflow updates one comment on same-repository PRs. Fork PRs can read the Actions summary. The dashboard and native HTML and JSON reports are available in the workflow artifact.

The custom rule counts physical lines from a method declaration through its closing brace, including comments and blank lines within that span. Constructors are excluded.

## Examples

The clean Apex on `main` should pass. The [debug statement PR](https://github.com/pua-jeanne/salesforce-static-analysis-demo/pull/1) and [25-line boundary PR](https://github.com/pua-jeanne/salesforce-static-analysis-demo/pull/7) contain intentional violations. The separate [severity demo branch](https://github.com/pua-jeanne/salesforce-static-analysis-demo/tree/demo/severity-gate) uses a High threshold and five custom marker rules to show blocking and advisory findings.

To enforce the gate at merge time, configure a branch ruleset that requires **Apex static analysis** and the desired approvals. Apex tests and deployment validation are outside this demo.

[Salesforce Code Analyzer CI/CD documentation](https://developer.salesforce.com/docs/platform/salesforce-code-analyzer/guide/ci-cd)
