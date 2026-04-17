export type Experience = "Beginner" | "Intermediate" | "Advanced";
export type CompanyStage = "Pre-revenue" | "Early-stage" | "Growth" | "Established";
export type ClientCount = "0" | "1-10" | "11-50" | "50+";
export type PMFStatus = "Yes" | "No" | "Not sure";
export type MessagingStrength = "Yes" | "No" | "Not sure";
export type Industry = "Technology/Software" | "Healthcare/Biotech" | "Financial Services" | "Manufacturing" | "Professional Services" | "Retail/E-commerce" | "Real Estate/Property" | "Education" | "Construction" | "Media/Entertainment" | "Energy/Utilities" | "Other/Multiple";
export type CompanySize = "1-50" | "51-500" | "501-5000" | "5000+";
export type Geography = "US only" | "North America" | "English-speaking markets" | "Europe" | "Global";
export type Department = "Any/All departments" | "Sales" | "Marketing" | "Finance/Accounting" | "IT/Engineering" | "Operations" | "HR/People" | "C-Suite only";
export type Seniority = "C-Suite/Executive" | "VP/SVP" | "Director" | "Manager" | "Mixed/All levels";
export type RiskTolerance = "Conservative" | "Moderate" | "Aggressive";
export type PlanningMode = "budget" | "meetings" | "revenue" | "list";
export type Scenario = "conservative" | "moderate" | "optimistic";

export interface ICPSegment {
  name: string;
  type: "B2B" | "B2C";
  industry: string;
  companySize: CompanySize;
  geography: Geography;
  titleKeywords: string[];
  seniority: Seniority;
  estimatedTAM?: number;
  reasoning: string;
}

export interface Inputs {
  mode: PlanningMode;
  scenario: Scenario;
  budget: number;
  experience: Experience;
  companyStage: CompanyStage;
  clientCount: ClientCount;
  pmf: PMFStatus;
  messaging: MessagingStrength;
  icpSegments: ICPSegment[];
  activeSegmentIndex: number;
  attritionRate: number;
  sequenceSteps: number;
  enrichmentCost: number;
  dialerCost: number;
  // Mode-specific inputs
  meetingGoal: number;
  revenueTarget: number;
  averageDealSize: number;
  closeRate: number;
  totalContacts: number;
  campaignDuration: number;
}

export const DEFAULT_ICP_SEGMENT: ICPSegment = {
  name: "Default Segment",
  type: "B2B",
  industry: "Technology/Software",
  companySize: "51-500",
  geography: "US only",
  titleKeywords: ["Director", "VP", "Head of"],
  seniority: "Director",
  estimatedTAM: 0,
  reasoning: "",
};

export interface Outputs {
  risk: RiskTolerance;
  emailsPerMailboxPerDay: number;
  domains: number;
  mailboxes: number;
  dailySendCapacity: number;
  monthlyEmailVolume: number;
  newContactsPerMonth: number;
  newContactsPerWeek: number;
  openRate: number;
  replyRate: number;
  positiveReplyRate: number;
  meetingBookedRate: number;
  opens: number;
  totalReplies: number;
  positiveReplies: number;
  expectedMeetingsPerMonth: number;
  meetingsPerWeek: number;
  infrastructureCost: number;
  salesforgePlan: string;
  salesforgeCost: number;
  totalCost: number;
  remainingBudget: number;
  costPerMeeting: number;
  companiesInMarket: number;
  totalAddressableContacts: number;
  findableEmails: number;
  targetContactsPerCompany: number;
  monthsOfRunway: number;
  recommendedMaxPerMonth: number;
  sustainabilityAssessment: string;
  volumeAlignment: string;
  // Revenue mode extras
  dealsNeeded?: number;
  meetingsNeededYear?: number;
  meetingsPerMonthNeeded?: number;
  revenuePerMeeting?: number;
  pipelineValueNeeded?: number;
  // List mode extras
  contactsPerMonth?: number;
  contactsPerWeek?: number;
  totalMeetingsOverCampaign?: number;
  campaignDuration?: number;
  // Active segment info
  activeSegment?: ICPSegment;
}

// --- Channel types (cold email + email marketing) ---

export type ChannelType = "cold_email" | "email_marketing";

export interface ChannelAttribution {
  channelType: ChannelType;
  enabled: boolean;
  pipelinePercent: number;
}

export interface EmailMarketingInputs {
  subscriberCount: number;
  monthlyGrowthRate: number;
  sendsPerMonth: number;
  openRate: number;
  clickRate: number;
  conversionRate: number;
  revenuePerConversion: number;
  listChurnRate: number;
  espCost: number;
}

export type ChannelInputs =
  | { type: "cold_email"; config: Inputs }
  | { type: "email_marketing"; config: EmailMarketingInputs };

export interface ChannelOutput {
  channelType: ChannelType;
  channelLabel: string;
  enabled: boolean;
  touchpointsPerMonth: number;
  leadsPerMonth: number;
  meetingsPerMonth: number;
  expectedDealsPerMonth: number;
  monthlyCost: number;
  costPerLead: number;
  costPerMeeting: number;
  costPerDeal: number;
  expectedMonthlyRevenue: number;
  roi: number;
  paybackMonths: number;
  pipelinePercent: number;
  detail: Record<string, string | number>;
}

export interface MultiChannelInputs {
  revenueTarget: number;
  averageDealSize: number;
  closeRate: number;
  companyStage: CompanyStage;
  industry: string;
  channels: ChannelInputs[];
  attribution: ChannelAttribution[];
  mode: PlanningMode;
  scenario: Scenario;
}

export interface MultiChannelOutputs {
  channels: ChannelOutput[];
  totalMonthlyCost: number;
  totalMeetingsPerMonth: number;
  totalExpectedDealsPerMonth: number;
  totalExpectedMonthlyRevenue: number;
  blendedCostPerMeeting: number;
  blendedCostPerDeal: number;
  blendedROI: number;
  revenueGap: number;
  revenueAttainmentPercent: number;
  coldEmailDetail?: Outputs;
}

export const CHANNEL_LABELS: Record<ChannelType, string> = {
  cold_email: "Cold Email Outbound",
  email_marketing: "Email Marketing",
};

export const DEFAULT_INPUTS: Inputs = {
  mode: "budget",
  scenario: "moderate",
  budget: 500,
  experience: "Intermediate",
  companyStage: "Early-stage",
  clientCount: "1-10",
  pmf: "Not sure",
  messaging: "Not sure",
  icpSegments: [DEFAULT_ICP_SEGMENT],
  activeSegmentIndex: 0,
  attritionRate: 8,
  sequenceSteps: 5,
  enrichmentCost: 0,
  dialerCost: 0,
  meetingGoal: 8,
  revenueTarget: 500000,
  averageDealSize: 25000,
  closeRate: 25,
  totalContacts: 5000,
  campaignDuration: 6,
};
