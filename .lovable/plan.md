

## Plan: Fix number inputs allowing empty/clear

### Root cause
`InputSidebar.tsx` `NumberField` (line 50) stores values as `number` and converts via `Number(e.target.value)`. Empty string becomes `0`, so:
- Backspacing the last digit shows `0` (can't be deleted further)
- Typing `9` after the stuck `0` produces `09`

The Home page `NumberField` already handles this correctly using string state — we need the same approach in the sidebar.

### Fix

**`src/components/InputSidebar.tsx`** — update `NumberField` to allow an empty intermediate state:
- Keep the prop as `value: number` / `onChange: (v: number) => void` (no parent refactor needed).
- Add local string state seeded from `value`, kept in sync when `value` changes externally.
- On change: allow `""` locally; only call `onChange(Number(raw))` when `raw` is a valid number. If empty, call `onChange(min ?? 0)` so calculations stay valid, but display empty.
- On blur: if empty, snap to `min ?? 0` for display.
- Strip leading zeros on valid numeric input (so typing `9` after empty doesn't reintroduce `09`).

This lets the user fully clear the field, type a fresh number, and never see a stuck leading `0`.

### Files changed
- `src/components/InputSidebar.tsx` (only the `NumberField` component, ~15 lines)

