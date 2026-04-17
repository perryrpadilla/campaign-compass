import { useMemo, useState } from "react";
import type { Inputs, ChannelType, ChannelAttribution, MultiChannelInputs, MultiChannelOutputs } from "@/lib/types";
import { CHANNEL_LABELS } from "@/lib/types";
import { calculateMultiChannel } from "@/lib/multiChannelCalculator";
import { formatNumber, formatCurrency } from "@/lib/formatters";
import {
  Mail, Inbox,
  TrendingUp, DollarSign, Target, ArrowRight, ChevronDown, ChevronRight,
} from "lucide-react";
import OutputArea from "./OutputArea";
import { EMAIL_MARKETING_DEFAULTS } from "@/lib/channelDefaults";

const CHANNEL_ICONS: Record<ChannelType, React.ElementType> = {
  cold_email: Mail,
  email_marketing: Inbox,
};

const CHANNEL_COLORS: Record<ChannelType, string> = {
  cold_email: "bg-blue-500",
  email_marketing: "bg-emerald-500",
};

const CHANNEL_TEXT_COLORS: Record<ChannelType, string> = {
  cold_email: "text-blue-600",
  email_marketing: "text-emerald-600",
};

interface Props {
  inputs: Inputs;
  enabledChannels: ChannelType[];
  channelAttribution: ChannelAttribution[];
  onUpdateCosts: (key: "enrichmentCost" | "dialerCost", value: number) => void;
}

function formatCompact(n: number): string {
  if (n >= 1000000) return `$${(n / 1000000).toFixed(1)}M`;
  if (n >= 1000) return `$${(n / 1000).toFixed(1)}K`;
  return formatCurrency(n);
}

function formatROI(roi: number): string {
  if (!isFinite(roi)) return "N/A";
  return `${(roi * 100).toFixed(0)}%`;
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

export default function MultiChannelOutputArea({ inputs, enabledChannels, channelAttribution, onUpdateCosts }: Props) {
  const [expandedChannel, setExpandedChannel] = useState<ChannelType | null>(null);
  const [showColdEmailDetail, setShowColdEmailDetail] = useState(false);

  const stage = inputs.companyStage;

  const multiChannelInputs: MultiChannelInputs = useMemo(() => ({
    revenueTarget: inputs.revenueTarget,
    averageDealSize: inputs.averageDealSize,
    closeRate: inputs.closeRate,
    companyStage: inputs.companyStage,
    industry: inputs.icpSegments[0]?.industry || "Technology/Software",
    channels: enabledChannels.map(ch => {
      if (ch === "cold_email") return { type: "cold_email" as const, config: inputs };
      return { type: "email_marketing" as const, config: EMAIL_MARKETING_DEFAULTS[stage] };
    }),
    attribution: channelAttribution,
    mode: inputs.mode,
    scenario: inputs.scenario,
  }), [inputs, enabledChannels, channelAttribution, stage]);

  const results: MultiChannelOutputs = useMemo(
    () => calculateMultiChannel(multiChannelInputs),
    [multiChannelInputs],
  );

  if (enabledChannels.length === 1 && enabledChannels[0] === "cold_email") {
    return <OutputArea inputs={inputs} onUpdateCosts={onUpdateCosts} />;
  }

  if (showColdEmailDetail && results.coldEmailDetail) {
    return (
      <div>
        <button
          onClick={() => setShowColdEmailDetail(false)}
          className="flex items-center gap-2 px-6 pt-6 text-sm text-primary hover:text-primary/80 transition-colors"
        >
          <ArrowRight className="w-4 h-4 rotate-180" />
          Back to multi-channel overview
        </button>
        <OutputArea inputs={inputs} onUpdateCosts={onUpdateCosts} />
      </div>
    );
  }

  return (
    <div className="p-6 md:p-10 space-y-6 max-w-5xl mx-auto">
      {/* Hero: Aggregate Metrics */}
      <div className="bg-gradient-to-br from-primary to-primary/80 text-primary-foreground rounded-2xl p-6 md:p-8 shadow-lg">
        <p className="text-sm uppercase tracking-wider opacity-80 mb-4 text-center">Multi-Channel Marketing Overview</p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
          <div>
            <p className="text-3xl md:text-4xl font-extrabold">
              {results.totalMeetingsPerMonth < 1
                ? results.totalMeetingsPerMonth.toFixed(1)
                : Math.round(results.totalMeetingsPerMonth)}
            </p>
            <p className="text-xs opacity-70 mt-1">Meetings / month</p>
          </div>
          <div>
            <p className="text-3xl md:text-4xl font-extrabold">{formatCompact(results.totalMonthlyCost)}</p>
            <p className="text-xs opacity-70 mt-1">Total monthly cost</p>
          </div>
          <div>
            <p className="text-3xl md:text-4xl font-extrabold">{formatCompact(results.totalExpectedMonthlyRevenue)}</p>
            <p className="text-xs opacity-70 mt-1">Expected revenue / mo</p>
          </div>
          <div>
            <p className="text-3xl md:text-4xl font-extrabold">{formatROI(results.blendedROI)}</p>
            <p className="text-xs opacity-70 mt-1">Blended ROI</p>
          </div>
        </div>

        {inputs.mode === "revenue" && (
          <div className="mt-6">
            <div className="flex items-center justify-between text-xs opacity-80 mb-1">
              <span>Revenue Attainment</span>
              <span>{Math.round(results.revenueAttainmentPercent)}% of ${formatNumber(inputs.revenueTarget)} target</span>
            </div>
            <div className="w-full bg-white/20 rounded-full h-3">
              <div
                className="bg-white rounded-full h-3 transition-all"
                style={{ width: `${Math.min(100, results.revenueAttainmentPercent)}%` }}
              />
            </div>
            {results.revenueGap > 0 && (
              <p className="text-xs opacity-70 mt-2 text-center">
                Gap of {formatCompact(results.revenueGap)} — consider increasing channel budgets or adding channels
              </p>
            )}
          </div>
        )}
      </div>

      {/* Pipeline Attribution Visualization */}
      <div className="bg-card rounded-2xl border shadow-sm p-6">
        <h3 className="text-base font-semibold text-foreground mb-4">Pipeline Attribution</h3>
        <div className="flex rounded-full overflow-hidden h-6 mb-4">
          {results.channels.map(ch => (
            <div
              key={ch.channelType}
              className={`${CHANNEL_COLORS[ch.channelType]} transition-all`}
              style={{ width: `${ch.pipelinePercent}%` }}
              title={`${CHANNEL_LABELS[ch.channelType]}: ${ch.pipelinePercent}%`}
            />
          ))}
        </div>
        <div className="flex flex-wrap gap-3">
          {results.channels.map(ch => {
            const Icon = CHANNEL_ICONS[ch.channelType];
            return (
              <div key={ch.channelType} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <div className={`w-2.5 h-2.5 rounded-full ${CHANNEL_COLORS[ch.channelType]}`} />
                <Icon className="w-3 h-3" />
                <span>{ch.channelLabel} ({ch.pipelinePercent}%)</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Channel Cards */}
      <div className="space-y-3">
        <h3 className="text-base font-semibold text-foreground">Channel Performance</h3>
        {results.channels.map(ch => {
          const Icon = CHANNEL_ICONS[ch.channelType];
          const expanded = expandedChannel === ch.channelType;
          return (
            <div key={ch.channelType} className="bg-card rounded-xl border shadow-sm overflow-hidden">
              <button
                onClick={() => setExpandedChannel(expanded ? null : ch.channelType)}
                className="flex items-center justify-between w-full p-4 text-left hover:bg-muted/30 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${CHANNEL_COLORS[ch.channelType]}/10`}>
                    <Icon className={`w-4 h-4 ${CHANNEL_TEXT_COLORS[ch.channelType]}`} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{ch.channelLabel}</p>
                    <p className="text-xs text-muted-foreground">{ch.pipelinePercent}% of pipeline</p>
                  </div>
                </div>
                <div className="flex items-center gap-6">
                  <div className="text-right hidden md:block">
                    <p className="text-sm font-semibold text-foreground">
                      {ch.meetingsPerMonth < 1 ? ch.meetingsPerMonth.toFixed(1) : Math.round(ch.meetingsPerMonth)} meetings/mo
                    </p>
                    <p className="text-xs text-muted-foreground">{formatCurrency(ch.monthlyCost)}/mo</p>
                  </div>
                  <div className="text-right hidden md:block">
                    <p className={`text-sm font-semibold ${ch.roi > 0 ? "text-emerald-600" : "text-amber-600"}`}>
                      {formatROI(ch.roi)} ROI
                    </p>
                    <p className="text-xs text-muted-foreground">{formatCurrency(ch.costPerMeeting)} / meeting</p>
                  </div>
                  {expanded ? <ChevronDown className="w-4 h-4 text-muted-foreground" /> : <ChevronRight className="w-4 h-4 text-muted-foreground" />}
                </div>
              </button>

              {expanded && (
                <div className="px-4 pb-4 border-t">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 py-4">
                    <MetricBox label="Touchpoints/mo" value={formatNumber(ch.touchpointsPerMonth)} />
                    <MetricBox label="Leads/mo" value={formatNumber(ch.leadsPerMonth)} />
                    <MetricBox label="Meetings/mo" value={ch.meetingsPerMonth < 1 ? ch.meetingsPerMonth.toFixed(2) : String(Math.round(ch.meetingsPerMonth))} />
                    <MetricBox label="Expected deals/mo" value={ch.expectedDealsPerMonth < 1 ? ch.expectedDealsPerMonth.toFixed(2) : String(Math.round(ch.expectedDealsPerMonth))} />
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pb-4">
                    <MetricBox label="Monthly cost" value={formatCurrency(ch.monthlyCost)} />
                    <MetricBox label="Cost per lead" value={formatCurrency(ch.costPerLead)} />
                    <MetricBox label="Cost per meeting" value={formatCurrency(ch.costPerMeeting)} />
                    <MetricBox label="Cost per deal" value={formatCurrency(ch.costPerDeal)} />
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4 pb-2">
                    <MetricBox label="Expected revenue/mo" value={formatCompact(ch.expectedMonthlyRevenue)} />
                    <MetricBox label="ROI" value={formatROI(ch.roi)} highlight={ch.roi > 0} />
                    <MetricBox label="Payback period" value={ch.paybackMonths === Infinity ? "N/A" : `${ch.paybackMonths.toFixed(1)} months`} />
                  </div>

                  {ch.channelType === "cold_email" && results.coldEmailDetail && (
                    <button
                      onClick={() => setShowColdEmailDetail(true)}
                      className="mt-3 text-sm text-primary hover:text-primary/80 flex items-center gap-1"
                    >
                      View full cold email breakdown <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* ROI Comparison Table */}
      <div className="bg-card rounded-2xl border shadow-sm p-6">
        <h3 className="text-base font-semibold text-foreground mb-4">Channel Comparison</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b">
                <th className="text-left py-2 text-muted-foreground font-medium">Channel</th>
                <th className="text-right py-2 text-muted-foreground font-medium">Cost/mo</th>
                <th className="text-right py-2 text-muted-foreground font-medium">Meetings</th>
                <th className="text-right py-2 text-muted-foreground font-medium">Cost/Meeting</th>
                <th className="text-right py-2 text-muted-foreground font-medium">Revenue/mo</th>
                <th className="text-right py-2 text-muted-foreground font-medium">ROI</th>
              </tr>
            </thead>
            <tbody>
              {results.channels.map(ch => (
                <tr key={ch.channelType} className="border-b border-border/50">
                  <td className="py-2">
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${CHANNEL_COLORS[ch.channelType]}`} />
                      <span className="font-medium text-foreground">{ch.channelLabel}</span>
                    </div>
                  </td>
                  <td className="text-right py-2 text-foreground">{formatCurrency(ch.monthlyCost)}</td>
                  <td className="text-right py-2 text-foreground">
                    {ch.meetingsPerMonth < 1 ? ch.meetingsPerMonth.toFixed(1) : Math.round(ch.meetingsPerMonth)}
                  </td>
                  <td className="text-right py-2 text-foreground">{formatCurrency(ch.costPerMeeting)}</td>
                  <td className="text-right py-2 text-foreground">{formatCompact(ch.expectedMonthlyRevenue)}</td>
                  <td className={`text-right py-2 font-semibold ${ch.roi > 0 ? "text-emerald-600" : "text-amber-600"}`}>
                    {formatROI(ch.roi)}
                  </td>
                </tr>
              ))}
              <tr className="font-semibold">
                <td className="py-2 text-foreground">Total</td>
                <td className="text-right py-2 text-foreground">{formatCurrency(results.totalMonthlyCost)}</td>
                <td className="text-right py-2 text-foreground">{Math.round(results.totalMeetingsPerMonth)}</td>
                <td className="text-right py-2 text-foreground">{formatCurrency(results.blendedCostPerMeeting)}</td>
                <td className="text-right py-2 text-foreground">{formatCompact(results.totalExpectedMonthlyRevenue)}</td>
                <td className={`text-right py-2 ${results.blendedROI > 0 ? "text-emerald-600" : "text-amber-600"}`}>
                  {formatROI(results.blendedROI)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Blended metrics summary */}
      <div className="bg-card rounded-2xl border shadow-sm p-6">
        <h3 className="text-base font-semibold text-foreground mb-4">Blended Metrics</h3>
        <StatRow label="Total monthly investment" value={formatCurrency(results.totalMonthlyCost)} />
        <StatRow label="Total meetings per month" value={String(Math.round(results.totalMeetingsPerMonth))} />
        <StatRow label="Total expected deals per month" value={results.totalExpectedDealsPerMonth.toFixed(1)} />
        <StatRow label="Blended cost per meeting" value={formatCurrency(results.blendedCostPerMeeting)} />
        <StatRow label="Blended cost per deal" value={formatCurrency(results.blendedCostPerDeal)} />
        <StatRow label="Blended ROI" value={formatROI(results.blendedROI)} />
        {inputs.mode === "revenue" && (
          <>
            <StatRow
              label="Annual revenue projection"
              value={formatCompact(results.totalExpectedMonthlyRevenue * 12)}
              sub={`${Math.round(results.revenueAttainmentPercent)}% of target`}
            />
            <StatRow
              label="Revenue gap"
              value={results.revenueGap > 0 ? formatCompact(results.revenueGap) : "Target exceeded"}
            />
          </>
        )}
      </div>
    </div>
  );
}

function MetricBox({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="bg-muted/40 rounded-lg p-3">
      <p className="text-[10px] uppercase text-muted-foreground tracking-wider mb-1">{label}</p>
      <p className={`text-sm font-semibold ${highlight ? "text-emerald-600" : "text-foreground"}`}>{value}</p>
    </div>
  );
}
