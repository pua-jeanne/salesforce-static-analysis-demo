# Salesforce static analysis demo

GitHub Actions runs Salesforce Code Analyzer v5 against sample Apex. This demo selects one PMD rule, `AvoidDebugStatements`, so its behavior is easy to verify. It requires no Salesforce org, credentials, or AI service.

The workflow posts one updated report directly in the conversation for pull requests from branches in this repository. Fork PRs can read the Actions summary. The downloadable dashboard remains available for both.

## Verify the gate

1. Check that **Apex static analysis** passes on the clean sample.
2. Open a demo pull request that adds `System.debug('demo');` before the return in `Greeting.hello()`. Expect the check to fail with the PMD finding.
3. Open the workflow run to read the scan summary, including severity, location, and a suggested fix. Download **salesforce-code-analyzer** and open `pr-quality-report.html` for the visual dashboard. Native HTML and JSON reports are included. Remove the debug statement and push again to verify recovery.

The scan step uses a threshold of 5 to make any finding from this single selected rule fail the demo. The upload step runs after success or failure and preserves the scan outcome. To enforce the gate, configure a main-branch ruleset that requires **Apex static analysis** and the desired reviewer approvals.

This demo scans the entire sample source directory. A production rollout should choose its own rule set, exact tool versions, severity policy, and legacy baseline. Apex tests and deployment validation are outside this static-analysis demo.

[Salesforce Code Analyzer CI/CD documentation](https://developer.salesforce.com/docs/platform/salesforce-code-analyzer/guide/ci-cd)
