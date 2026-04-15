

## Plan: Add Salesforge Subscription to Budget Breakdown

### Problem
The budget breakdown only includes Mailforge domain/mailbox costs and Warmforge warmup costs. It does not include the Salesforge sending platform subscription, which is required to actually send emails. The "Sending platform" line item defaults to $0 and is manually editable, but it should auto-calculate based on the volume the calculator recommends.

### Salesforge Pricing (from their website)
- **Pro**: $40/mo — 5,000 emails/mo, 1,000 active contacts
- **Growth**: $80/mo — 50,000 emails/mo, 10,000 active contacts
- Volumes above Growth plan limits require purchasing additional credit packs

### Changes

**1. `src/lib/calculations.ts`**
- Add a function `getSalesforgePlanCost(monthlyEmailVolume, activeContacts)` that returns the recommended plan name and cost:
  - If volume fits Pro limits (≤5,000 emails, ≤1,000 active contacts): $40/mo
  - If volume fits Growth limits (≤50,000 emails, ≤10,000 active contacts): $80/mo
  - Above Growth: $80 base + estimated overage (additional credit packs) — show a note that custom pricing may apply
- Replace `i.sendingPlatformCost` in the `totalCost` calculation with the auto-calculated Salesforge cost
- Add `salesforgePlan` (string) and `salesforgeCost` (number) to the output
- Remove `sendingPlatformCost` from user-editable inputs (it becomes auto-calculated)

**2. `src/lib/types.ts`**
- Remove `sendingPlatformCost` from `Inputs` and `DEFAULT_INPUTS`
- Add `salesforgePlan: string` and `salesforgeCost: number` to `Outputs`

**3. `src/components/OutputArea.tsx`**
- Replace the editable "Sending platform" row with a fixed "Salesforge (Plan Name)" row showing the auto-calculated subscription cost
- Keep enrichment and dialer as editable
- If volume exceeds Growth plan limits, show a note suggesting the user contact Salesforge for custom pricing

**4. `src/components/InputSidebar.tsx`**
- Remove the `sendingPlatformCost` input field if it exists in the sidebar

**5. `src/pages/Index.tsx`**
- Remove `sendingPlatformCost` from the `handleCostUpdate` handler

