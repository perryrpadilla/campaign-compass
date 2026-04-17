import type {
  MultiChannelInputs,
  MultiChannelOutputs,
  ChannelOutput,
  ChannelInputs,
  Outputs,
} from "./types";
import {
  calculateColdEmail,
  calculateEmailMarketing,
} from "./channelCalculators";

export function calculateMultiChannel(inputs: MultiChannelInputs): MultiChannelOutputs {
  const channels: ChannelOutput[] = [];
  let coldEmailDetail: Outputs | undefined;

  const enabledAttribution = inputs.attribution.filter((a) => a.enabled);

  for (const attr of enabledAttribution) {
    const channelInput = inputs.channels.find((c) => c.type === attr.channelType);
    if (!channelInput) continue;

    if (channelInput.type === "cold_email") {
      const result = calculateColdEmail(
        channelInput.config,
        attr.pipelinePercent,
        inputs.averageDealSize,
        inputs.closeRate,
      );
      channels.push(result.channel);
      coldEmailDetail = result.coldEmailDetail;
    } else if (channelInput.type === "email_marketing") {
      channels.push(
        calculateEmailMarketing(
          channelInput.config,
          attr.pipelinePercent,
          inputs.averageDealSize,
          inputs.closeRate,
        ),
      );
    }
  }

  const totalMonthlyCost = channels.reduce((s, c) => s + c.monthlyCost, 0);
  const totalMeetingsPerMonth = channels.reduce((s, c) => s + c.meetingsPerMonth, 0);
  const totalExpectedDealsPerMonth = channels.reduce((s, c) => s + c.expectedDealsPerMonth, 0);
  const totalExpectedMonthlyRevenue = channels.reduce((s, c) => s + c.expectedMonthlyRevenue, 0);

  const annualRevenue = totalExpectedMonthlyRevenue * 12;
  const revenueGap = inputs.revenueTarget - annualRevenue;
  const revenueAttainmentPercent =
    inputs.revenueTarget > 0 ? (annualRevenue / inputs.revenueTarget) * 100 : 0;

  return {
    channels,
    totalMonthlyCost,
    totalMeetingsPerMonth,
    totalExpectedDealsPerMonth,
    totalExpectedMonthlyRevenue,
    blendedCostPerMeeting: totalMeetingsPerMonth > 0 ? totalMonthlyCost / totalMeetingsPerMonth : 0,
    blendedCostPerDeal:
      totalExpectedDealsPerMonth > 0 ? totalMonthlyCost / totalExpectedDealsPerMonth : 0,
    blendedROI:
      totalMonthlyCost > 0
        ? (totalExpectedMonthlyRevenue - totalMonthlyCost) / totalMonthlyCost
        : 0,
    revenueGap,
    revenueAttainmentPercent,
    coldEmailDetail,
  };
}
