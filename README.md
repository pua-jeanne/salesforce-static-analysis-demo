# Salesforce severity gate demo

Salesforce Code Analyzer v5 scans sample Apex using five custom Regex rules in `code-analyzer.yml`. Each draft PR adds one harmless marker. The High threshold fails the scan for Critical and High findings. Moderate, Low, and Info findings appear in the report while the scan passes.

Review the bot comment directly on each PR. The linked workflow run includes the native reports and styled dashboard. This demo illustrates CI outcomes. A repository ruleset is needed to require the check for merging.
