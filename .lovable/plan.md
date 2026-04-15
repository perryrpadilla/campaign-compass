

## Plan: Improve Market Sizing Accuracy

### Problem
The AI currently guesses a single `estimatedTAM` number with no methodology — it's just an LLM hallucinating a figure. Contacts per company is too aggressive (e.g., 3 contacts at a 1-50 person company), and findable emails at 65% is too high.

### TAM Calculation — Brainstorm

The core challenge: how do we get a reliable company count without access to a live database like LinkedIn Sales Navigator or ZoomInfo?

**Option A: Structured lookup tables (enhanced)**
Keep the existing `companyCountTable` but make it the primary source even when AI is involved. The AI would classify the segment into the right industry + company size + geography bucket, and the lookup table provides the number. We can refine the table values using publicly available data (US Census Bureau NAICS data, BLS establishment counts). This is deterministic and reproducible.

**Option B: AI provides a range + reasoning, we use the conservative end**
Ask the AI to return `estimatedTAM_low` and `estimatedTAM_high` with cited reasoning. Use the low end. Better than a single guess, but still an LLM estimate.

**Option C: Hybrid — AI classifies, lookup calculates**
The AI maps the business to one or more NAICS-like industry categories and a company size range. Then we use our lookup tables (sourced from real Census/BLS data) to calculate the count. The AI adds value by identifying the *right* categories and segments, but doesn't invent numbers. We can also apply a "qualification rate" (e.g., only 30-50% of companies in a vertical are actually viable prospects).

**Recommendation: Option C (Hybrid)**
The AI is good at understanding what a business does and who would buy it. It's bad at estimating market sizes. Let the AI do the classification, let the math do the counting.

### Concrete Changes

#### 1. TAM Calculation (Option C — Hybrid)
- **Edge function (`suggest-icp/index.ts`)**: Remove `estimatedTAM` from the AI's output. Instead, have the AI return a specific `industryCategory` (mapped to our lookup table keys) so the classification is explicit.
- **`src/lib/calculations.ts`**: Always use lookup tables for company counts. Remove the `if (segment.estimatedTAM > 0)` branch. The AI-provided `industry` field gets mapped via `mapIndustryToLookup()`, then geography multiplier is applied — same as the current fallback path.
- **`src/lib/lookupTables.ts`**: Keep as-is (values are reasonable US baselines). Can be refined later with Census data.

#### 2. Contacts Per Company — Conservative, Employee-Size-Based
- **`src/lib/lookupTables.ts`**: Update `contactsPerCompanyTable` values:
  - `1-50` employees: **1** contact per company (across all seniority levels)
  - `51-500`: **2** contacts
  - `501-5000`: **5** contacts  
  - `5000+`: **10** contacts
- These are flat by company size regardless of seniority, since at small companies you're realistically only reaching 1 person anyway.

#### 3. Findable Emails — 45% Flat Rate
- **`src/lib/calculations.ts`**: Change `0.65` to `0.45` in both the AI-TAM and fallback paths (though after change #1, there will only be one path).

### Files Changed
- `supabase/functions/suggest-icp/index.ts` — Remove `estimatedTAM` from tool schema, add explicit `industryCategory` enum matching lookup table keys
- `src/lib/calculations.ts` — Remove AI-TAM branch, simplify `getMarketSize` to always use lookup tables, change findable email rate to 0.45
- `src/lib/lookupTables.ts` — Update `contactsPerCompanyTable` to conservative employee-size-based values
- `src/lib/types.ts` — Make `estimatedTAM` optional or remove from `ICPSegment` type

