import type {
  ChannelType,
  CompanyStage,
  EmailMarketingInputs,
  ChannelAttribution,
} from "./types";

export const CHANNEL_METADATA: Record<
  ChannelType,
  {
    label: string;
    description: string;
    icon: string;
  }
> = {
  cold_email: {
    label: "Cold Email Outbound",
    description: "Automated outbound email sequences to targeted prospects for booking meetings",
    icon: "Mail",
  },
  email_marketing: {
    label: "Email Marketing",
    description: "Newsletters, promos, and nurture campaigns to your subscriber list",
    icon: "Inbox",
  },
};

export const EMAIL_MARKETING_DEFAULTS: Record<CompanyStage, EmailMarketingInputs> = {
  "Pre-revenue": {
    subscriberCount: 500,
    monthlyGrowthRate: 10,
    sendsPerMonth: 4,
    openRate: 30,
    clickRate: 3,
    conversionRate: 1,
    revenuePerConversion: 50,
    listChurnRate: 2,
    espCost: 20,
  },
  "Early-stage": {
    subscriberCount: 2500,
    monthlyGrowthRate: 8,
    sendsPerMonth: 8,
    openRate: 28,
    clickRate: 3.5,
    conversionRate: 1.5,
    revenuePerConversion: 75,
    listChurnRate: 2.5,
    espCost: 50,
  },
  "Growth": {
    subscriberCount: 15000,
    monthlyGrowthRate: 5,
    sendsPerMonth: 12,
    openRate: 25,
    clickRate: 3,
    conversionRate: 2,
    revenuePerConversion: 100,
    listChurnRate: 3,
    espCost: 150,
  },
  "Established": {
    subscriberCount: 50000,
    monthlyGrowthRate: 3,
    sendsPerMonth: 16,
    openRate: 22,
    clickRate: 2.5,
    conversionRate: 2.5,
    revenuePerConversion: 120,
    listChurnRate: 3,
    espCost: 400,
  },
};

export const RECOMMENDED_ATTRIBUTION: Record<CompanyStage, Record<ChannelType, number>> = {
  "Pre-revenue": { cold_email: 80, email_marketing: 20 },
  "Early-stage": { cold_email: 70, email_marketing: 30 },
  "Growth": { cold_email: 50, email_marketing: 50 },
  "Established": { cold_email: 35, email_marketing: 65 },
};

export function getDefaultAttribution(
  companyStage: CompanyStage,
  enabledChannels: ChannelType[],
): ChannelAttribution[] {
  const recommended = RECOMMENDED_ATTRIBUTION[companyStage];
  const allChannels: ChannelType[] = ["cold_email", "email_marketing"];

  const enabledSet = new Set(enabledChannels);
  const totalEnabledWeight = allChannels
    .filter((ch) => enabledSet.has(ch))
    .reduce((sum, ch) => sum + recommended[ch], 0);

  return allChannels.map((ch) => {
    const enabled = enabledSet.has(ch);
    const normalizedPercent =
      enabled && totalEnabledWeight > 0
        ? Math.round((recommended[ch] / totalEnabledWeight) * 100)
        : 0;
    return { channelType: ch, enabled, pipelinePercent: normalizedPercent };
  });
}
