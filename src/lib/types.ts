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

export interface Inputs {
  mode: PlanningMode;
  budget: number;
  experience: Experience;
  companyStage: CompanyStage;
  clientCount: ClientCount;
  pmf: PMFStatus;
  messaging: MessagingStrength;
  industry: Industry;
  companySize: CompanySize;
  geography: Geography;
  department: Department;
  seniority: Seniority;
  attritionRate: number;
  sequenceSteps: number;
  sendingPlatformCost: number;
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
}

export const DEFAULT_INPUTS: Inputs = {
  mode: "budget",
  budget: 500,
  experience: "Intermediate",
  companyStage: "Early-stage",
  clientCount: "1-10",
  pmf: "Not sure",
  messaging: "Not sure",
  industry: "Technology/Software",
  companySize: "51-500",
  geography: "US only",
  department: "Sales",
  seniority: "Director",
  attritionRate: 8,
  sequenceSteps: 5,
  sendingPlatformCost: 0,
  enrichmentCost: 0,
  dialerCost: 0,
  meetingGoal: 8,
  revenueTarget: 500000,
  averageDealSize: 25000,
  closeRate: 25,
  totalContacts: 5000,
  campaignDuration: 6,
};
