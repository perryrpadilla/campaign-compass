

## Plan: Budget Mode Should Optimize for Sustainability, Not Max Spend

### Problem
In budget mode, the tool calculates `domains = Math.floor(budget / COST_PER_DOMAIN_UNIT)`, which spends the entire budget on infrastructure. If the resulting send volume exceeds what the market can sustain, the user gets an "Unsustainable" warning telling them to reduce their budget — but the budget is a *ceiling*, not a target.

### Fix
After calculating the max domains the budget allows, cap the infrastructure to what the market can actually sustain (at least 12 months of runway). Pick the **smaller** of budget-max domains and market-sustainable domains.

### Changes

**`src/lib/calculations.ts` — `calculate()` budget mode (lines 170-175)**

```
if (i.mode === "budget") {
  const maxDomains = Math.max(1, Math.floor(i.budget / COST_PER_DOMAIN_UNIT));

  // Calculate market-sustainable cap: enough contacts for 12+ months
  const recommendedMaxContactsPerMonth = Math.round(market.findableEmails / 12);
  const attrition = i.attritionRate / 100;
  const sustainableEmailsPerMonth = Math.round(recommendedMaxContactsPerMonth * i.sequenceSteps / (1 - attrition));
  const sustainableEmailsPerDay = Math.ceil(sustainableEmailsPerMonth / (SEND_DAYS_PER_WEEK * WEEKS_PER_MONTH));
  const sustainableMailboxes = Math.max(1, Math.ceil(sustainableEmailsPerDay / epd));
  const sustainableDomains = Math.max(1, Math.ceil(sustainableMailboxes / MAILBOXES_PER_DOMAIN));

  // Use the lesser of budget-max and market-sustainable
  const domains = Math.min(maxDomains, sustainableDomains);
  const mailboxes = domains * MAILBOXES_PER_DOMAIN;
  const monthlyEmailVolume = Math.round(mailboxes * epd * SEND_DAYS_PER_WEEK * WEEKS_PER_MONTH);
  return buildOutputs(i, risk, epd, domains, mailboxes, monthlyEmailVolume, rates, market);
}
```

**`src/lib/calculations.ts` — `computeSustainability()` (line 100)**

Update the "over budget" message since the tool now self-corrects:
- Change `"Your budget drives more volume than your market can sustain. Reduce budget or expand ICP."` to `"Volume has been capped to fit your market. Expand ICP for higher volume."`

This way the tool recommends the right-sized system within the user's budget, and the remaining budget is shown as savings rather than a problem.

