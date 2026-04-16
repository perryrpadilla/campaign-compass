

## Plan: Fix All Screenshot Issues

### Issues to fix

1. **Hero shows 0 in List mode** — `o.totalMeetingsOverCampaign` uses `Math.floor`, dropping 0.52 to 0. Apply `formatMeetings()` helper instead.

2. **List mode hero label/subtitle math inconsistency** — Subtitle says "1 meetings/month × 1 months" (rounded integers) while funnel shows 0.52. Use `formatMeetings()` for the subtitle values too, and apply scenario-adjusted rates to List mode's campaign meetings calculation.

3. **Leading zeros in number inputs** — `NumberField` passes raw `value={value}` (a number) to `<Input type="number">`. The issue is likely in Home.tsx where form state stores strings. Normalize by parsing on change and ensuring numeric state, not string concatenation.

4. **Funnel rounding inconsistency** — Top of funnel rounds to integers, bottom shows decimals. Change all funnel steps to show one decimal when under 10, two decimals when under 1, integers when 10+. Reuse the existing `formatMeetings()` pattern for all steps.

5. **Low-viability warning** — When inputs produce less than 1 meeting, show a warning banner explaining the list/timeline is too small, with a suggestion to increase contacts or duration.

### Files to change

**`src/components/OutputArea.tsx`**
- List mode hero (line 102): Replace `{o.totalMeetingsOverCampaign ?? 0}` with `formatMeetings(activeScenario.meetings * inputs.campaignDuration)` so it uses scenario-adjusted rates and shows decimals.
- List mode subtitle (line 103): Use `formatMeetings()` for meetings/month value.
- Campaign Timeline card (lines 288-292): Same decimal formatting for "Expected meetings/month" and "Total meetings over campaign" and the summary text.
- Funnel steps (lines 308-312): Apply a unified `formatSmart()` function to all steps — integers for values >= 10, one decimal for 1-10, two decimals for < 1.
- Add a low-viability warning below the hero when scenario meetings < 1, suggesting the user increase list size or campaign duration.

**`src/pages/Home.tsx`**
- Fix leading zeros: ensure number fields store parsed integers, not string-concatenated values. Add input normalization (e.g., `parseInt(val, 10) || 0`) on the form state setters for numeric fields.

**`src/lib/calculations.ts`**
- Change `totalMeetingsOverCampaign` from `Math.floor` to raw float so the UI can format it with decimals. Same for `expectedMeetingsPerMonth` — store as float, let the UI format.

