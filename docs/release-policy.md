# Release policy

- Production remains noncommercial. No ad scripts, tracking identifiers or ad requests may be added before explicit approval.
- config/monetization.json is a reserved configuration only; production pages do not load it yet.
- Develop changes on a separate branch and review the diff before merging.
- Record the production commit before each release; revert the release commits if regression occurs.
- Test existing calculators, invalid inputs, mobile layouts and all public URLs before merging.
- Before monetization, verify military restrictions, hosting terms, privacy requirements and ad network approval. Test ad layout with local placeholders first.
- Never send calculator input values to analytics.
