

## Plan: Remove Risk Tolerance from Derived Settings

**Single change** in `src/components/OutputArea.tsx`:

Remove line 306 (`<StatRow label="Risk tolerance" value={o.risk} />`) from the Derived Settings card.

Everything else (scenario selector in the output area, all other derived settings) stays as-is.

