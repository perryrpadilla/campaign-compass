

## Plan: AI-Powered ICP Builder with Multi-Segment Support

### Summary
Replace the rigid dropdown-based ICP section with an AI-first ICP builder. The user provides a website URL and/or business description, and the AI generates comprehensive, multi-segment ICP profiles (e.g., B2C + B2B), each with specific title keywords, seniority levels, industry verticals, company sizes, and estimated market sizes. The dropdown fields are removed entirely. The calculator uses the AI-generated ICP data for market sizing.

### New ICP Data Model

The AI will return an array of **buyer segments**, each containing:
- **Segment name** (e.g., "B2B — Churches & Religious Institutions", "B2C — Individual Christians")
- **Segment type**: B2B or B2C
- **Industry vertical** (free text, not a fixed dropdown)
- **Company size range** (mapped to closest bracket for calculations)
- **Geography**
- **Target titles/keywords** (array, e.g., ["Pastor", "Youth Minister", "Church Administrator"])
- **Seniority level** (mapped for calculations)
- **Estimated TAM** (companies or individuals in this segment)
- **Reasoning** for this segment

The user picks which segment to plan around, or can manually edit any field the AI generated.

### Changes

**1. `src/lib/types.ts`**
- Add `ICPSegment` interface with fields: `name`, `type` (B2B/B2C), `industry`, `companySize`, `geography`, `titleKeywords` (string[]), `seniority`, `estimatedTAM`, `reasoning`
- Replace `industry`, `companySize`, `geography`, `department`, `seniority` on `Inputs` with `icpSegments: ICPSegment[]` and `activeSegmentIndex: number`
- Update `DEFAULT_INPUTS` with an empty segments array and a fallback default segment

**2. `supabase/functions/suggest-icp/index.ts`**
- Rewrite the prompt to ask the AI to identify **all relevant buyer segments** (B2B and B2C)
- For each segment, return title keywords, seniority, industry, company size, geography, and estimated TAM
- Update the tool-calling schema to return an array of segments
- Scrape more website content (increase from 3000 to 5000 chars)

**3. `src/components/InputSidebar.tsx`**
- Remove all ICP dropdown fields (industry, companySize, geography, department, seniority)
- Keep the AI Assist section (website URL + business description + Suggest button) as the **primary** ICP input
- After AI returns segments, display them as selectable cards showing segment name, type, title keywords, and key details
- Allow the user to select which segment to use for planning
- Allow inline editing of any AI-generated field (title keywords as tag chips, other fields as editable text/dropdowns)
- Add "Regenerate" button to re-run AI analysis
- Keep a manual "Add segment" option for users who want to skip AI

**4. `src/lib/calculations.ts` + `src/lib/lookupTables.ts`**
- Update `getMarketSize()` to work with the new `ICPSegment` data
- Use `estimatedTAM` from the AI when available, fall back to lookup tables when the segment maps to known categories
- Map `titleKeywords` length and seniority to contacts-per-company estimates
- Keep existing lookup tables as fallback/validation

**5. `src/components/OutputArea.tsx`**
- Update Market Size card to show the active segment name, title keywords, and AI-estimated TAM
- Show which segment is being used for the current calculation

### Technical Details

- The edge function prompt will instruct the AI to think about the company's products/services and identify distinct buyer personas, including both B2B and B2C where applicable
- Each segment gets its own estimated addressable market, so the calculator can show realistic numbers per segment
- Title keywords replace the generic "department" dropdown, giving much more targeted outreach guidance
- The AI tool-calling schema ensures structured, parseable output

