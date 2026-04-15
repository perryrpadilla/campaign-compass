import type { Inputs, Outputs, RiskTolerance } from "./types";
import { companyCountTable, geographyMultiplier, contactsPerCompanyTable, departmentMultiplier } from "./lookupTables";

const MAILFORGE_DOMAIN_COST = 1.17;   // $14/yr ≈ $1.17/mo
const MAILFORGE_MAILBOX_COST = 3.00;  // $3/mo per mailbox
const WARMFORGE_COST = 3.00;          // $3/mo per mailbox
const COST_PER_DOMAIN_UNIT = MAILFORGE_DOMAIN_COST + MAILBOXES_PER_DOMAIN * (MAILFORGE_MAILBOX_COST + WARMFORGE_COST); // $19.17
const MAILBOXES_PER_DOMAIN = 3;
const SEND_DAYS_PER_WEEK = 5;
const WEEKS_PER_MONTH = 4.33;

const emailsPerDay: Record<RiskTolerance, number> = { Conservative: 20, Moderate: 30, Aggressive: 40 };

const stageMultipliers = { "Pre-revenue": 0.80, "Early-stage": 0.90, "Growth": 0.95, "Established": 1.00 };
const experienceMultipliers = { Beginner: 0.70, Intermediate: 0.85, Advanced: 1.00 };
const pmfMultipliers = { No: 0.70, "Not sure": 0.85, Yes: 1.00 };
const messagingMultipliers = { No: 0.70, "Not sure": 0.85, Yes: 1.00 };
const messagingOpenMultipliers = { No: 0.75, "Not sure": 0.90, Yes: 1.00 };
const clientMultipliers = { "0": 0.75, "1-10": 0.85, "11-50": 0.95, "50+": 1.00 };
const experiencePositiveMultipliers = { Beginner: 0.75, Intermediate: 0.90, Advanced: 1.00 };
const clientPositiveMultipliers = { "0": 0.75, "1-10": 0.85, "11-50": 0.95, "50+": 1.00 };
const messagingPositiveMultipliers = { No: 0.75, "Not sure": 0.90, Yes: 1.00 };
const experienceMeetingMultipliers = { Beginner: 0.80, Intermediate: 0.95, Advanced: 1.00 };
const clientMeetingMultipliers = { "0": 0.80, "1-10": 0.90, "11-50": 0.95, "50+": 1.00 };

function getRisk(i: Inputs): RiskTolerance {
  if (i.experience === "Beginner") return "Conservative";
  if (i.experience === "Intermediate") return i.companyStage === "Pre-revenue" ? "Conservative" : "Moderate";
  return (i.companyStage === "Growth" || i.companyStage === "Established") ? "Aggressive" : "Moderate";
}

export function calculate(i: Inputs): Outputs {
  const risk = getRisk(i);
  const epd = emailsPerDay[risk];

  // Infrastructure
  const domains = Math.max(1, Math.floor(i.budget / COST_PER_DOMAIN_UNIT));
  const mailboxes = domains * MAILBOXES_PER_DOMAIN;
  const dailySendCapacity = mailboxes * epd;
  const monthlyEmailVolume = Math.round(dailySendCapacity * SEND_DAYS_PER_WEEK * WEEKS_PER_MONTH);
  const attrition = i.attritionRate / 100;
  const newContactsPerMonth = Math.floor(monthlyEmailVolume / i.sequenceSteps * (1 - attrition));
  const newContactsPerWeek = Math.floor(newContactsPerMonth / WEEKS_PER_MONTH);

  // Conversion rates
  const openRate = 0.35 * stageMultipliers[i.companyStage] * messagingOpenMultipliers[i.messaging];
  const replyRate = 0.05 * experienceMultipliers[i.experience] * stageMultipliers[i.companyStage] * pmfMultipliers[i.pmf] * messagingMultipliers[i.messaging];
  const positiveReplyRate = 0.20 * experiencePositiveMultipliers[i.experience] * clientPositiveMultipliers[i.clientCount] * pmfMultipliers[i.pmf] * messagingPositiveMultipliers[i.messaging];
  const meetingBookedRate = 0.75 * experienceMeetingMultipliers[i.experience] * clientMeetingMultipliers[i.clientCount];

  // Projected output
  const opens = Math.round(monthlyEmailVolume * openRate);
  const totalReplies = Math.round(monthlyEmailVolume * replyRate);
  const positiveReplies = totalReplies * positiveReplyRate;
  const expectedMeetingsPerMonth = Math.floor(positiveReplies * meetingBookedRate);
  const meetingsPerWeek = positiveReplies * meetingBookedRate / WEEKS_PER_MONTH;


  // Budget
  const infrastructureCost = domains * MAILFORGE_DOMAIN_COST + mailboxes * MAILFORGE_MAILBOX_COST + mailboxes * WARMFORGE_COST;
  const totalCost = infrastructureCost + i.sendingPlatformCost + i.enrichmentCost + i.dialerCost;
  const remainingBudget = i.budget - totalCost;
  const costPerMeeting = expectedMeetingsPerMonth > 0 ? infrastructureCost / expectedMeetingsPerMonth : 0;

  // TAM/SAM
  const companiesUS = companyCountTable[i.industry][i.companySize];
  const companiesInMarket = Math.round(companiesUS * geographyMultiplier[i.geography]);
  const contactsPerCo = contactsPerCompanyTable[i.seniority][i.companySize];
  const deptMult = departmentMultiplier[i.department];
  const targetContactsPerCompany = Math.max(1, Math.round(contactsPerCo * deptMult));
  const totalAddressableContacts = companiesInMarket * targetContactsPerCompany;
  const findableEmails = Math.round(totalAddressableContacts * 0.65);

  // Sustainability
  const monthsOfRunway = newContactsPerMonth > 0 ? findableEmails / newContactsPerMonth : Infinity;
  const recommendedMaxPerMonth = Math.round(findableEmails / 12);

  let sustainabilityAssessment: string;
  if (monthsOfRunway >= 24) sustainabilityAssessment = "Sustainable long-term";
  else if (monthsOfRunway >= 12) sustainabilityAssessment = "Sustainable for 1+ year. Plan list refresh.";
  else if (monthsOfRunway >= 6) sustainabilityAssessment = "Caution: list exhaustion in under a year.";
  else sustainabilityAssessment = "Unsustainable: you will burn through your market too fast.";

  const volumeAlignment = newContactsPerMonth <= recommendedMaxPerMonth
    ? "Your send volume fits your market."
    : "Your budget drives more volume than your market can sustain. Reduce budget or expand ICP.";

  return {
    risk, emailsPerMailboxPerDay: epd, domains, mailboxes, dailySendCapacity, monthlyEmailVolume,
    newContactsPerMonth, newContactsPerWeek, openRate, replyRate, positiveReplyRate, meetingBookedRate,
    opens, totalReplies, positiveReplies, expectedMeetingsPerMonth, meetingsPerWeek,
    
    infrastructureCost, totalCost, remainingBudget, costPerMeeting,
    companiesInMarket, totalAddressableContacts, findableEmails, targetContactsPerCompany,
    monthsOfRunway, recommendedMaxPerMonth, sustainabilityAssessment, volumeAlignment,
  };
}

export function scenarioMeetings(monthlyEmails: number, scenario: "conservative" | "moderate" | "optimistic"): { openRate: number; replyRate: number; positiveRate: number; meetingRate: number; meetings: number } {
  const s = {
    conservative: { openRate: 0.20, replyRate: 0.03, positiveRate: 0.15, meetingRate: 0.60 },
    moderate:     { openRate: 0.35, replyRate: 0.05, positiveRate: 0.20, meetingRate: 0.75 },
    optimistic:   { openRate: 0.45, replyRate: 0.08, positiveRate: 0.30, meetingRate: 0.85 },
  }[scenario];
  return { ...s, meetings: Math.floor(monthlyEmails * s.replyRate * s.positiveRate * s.meetingRate) };
}
