

## Plan: Remove MX Provider Split, Recommend MailForge

### Summary
Remove the Google/Microsoft/Other provider percentage inputs and the ESP Mailbox Split output card. Simplify by assuming all mailboxes use MailForge. Add a brief MailForge recommendation note in the infrastructure output.

### Changes

**1. `src/lib/types.ts`**
- Remove `googlePercent`, `microsoftPercent`, `otherPercent` from `Inputs` interface and `DEFAULT_INPUTS`
- Remove `googleMailboxes`, `microsoftMailboxes`, `otherMailboxes` from `Outputs` interface

**2. `src/lib/calculations.ts`**
- Remove the ESP split calculation block (googleMailboxes, microsoftMailboxes, otherMailboxes)
- Remove those fields from the return object

**3. `src/components/InputSidebar.tsx`**
- Remove the three provider percentage `NumberField` inputs and the validation warning about summing to 100%
- Remove the `providerSum` variable

**4. `src/components/OutputArea.tsx`**
- Remove the "Mailbox Split" card entirely
- In the Infrastructure section, add a note recommending MailForge for all mailboxes (e.g., "We recommend MailForge for domain registration, mailbox hosting, and warmup — all included.")
- Update budget table labels to reference MailForge where appropriate

