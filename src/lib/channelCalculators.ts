import type {
  Inputs,
  Outputs,
  ChannelOutput,
  EmailMarketingInputs,
} from "./types";
import { calculate } from "./calculations";

export function calculateColdEmail(
  inputs: Inputs,
  pipelinePercent: number,
  avgDealSize: number,
  closeRate: number,
): { channel: ChannelOutput; coldEmailDetail: Outputs } {
  const outputs = calculate(inputs);

  const meetingsPerMonth = outputs.expectedMeetingsPerMonth;
  const dealsPerMonth = meetingsPerMonth * (closeRate / 100);
  const monthlyRevenue = dealsPerMonth * avgDealSize;

  const channel: ChannelOutput = {
    channelType: "cold_email",
    channelLabel: "Cold Email Outbound",
    enabled: true,
    touchpointsPerMonth: outputs.monthlyEmailVolume,
    leadsPerMonth: outputs.positiveReplies,
    meetingsPerMonth,
    expectedDealsPerMonth: dealsPerMonth,
    monthlyCost: outputs.totalCost,
    costPerLead: outputs.positiveReplies > 0 ? outputs.totalCost / outputs.positiveReplies : 0,
    costPerMeeting: outputs.costPerMeeting,
    costPerDeal: dealsPerMonth > 0 ? outputs.totalCost / dealsPerMonth : 0,
    expectedMonthlyRevenue: monthlyRevenue,
    roi: outputs.totalCost > 0 ? (monthlyRevenue - outputs.totalCost) / outputs.totalCost : 0,
    paybackMonths: monthlyRevenue > 0 ? outputs.totalCost / monthlyRevenue : Infinity,
    pipelinePercent,
    detail: {
      domains: outputs.domains,
      mailboxes: outputs.mailboxes,
      dailySendCapacity: outputs.dailySendCapacity,
      openRate: outputs.openRate,
      replyRate: outputs.replyRate,
      positiveReplyRate: outputs.positiveReplyRate,
      meetingBookedRate: outputs.meetingBookedRate,
      risk: outputs.risk,
      sustainabilityAssessment: outputs.sustainabilityAssessment,
      monthsOfRunway: outputs.monthsOfRunway,
    },
  };

  return { channel, coldEmailDetail: outputs };
}

export function calculateEmailMarketing(
  inputs: EmailMarketingInputs,
  pipelinePercent: number,
  avgDealSize: number,
  closeRate: number,
): ChannelOutput {
  const totalEmailsSent = inputs.subscriberCount * inputs.sendsPerMonth;
  const opens = totalEmailsSent * (inputs.openRate / 100);
  const clicks = totalEmailsSent * (inputs.clickRate / 100);
  const conversions = clicks * (inputs.conversionRate / 100);
  const monthlyRevenue = conversions * inputs.revenuePerConversion;

  const netGrowth = inputs.subscriberCount * (inputs.monthlyGrowthRate / 100)
    - inputs.subscriberCount * (inputs.listChurnRate / 100);

  // For meeting-based metrics, estimate that a fraction of conversions are meeting-worthy
  // (e.g., demo requests, consultation bookings from email CTAs)
  const meetingRate = 0.15;
  const meetingsPerMonth = conversions * meetingRate;
  const dealsPerMonth = meetingsPerMonth * (closeRate / 100);

  return {
    channelType: "email_marketing",
    channelLabel: "Email Marketing",
    enabled: true,
    touchpointsPerMonth: totalEmailsSent,
    leadsPerMonth: Math.round(clicks),
    meetingsPerMonth: Math.round(meetingsPerMonth * 100) / 100,
    expectedDealsPerMonth: Math.round(dealsPerMonth * 100) / 100,
    monthlyCost: inputs.espCost,
    costPerLead: clicks > 0 ? inputs.espCost / clicks : 0,
    costPerMeeting: meetingsPerMonth > 0 ? inputs.espCost / meetingsPerMonth : 0,
    costPerDeal: dealsPerMonth > 0 ? inputs.espCost / dealsPerMonth : 0,
    expectedMonthlyRevenue: monthlyRevenue,
    roi: inputs.espCost > 0 ? (monthlyRevenue - inputs.espCost) / inputs.espCost : 0,
    paybackMonths: monthlyRevenue > 0 ? inputs.espCost / monthlyRevenue : Infinity,
    pipelinePercent,
    detail: {
      subscriberCount: inputs.subscriberCount,
      sendsPerMonth: inputs.sendsPerMonth,
      totalEmailsSent,
      opens: Math.round(opens),
      clicks: Math.round(clicks),
      conversions: Math.round(conversions * 10) / 10,
      openRate: inputs.openRate,
      clickRate: inputs.clickRate,
      conversionRate: inputs.conversionRate,
      revenuePerConversion: inputs.revenuePerConversion,
      netListGrowth: Math.round(netGrowth),
      espCost: inputs.espCost,
    },
  };
}
