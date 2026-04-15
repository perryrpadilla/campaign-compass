import { useMemo, useState } from "react";
import type { Inputs, Outputs } from "@/lib/types";
import { calculate, scenarioMeetings } from "@/lib/calculations";
import { formatNumber, formatCurrency, formatPercent } from "@/lib/formatters";
import { CalendarDays, Mail, Users, TrendingUp, AlertTriangle, Server, DollarSign, Globe, Clock, ChevronDown, ChevronRight, RotateCcw } from "lucide-react";

interface Props {
  inputs: Inputs;
  onUpdateCosts: (key: "enrichmentCost" | "dialerCost", value: number) => void;
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`metric-card ${className}`}>{children}</div>;
}

function StatRow({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="flex justify-between items-baseline py-1.5 border-b border-border/50 last:border-0">
      <span className="text-sm text-muted-foreground">{label}</span>
      <div className="text-right">
        <span className="text-sm font-semibold text-foreground">{value}</span>
        {sub && <span className="text-xs text-muted-foreground block">{sub}</span>}
      </div>
    </div>
  );
}

function RateRow({ label, adjusted, base }: { label: string; adjusted: number; base: number }) {
  const isLower = adjusted < base;
  return (
    <div className="flex justify-between items-center py-2 border-b border-border/50 last:border-0">
      <span className="text-sm text-muted-foreground">{label}</span>
      <div className="flex items-center gap-2">
        <span className="text-xs text-muted-foreground line-through">{formatPercent(base)}</span>
        <span className={`text-sm font-semibold ${isLower ? "text-warning" : "text-success"}`}>{formatPercent(adjusted)}</span>
      </div>
    </div>
  );
}

function HeroMetric({ inputs, o, meetings, meetingsPerWeek }: { inputs: Inputs; o: Outputs; meetings: number; meetingsPerWeek: number }) {
  if (inputs.mode === "budget") {
    return (
      <div className="metric-card-hero text-center animate-pulse-glow">
        <p className="text-sm uppercase tracking-wider opacity-80 mb-1">Expected Meetings Per Month</p>
        <p className="text-6xl font-extrabold">{meetings}</p>
        <p className="text-lg opacity-80 mt-1">{meetingsPerWeek.toFixed(1)} per week</p>
      </div>
    );
  }

  if (inputs.mode === "meetings") {
    return (
      <div className="metric-card-hero text-center animate-pulse-glow">
        <p className="text-sm uppercase tracking-wider opacity-80 mb-1">Estimated Monthly Cost</p>
        <p className="text-6xl font-extrabold">{formatCurrency(o.infrastructureCost)}</p>
        <p className="text-lg opacity-80 mt-1">to book {inputs.meetingGoal} meetings/month</p>
      </div>
    );
  }

  if (inputs.mode === "revenue") {
    return (
      <div className="metric-card-hero text-center animate-pulse-glow">
        <p className="text-sm uppercase tracking-wider opacity-80 mb-1">Meetings Needed Per Month</p>
        <p className="text-6xl font-extrabold">{o.meetingsPerMonthNeeded ?? 0}</p>
        <div className="flex items-center justify-center gap-4 mt-2 text-lg opacity-80">
          <span>Cost: {formatCurrency(o.infrastructureCost)}/mo</span>
        </div>
      </div>
    );
  }

  // List mode
  return (
    <div className="metric-card-hero text-center animate-pulse-glow">
      <p className="text-sm uppercase tracking-wider opacity-80 mb-1">Expected Meetings Over Campaign</p>
      <p className="text-6xl font-extrabold">{o.totalMeetingsOverCampaign ?? 0}</p>
      <p className="text-lg opacity-80 mt-1">{o.expectedMeetingsPerMonth} meetings/month × {inputs.campaignDuration} months</p>
    </div>
  );
}

interface BudgetLineItem {
  label: string;
  defaultUnit: number;
  defaultQty: number;
}

function BudgetBreakdown({ inputs, o, onUpdateCosts }: { inputs: Inputs; o: Outputs; onUpdateCosts: Props["onUpdateCosts"] }) {
  const rows: BudgetLineItem[] = [
    { label: "Mailforge domains", defaultUnit: 1.17, defaultQty: o.domains },
    { label: "Mailforge mailboxes", defaultUnit: 3.00, defaultQty: o.mailboxes },
    { label: "Warmforge warmup", defaultUnit: 3.00, defaultQty: o.mailboxes },
    { label: `Salesforge (${o.salesforgePlan})`, defaultUnit: o.salesforgeCost, defaultQty: 1 },
    { label: "Enrichment/list building", defaultUnit: 0, defaultQty: 1 },
    { label: "Dialer (multichannel)", defaultUnit: 0, defaultQty: 1 },
  ];

  const [overrides, setOverrides] = useState<Record<number, { unit?: number; qty?: number }>>({});
  const hasOverrides = Object.keys(overrides).length > 0;

  const getUnit = (i: number) => overrides[i]?.unit ?? rows[i].defaultUnit;
  const getQty = (i: number) => overrides[i]?.qty ?? rows[i].defaultQty;
  const getTotal = (i: number) => getUnit(i) * getQty(i);

  const setOverride = (i: number, field: "unit" | "qty", value: number) => {
    setOverrides(prev => ({ ...prev, [i]: { ...prev[i], [field]: value } }));
  };

  const resetOverrides = () => setOverrides({});

  const grandTotal = rows.reduce((sum, _, i) => sum + getTotal(i), 0);

  return (
    <Card>
      <div className="flex items-center justify-between mb-1">
        <h3 className="section-title flex items-center gap-2 mb-0"><DollarSign className="w-5 h-5 text-primary" /> Budget Breakdown</h3>
        {hasOverrides && (
          <button onClick={resetOverrides} className="flex items-center gap-1 text-xs text-primary hover:underline">
            <RotateCcw className="w-3 h-3" /> Reset to defaults
          </button>
        )}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border">
              <th className="text-left py-2 text-muted-foreground font-medium">Line Item</th>
              <th className="text-right py-2 text-muted-foreground font-medium">Unit/Mo</th>
              <th className="text-right py-2 text-muted-foreground font-medium">Qty</th>
              <th className="text-right py-2 text-muted-foreground font-medium">Total</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i} className="border-b border-border/50">
                <td className="py-1.5 text-muted-foreground">{row.label}</td>
                <td className="py-1.5 text-right">
                  <div className="inline-flex items-center">
                    <span className="text-xs text-muted-foreground mr-1">$</span>
                    <input
                      type="number"
                      min={0}
                      step={0.01}
                      value={getUnit(i)}
                      onChange={e => setOverride(i, "unit", Number(e.target.value))}
                      className="w-20 text-right text-sm bg-secondary rounded px-2 py-0.5 border border-border"
                    />
                  </div>
                </td>
                <td className="py-1.5 text-right">
                  <input
                    type="number"
                    min={0}
                    value={getQty(i)}
                    onChange={e => setOverride(i, "qty", Number(e.target.value))}
                    className="w-16 text-right text-sm bg-secondary rounded px-2 py-0.5 border border-border"
                  />
                </td>
                <td className="py-1.5 text-right font-medium">{formatCurrency(getTotal(i))}</td>
              </tr>
            ))}
            {o.salesforgePlan === "Growth+" && (
              <tr>
                <td colSpan={4} className="py-1 text-xs text-warning">⚠️ Volume exceeds Growth plan limits. Contact Salesforge for custom pricing.</td>
              </tr>
            )}
            <tr className="font-semibold border-t-2 border-border">
              <td className="py-2" colSpan={3}>Total</td>
              <td className="py-2 text-right">{formatCurrency(grandTotal)}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div className="mt-3 flex gap-6 text-sm">
        {inputs.mode === "budget" && (
          <div><span className="text-muted-foreground">Remaining budget:</span> <span className={`font-semibold ${(inputs.budget - grandTotal) < 0 ? "text-destructive" : "text-success"}`}>{formatCurrency(inputs.budget - grandTotal)}</span></div>
        )}
        <div><span className="text-muted-foreground">Cost/meeting:</span> <span className="font-semibold">{o.expectedMeetingsPerMonth > 0 ? formatCurrency(grandTotal / o.expectedMeetingsPerMonth) : "N/A"}</span></div>
      </div>
    </Card>
  );
}

export default function OutputArea({ inputs, onUpdateCosts }: Props) {
  const o = useMemo(() => calculate(inputs), [inputs]);
  const adjustedRates = useMemo(() => ({
    openRate: o.openRate,
    replyRate: o.replyRate,
    positiveReplyRate: o.positiveReplyRate,
    meetingBookedRate: o.meetingBookedRate,
  }), [o.openRate, o.replyRate, o.positiveReplyRate, o.meetingBookedRate]);
  const scenarios = useMemo(() => ({
    conservative: scenarioMeetings(o.monthlyEmailVolume, "conservative", adjustedRates),
    moderate: scenarioMeetings(o.monthlyEmailVolume, "moderate", adjustedRates),
    optimistic: scenarioMeetings(o.monthlyEmailVolume, "optimistic", adjustedRates),
  }), [o.monthlyEmailVolume, adjustedRates]);

  const showWarning = o.sustainabilityAssessment.startsWith("Unsustainable") || o.sustainabilityAssessment.startsWith("Caution");
  const isDanger = o.sustainabilityAssessment.startsWith("Unsustainable");

  const [selectedScenario, setSelectedScenario] = useState<"conservative" | "moderate" | "optimistic">("moderate");
  const activeScenario = scenarios[selectedScenario];
  const [refOpen, setRefOpen] = useState(false);

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      {/* Sustainability Warning */}
      {showWarning && inputs.mode !== "list" && (
        <div className={isDanger ? "danger-banner" : "warning-banner"}>
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 flex-shrink-0" />
            <div>
              <p className="font-semibold">{o.sustainabilityAssessment}</p>
              <p className="text-xs mt-0.5 font-normal opacity-80">{o.volumeAlignment}</p>
            </div>
          </div>
        </div>
      )}

      {/* Hero Metric */}
      <HeroMetric inputs={inputs} o={o} meetings={activeScenario.meetings} meetingsPerWeek={activeScenario.meetings / 4.33} />

      {/* Revenue Mode: Chain Summary */}
      {inputs.mode === "revenue" && o.dealsNeeded != null && (
        <Card>
          <h3 className="section-title flex items-center gap-2"><TrendingUp className="w-5 h-5 text-primary" /> Revenue → Meetings Chain</h3>
          <StatRow label="Annual revenue target" value={formatCurrency(inputs.revenueTarget)} />
          <StatRow label="Average deal size" value={formatCurrency(inputs.averageDealSize)} />
          <StatRow label="Close rate" value={formatPercent(inputs.closeRate / 100)} />
          <StatRow label="Deals needed this year" value={String(o.dealsNeeded)} />
          <StatRow label="Meetings needed this year" value={String(o.meetingsNeededYear)} />
          <StatRow label="Meetings needed per month" value={String(o.meetingsPerMonthNeeded)} />
          <StatRow label="Revenue per meeting" value={formatCurrency(o.revenuePerMeeting ?? 0)} />
          <StatRow label="Pipeline value needed" value={formatCurrency(o.pipelineValueNeeded ?? 0)} />
        </Card>
      )}

      {/* List Mode: Campaign Timeline */}
      {inputs.mode === "list" && o.contactsPerMonth != null && (
        <Card>
          <h3 className="section-title flex items-center gap-2"><CalendarDays className="w-5 h-5 text-primary" /> Campaign Timeline</h3>
          <StatRow label="Total contacts" value={formatNumber(inputs.totalContacts)} />
          <StatRow label="Campaign duration" value={`${inputs.campaignDuration} months`} />
          <StatRow label="Contacts per month" value={formatNumber(o.contactsPerMonth)} sub="sustainable pacing" />
          <StatRow label="Contacts per week" value={formatNumber(o.contactsPerWeek ?? 0)} sub="weekly batch size" />
          <StatRow label="Expected meetings/month" value={String(o.expectedMeetingsPerMonth)} />
          <StatRow label="Total meetings over campaign" value={String(o.totalMeetingsOverCampaign)} />
          <div className="mt-3 rounded-lg p-3 text-sm font-medium bg-primary/10 text-primary">
            Your list of {formatNumber(inputs.totalContacts)} contacts at this pace will last {inputs.campaignDuration} months and produce approximately {o.totalMeetingsOverCampaign} meetings.
          </div>
        </Card>
      )}

      {/* Funnel */}
      <Card>
        <h3 className="section-title flex items-center gap-2"><TrendingUp className="w-5 h-5 text-primary" /> Projected Monthly Funnel</h3>
        <div className="space-y-1">
          {[
            { label: "Emails sent", value: formatNumber(o.monthlyEmailVolume), w: "100%" },
            { label: "Opens", value: formatNumber(o.opens), w: `${Math.min(100, o.openRate * 100)}%` },
            { label: "Replies", value: formatNumber(o.totalReplies), w: `${Math.max(5, o.replyRate * 100 * 3)}%` },
            { label: "Positive replies", value: (o.positiveReplies).toFixed(1), w: `${Math.max(3, o.positiveReplyRate * 100)}%` },
            { label: "Meetings booked", value: String(o.expectedMeetingsPerMonth), w: `${Math.max(2, o.meetingBookedRate * 10)}%` },
          ].map((step, i) => (
            <div key={i} className="funnel-step bg-primary/5" style={{ width: step.w, minWidth: "200px" }}>
              <span className="text-sm text-foreground">{step.label}</span>
              <span className="text-sm font-bold text-primary">{step.value}</span>
            </div>
          ))}
        </div>
      </Card>

      {/* Scenario Comparison */}
      <Card>
        <div className="flex items-center justify-between mb-3">
          <h3 className="section-title mb-0">Scenario Comparison</h3>
          <div className="flex rounded-lg border border-border overflow-hidden text-xs">
            {(["conservative", "moderate", "optimistic"] as const).map(s => (
              <button
                key={s}
                onClick={() => setSelectedScenario(s)}
                className={`px-3 py-1.5 capitalize transition-colors ${selectedScenario === s ? "bg-primary text-primary-foreground font-semibold" : "bg-secondary text-muted-foreground hover:bg-accent"}`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-2 text-muted-foreground font-medium">Metric</th>
                <th className="text-center py-2 text-muted-foreground font-medium">Conservative</th>
                <th className="text-center py-2 text-muted-foreground font-medium">Moderate</th>
                <th className="text-center py-2 text-muted-foreground font-medium">Optimistic</th>
              </tr>
            </thead>
            <tbody>
              {[
                { label: "Open rate", key: "openRate" as const },
                { label: "Reply rate", key: "replyRate" as const },
                { label: "Positive reply %", key: "positiveRate" as const },
                { label: "Meeting booked %", key: "meetingRate" as const },
              ].map(row => (
                <tr key={row.key} className="border-b border-border/50">
                  <td className="py-1.5 text-muted-foreground">{row.label}</td>
                  {(["conservative", "moderate", "optimistic"] as const).map(s => (
                    <td key={s} className={`py-1.5 text-center ${selectedScenario === s ? "font-semibold text-primary" : ""}`}>
                      {formatPercent(scenarios[s][row.key])}
                    </td>
                  ))}
                </tr>
              ))}
              <tr className="border-b border-border/50">
                <td className="py-1.5 text-muted-foreground">Monthly emails</td>
                <td className="py-1.5 text-center" colSpan={3}>{formatNumber(o.monthlyEmailVolume)}</td>
              </tr>
              <tr className="font-semibold">
                <td className="py-2">Meetings/month</td>
                {(["conservative", "moderate", "optimistic"] as const).map(s => (
                  <td key={s} className={`py-2 text-center ${selectedScenario === s ? "text-primary" : ""}`}>
                    {scenarios[s].meetings}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Derived Settings */}
        <Card>
          <h3 className="section-title flex items-center gap-2"><Server className="w-5 h-5 text-primary" /> Derived Settings</h3>
          <StatRow label="Risk tolerance" value={o.risk} />
          <StatRow label="Emails/mailbox/day" value={String(o.emailsPerMailboxPerDay)} />
          <StatRow label="Mailboxes/domain" value="3" />
          <StatRow label="Send days/week" value="5" />
          <StatRow label="Weeks/month" value="4.33" />
        </Card>

        {/* Conversion Rates */}
        <Card>
          <h3 className="section-title flex items-center gap-2"><TrendingUp className="w-5 h-5 text-primary" /> Adjusted Conversion Rates</h3>
          <RateRow label="Open rate" adjusted={o.openRate} base={0.35} />
          <RateRow label="Reply rate" adjusted={o.replyRate} base={0.05} />
          <RateRow label="Positive reply %" adjusted={o.positiveReplyRate} base={0.20} />
          <RateRow label="Meeting booked %" adjusted={o.meetingBookedRate} base={0.75} />
        </Card>

        {/* Infrastructure */}
        <Card>
          <h3 className="section-title flex items-center gap-2"><Mail className="w-5 h-5 text-primary" /> Infrastructure</h3>
          <StatRow label="Domains" value={String(o.domains)} />
          <StatRow label="Mailboxes" value={String(o.mailboxes)} />
          <StatRow label="Daily send capacity" value={formatNumber(o.dailySendCapacity)} />
          <StatRow label="Monthly email volume" value={formatNumber(o.monthlyEmailVolume)} />
          <StatRow label="New contacts/month" value={formatNumber(o.newContactsPerMonth)} />
          <StatRow label="New contacts/week" value={formatNumber(o.newContactsPerWeek)} />
          <p className="text-xs text-muted-foreground mt-3 bg-secondary/50 rounded-lg p-2">💡 Powered by the <span className="font-semibold text-foreground">Salesforge</span> ecosystem — <span className="font-semibold text-foreground">Mailforge</span> for domains &amp; mailboxes, <span className="font-semibold text-foreground">Warmforge</span> for warmup.</p>
        </Card>

        {/* Budget Breakdown */}
        <BudgetBreakdown inputs={inputs} o={o} onUpdateCosts={onUpdateCosts} />

      </div>

      {/* Market Size - hide in list mode */}
      {inputs.mode !== "list" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <h3 className="section-title flex items-center gap-2"><Globe className="w-5 h-5 text-primary" /> Market Size (TAM/SAM)</h3>
            {o.activeSegment && (
              <div className="mb-3 rounded-lg p-2 bg-primary/5 border border-primary/10">
                <div className="flex items-center gap-1.5 mb-1">
                  <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${
                    o.activeSegment.type === "B2B" ? "bg-primary/20 text-primary" : "bg-accent text-accent-foreground"
                  }`}>{o.activeSegment.type}</span>
                  <span className="text-xs font-semibold text-foreground">{o.activeSegment.name}</span>
                </div>
                {o.activeSegment.titleKeywords.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-1">
                    {o.activeSegment.titleKeywords.map((kw, i) => (
                      <span key={i} className="text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded-full">{kw}</span>
                    ))}
                  </div>
                )}
                <p className="text-[10px] text-muted-foreground mt-1">{o.activeSegment.industry} · {o.activeSegment.companySize} employees · {o.activeSegment.geography}</p>
              </div>
            )}
            <StatRow label="Companies in market (TAM)" value={formatNumber(o.companiesInMarket)} />
            <StatRow label="Contacts/company" value={String(o.targetContactsPerCompany)} />
            <StatRow label="Total addressable contacts" value={formatNumber(o.totalAddressableContacts)} />
            <StatRow label="Findable emails (SAM)" value={formatNumber(o.findableEmails)} sub="~45% with verified emails" />
          </Card>

          <Card>
            <h3 className="section-title flex items-center gap-2"><Clock className="w-5 h-5 text-primary" /> List Sustainability</h3>
            <StatRow label="Monthly burn rate" value={formatNumber(o.newContactsPerMonth)} sub="contacts/month" />
            <StatRow label="Months of runway" value={o.monthsOfRunway === Infinity ? "∞" : o.monthsOfRunway.toFixed(1)} />
            <StatRow label="Recommended max/month" value={formatNumber(o.recommendedMaxPerMonth)} sub="for 12-month runway" />
            <div className={`mt-3 rounded-lg p-3 text-sm font-medium ${isDanger ? "bg-destructive/10 text-destructive" : showWarning ? "bg-warning/10 text-warning" : "bg-success/10 text-success"}`}>
              {o.sustainabilityAssessment}
            </div>
            {!showWarning && o.volumeAlignment && (
              <p className="text-xs text-success mt-2">{o.volumeAlignment}</p>
            )}
          </Card>
        </div>
      )}

      {/* Reference Content */}
      <Card>
        <button
          onClick={() => setRefOpen(!refOpen)}
          className="flex items-center gap-2 w-full section-title mb-0"
        >
          {refOpen ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
          Reference: Warmup Checklist & Benchmarks
        </button>
        {refOpen && <ReferenceContent />}
      </Card>
    </div>
  );
}

function ReferenceContent() {
  return (
    <div className="mt-4 space-y-6 text-sm">
      {/* Recommended Tech Stack */}
      <div>
        <h4 className="font-semibold text-foreground mb-2">🛠 Recommended Tech Stack (Salesforge Ecosystem)</h4>
        <div className="bg-secondary/50 rounded-lg p-3 space-y-3">
          <div>
            <p className="font-medium text-foreground">Mailforge — Email Infrastructure</p>
            <p className="text-xs text-muted-foreground mt-0.5">Domains ($14/yr each) + mailboxes ($3/mo each). Includes automated DNS setup (SPF, DKIM, DMARC), inbox hosting, and maintenance. Purchase lookalike domains and create mailboxes all in one place.</p>
            <a href="https://www.mailforge.ai" target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline">mailforge.ai →</a>
          </div>
          <div>
            <p className="font-medium text-foreground">Warmforge — Email Warmup</p>
            <p className="text-xs text-muted-foreground mt-0.5">Automated warmup for all mailboxes (~$3/mo each). Gradually ramps sending volume, monitors deliverability, and maintains inbox reputation alongside cold sends. Keep running permanently.</p>
            <a href="https://www.warmforge.ai" target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline">warmforge.ai →</a>
          </div>
          <div>
            <p className="font-medium text-foreground">Salesforge — Sending Platform</p>
            <p className="text-xs text-muted-foreground mt-0.5">Multi-channel sequence execution (email + LinkedIn). Connect your Mailforge mailboxes, build sequences, manage replies, and run campaigns. AI-powered personalization with Agent Frank.</p>
            <a href="https://www.salesforge.ai" target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline">salesforge.ai →</a>
          </div>
        </div>
      </div>

      <div>
        <h4 className="font-semibold text-foreground mb-2">Phase 1: Domain & Mailbox Setup via Mailforge (Day 0)</h4>
        <ul className="space-y-1.5">
          {[
            "Sign up for Mailforge and purchase lookalike domains (companyname.co, company-name.com, etc.)",
            "Mailforge auto-configures SPF, DKIM, and DMARC records — verify they're active",
            "Create mailboxes on each domain using real-sounding names (firstname@, first.last@)",
            "Point domains to your website or a landing page for legitimacy",
            "Add a professional email signature to each mailbox (name, title, company, phone)",
            "Send 5-10 manual test emails from each mailbox and reply to them to build history",
          ].map((item, i) => (
            <li key={i} className="flex items-start gap-2 text-muted-foreground">
              <input type="checkbox" className="mt-0.5 rounded" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h4 className="font-semibold text-foreground mb-2">Phase 2: Warmup via Warmforge (Weeks 1-3)</h4>
        <ul className="space-y-1.5">
          {[
            "Connect all Mailforge mailboxes to Warmforge",
            "Set warmup to ramp gradually: start 5-10/day, increase by 5-10 every few days",
            "Monitor deliverability score daily — target 90%+ inbox placement before sending",
            "Do NOT send any cold emails during the warmup period (minimum 2-3 weeks)",
            "Keep Warmforge running permanently — never turn off warmup alongside cold sends",
          ].map((item, i) => (
            <li key={i} className="flex items-start gap-2 text-muted-foreground">
              <input type="checkbox" className="mt-0.5 rounded" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h4 className="font-semibold text-foreground mb-2">Phase 3: Launch Sequences in Salesforge (Weeks 3-5)</h4>
        <ul className="space-y-1.5">
          {[
            "Connect Mailforge mailboxes to Salesforge as sending accounts",
            "Build your first sequence (see template below) — start at 25-50% of target volume",
            "Monitor bounce rate after first 100 sends (keep below 5%)",
            "Monitor spam complaint rate (keep below 0.3%)",
            "Increase volume by 25% every 3-5 days until at full capacity",
            "Set up reply monitoring in Salesforge — respond within 4-6 hours for best conversion",
          ].map((item, i) => (
            <li key={i} className="flex items-start gap-2 text-muted-foreground">
              <input type="checkbox" className="mt-0.5 rounded" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h4 className="font-semibold text-foreground mb-2">Recommended 5-Email Sequence</h4>
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-border">
              <th className="text-left py-1.5 text-muted-foreground">Step</th>
              <th className="text-left py-1.5 text-muted-foreground">Day</th>
              <th className="text-left py-1.5 text-muted-foreground">Thread</th>
              <th className="text-left py-1.5 text-muted-foreground">Notes</th>
            </tr>
          </thead>
          <tbody className="text-muted-foreground">
            <tr className="border-b border-border/50"><td className="py-1">Email 1</td><td>1</td><td>Thread 1</td><td>Personalized initial outreach</td></tr>
            <tr className="border-b border-border/50"><td className="py-1">Email 2</td><td>3</td><td>Thread 1</td><td>Follow-up, new angle</td></tr>
            <tr className="border-b border-border/50"><td className="py-1">Email 3</td><td>7</td><td>Thread 2</td><td>New thread, different angle</td></tr>
            <tr className="border-b border-border/50"><td className="py-1">Email 4</td><td>14</td><td>Thread 2</td><td>Case study or result</td></tr>
            <tr><td className="py-1">Email 5</td><td>21</td><td>Thread 3</td><td>Breakup email</td></tr>
          </tbody>
        </table>
      </div>
      <div>
        <h4 className="font-semibold text-foreground mb-2">Key Benchmarks</h4>
        <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-xs text-muted-foreground">
          <div>Max emails/mailbox/day: 30-50</div>
          <div>Max mailboxes/domain: 3-5</div>
          <div>Min warmup period: 2-3 weeks</div>
          <div>Max bounce rate: &lt;5%</div>
          <div>Max spam complaint rate: &lt;0.3%</div>
          <div>Cold email open rate: 20-45%</div>
          <div>Cold email reply rate: 1-10%</div>
          <div>Reply → meeting: 60-85%</div>
        </div>
      </div>
    </div>
  );
}
