

## Problem

The "Expected Meetings Per Month" hero metric (13) and the Scenario Comparison table's conservative meetings (91) are wildly inconsistent because they use **different formulas**.

**Hero metric** (`calculate()`) applies the user's adjusted conversion rates — which are lowered by experience, PMF, messaging, and client-count multipliers. The chain is:
`monthlyEmails × adjustedReplyRate × adjustedPositiveReplyRate × adjustedMeetingBookedRate`

**Scenario table** (`scenarioMeetings()`) uses **flat, hardcoded rates** that ignore all user-specific multipliers:
- Conservative: 3% reply × 15% positive × 60% meeting = 0.27% of emails → meetings
- Moderate: 5% × 20% × 75% = 0.75%

So with 33,774 emails/month, the scenario function gives `33774 × 0.03 × 0.15 × 0.60 = 91` for conservative — far higher than the hero's 13 because the hero's adjusted rates are much lower.

## Fix

The scenario comparison should use the **user's adjusted rates as the moderate baseline**, then scale conservative down and optimistic up proportionally — so the three scenarios bracket the hero number rather than contradicting it.

### Changes to `src/lib/calculations.ts`
- Update `scenarioMeetings` to accept the user's adjusted rates as a parameter
- Conservative = adjusted rates × 0.7, Optimistic = adjusted rates × 1.3 (capped at realistic ceilings)
- This ensures moderate scenario meetings ≈ hero metric meetings

### Changes to `src/components/OutputArea.tsx`
- Pass the calculated output's rates (`o.openRate`, `o.replyRate`, `o.positiveReplyRate`, `o.meetingBookedRate`) to the updated `scenarioMeetings` function

