

## Plan: Cap Total Cost to Budget in Budget Mode

**Problem**: In budget mode, the domain count is derived by dividing the budget by the per-domain infrastructure cost only (~$19.17/domain). It doesn't account for the fixed costs (Salesforge plan $40-$80, enrichment, dialer), so the final total can exceed the user's budget.

**Fix** in `src/lib/calculations.ts`, budget mode section (lines 170-186):

1. Subtract fixed costs (Salesforge base cost + enrichment + dialer) from the budget before calculating `maxDomains`
2. Since the Salesforge plan depends on volume (which depends on domains), use an iterative approach:
   - Start with the available budget after subtracting enrichment and dialer costs
   - Calculate max domains from remaining budget minus the minimum Salesforge cost ($40)
   - Compute the resulting volume, determine the actual Salesforge plan cost
   - If total exceeds budget, reduce domains by 1 and recalculate
   - This ensures `totalCost <= budget` always holds

**Technical detail**: The key change is replacing the simple `Math.floor(i.budget / COST_PER_DOMAIN_UNIT)` with a loop that accounts for all cost components, ensuring the final total never exceeds the stated budget ceiling.

