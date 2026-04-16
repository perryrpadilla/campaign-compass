import type { Inputs, Outputs, RiskTolerance, ICPSegment, CompanySize, Seniority, Geography } from "./types";
import { DEFAULT_ICP_SEGMENT } from "./types";
import { companyCountTable, geographyMultiplier, contactsPerCompanyTable } from "./lookupTables";

const MAILBOXES_PER_DOMAIN = 3;
const MAILFORGE_DOMAIN_COST = 1.17;
const MAILFORGE_MAILBOX_COST = 3.00;
const WARMFORGE_COST = 3.00;
const COST_PER_DOMAIN_UNIT = MAILFORGE_DOMAIN_COST + MAILBOXES_PER_DOMAIN * (MAILFORGE_MAILBOX_COST + WARMFORGE_COST);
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

function getConversionRates(i: Inputs) {
  const openRate = 0.35 * stageMultipliers[i.companyStage] * messagingOpenMultipliers[i.messaging];
  const replyRate = 0.05 * experienceMultipliers[i.experience] * stageMultipliers[i.companyStage] * pmfMultipliers[i.pmf] * messagingMultipliers[i.messaging];
  const positiveReplyRate = 0.20 * experiencePositiveMultipliers[i.experience] * clientPositiveMultipliers[i.clientCount] * pmfMultipliers[i.pmf] * messagingPositiveMultipliers[i.messaging];
  const meetingBookedRate = 0.75 * experienceMeetingMultipliers[i.experience] * clientMeetingMultipliers[i.clientCount];
  return { openRate, replyRate, positiveReplyRate, meetingBookedRate };
}

function getActiveSegment(i: Inputs): ICPSegment {
  if (i.icpSegments.length === 0) return DEFAULT_ICP_SEGMENT;
  return i.icpSegments[i.activeSegmentIndex] ?? i.icpSegments[0];
}

// Map a free-text industry to the closest lookup table key
function mapIndustryToLookup(industry: string): keyof typeof companyCountTable {
  const lower = industry.toLowerCase();
  if (lower.includes("tech") || lower.includes("software") || lower.includes("saas")) return "Technology/Software";
  if (lower.includes("health") || lower.includes("biotech") || lower.includes("medical") || lower.includes("pharma")) return "Healthcare/Biotech";
  if (lower.includes("financ") || lower.includes("bank") || lower.includes("insur")) return "Financial Services";
  if (lower.includes("manufactur")) return "Manufacturing";
  if (lower.includes("professional") || lower.includes("consult") || lower.includes("legal") || lower.includes("account")) return "Professional Services";
  if (lower.includes("retail") || lower.includes("e-commerce") || lower.includes("ecommerce") || lower.includes("shop")) return "Retail/E-commerce";
  if (lower.includes("real estate") || lower.includes("property")) return "Real Estate/Property";
  if (lower.includes("educat") || lower.includes("school") || lower.includes("universit") || lower.includes("church") || lower.includes("religio") || lower.includes("nonprofit")) return "Education";
  if (lower.includes("construct") || lower.includes("building")) return "Construction";
  if (lower.includes("media") || lower.includes("entertain") || lower.includes("gaming")) return "Media/Entertainment";
  if (lower.includes("energy") || lower.includes("utilit") || lower.includes("oil") || lower.includes("gas")) return "Energy/Utilities";
  return "Other/Multiple";
}

function getMarketSize(segment: ICPSegment) {
  // Always use lookup tables for deterministic, reproducible TAM
  const industryKey = mapIndustryToLookup(segment.industry);
  const companiesUS = companyCountTable[industryKey]?.[segment.companySize] ?? 10000;
  const companiesInMarket = Math.round(companiesUS * (geographyMultiplier[segment.geography] ?? 1));
  const contactsPerCo = contactsPerCompanyTable[segment.seniority]?.[segment.companySize] ?? 1;
  const targetContactsPerCompany = Math.max(1, Math.round(contactsPerCo));
  const totalAddressableContacts = companiesInMarket * targetContactsPerCompany;
  const findableEmails = Math.round(totalAddressableContacts * 0.45);
  return { companiesInMarket, targetContactsPerCompany, totalAddressableContacts, findableEmails };
}

function computeInfraCost(domains: number, mailboxes: number) {
  return domains * MAILFORGE_DOMAIN_COST + mailboxes * MAILFORGE_MAILBOX_COST + mailboxes * WARMFORGE_COST;
}

function getSalesforgePlan(monthlyEmailVolume: number, activeContacts: number): { plan: string; cost: number } {
  if (monthlyEmailVolume <= 5000 && activeContacts <= 1000) {
    return { plan: "Pro", cost: 40 };
  }
  if (monthlyEmailVolume <= 50000 && activeContacts <= 10000) {
    return { plan: "Growth", cost: 80 };
  }
  return { plan: "Growth+", cost: 80 };
}

function computeSustainability(newContactsPerMonth: number, findableEmails: number) {
  const monthsOfRunway = newContactsPerMonth > 0 ? findableEmails / newContactsPerMonth : Infinity;
  const recommendedMaxPerMonth = Math.round(findableEmails / 12);
  let sustainabilityAssessment: string;
  if (monthsOfRunway >= 24) sustainabilityAssessment = "Sustainable long-term";
  else if (monthsOfRunway >= 12) sustainabilityAssessment = "Sustainable for 1+ year. Plan list refresh.";
  else if (monthsOfRunway >= 6) sustainabilityAssessment = "Caution: list exhaustion in under a year.";
  else sustainabilityAssessment = "Unsustainable: you will burn through your market too fast.";

  const volumeAlignment = newContactsPerMonth <= recommendedMaxPerMonth
    ? "Your send volume fits your market."
    : "Volume has been capped to fit your market. Expand ICP for higher volume.";

  return { monthsOfRunway, recommendedMaxPerMonth, sustainabilityAssessment, volumeAlignment };
}

function buildOutputs(
  i: Inputs,
  risk: RiskTolerance,
  epd: number,
  domains: number,
  mailboxes: number,
  monthlyEmailVolume: number,
  rates: ReturnType<typeof getConversionRates>,
  market: ReturnType<typeof getMarketSize>,
  extras?: Partial<Outputs>,
): Outputs {
  const dailySendCapacity = mailboxes * epd;
  const attrition = i.attritionRate / 100;
  const newContactsPerMonth = Math.floor(monthlyEmailVolume / i.sequenceSteps * (1 - attrition));
  const newContactsPerWeek = Math.floor(newContactsPerMonth / WEEKS_PER_MONTH);

  const opens = Math.round(monthlyEmailVolume * rates.openRate);
  const totalReplies = Math.round(monthlyEmailVolume * rates.replyRate);
  const positiveReplies = totalReplies * rates.positiveReplyRate;
  const expectedMeetingsPerMonth = Math.floor(positiveReplies * rates.meetingBookedRate);
  const meetingsPerWeek = positiveReplies * rates.meetingBookedRate / WEEKS_PER_MONTH;

  const infrastructureCost = computeInfraCost(domains, mailboxes);
  const salesforge = getSalesforgePlan(monthlyEmailVolume, newContactsPerMonth);
  const totalCost = infrastructureCost + salesforge.cost + i.enrichmentCost + i.dialerCost;
  const remainingBudget = i.budget - totalCost;
  const costPerMeeting = expectedMeetingsPerMonth > 0 ? totalCost / expectedMeetingsPerMonth : 0;

  const sustainability = computeSustainability(newContactsPerMonth, market.findableEmails);
  const activeSegment = getActiveSegment(i);

  return {
    risk, emailsPerMailboxPerDay: epd, domains, mailboxes, dailySendCapacity, monthlyEmailVolume,
    newContactsPerMonth, newContactsPerWeek,
    ...rates,
    opens, totalReplies, positiveReplies, expectedMeetingsPerMonth, meetingsPerWeek,
    infrastructureCost, salesforgePlan: salesforge.plan, salesforgeCost: salesforge.cost,
    totalCost, remainingBudget, costPerMeeting,
    ...market, ...sustainability,
    activeSegment,
    ...extras,
  };
}

function reverseFromMeetings(meetingGoal: number, rates: ReturnType<typeof getConversionRates>, epd: number, i: Inputs) {
  const positiveRepliesNeeded = Math.ceil(meetingGoal / rates.meetingBookedRate);
  const totalRepliesNeeded = Math.ceil(positiveRepliesNeeded / rates.positiveReplyRate);
  const emailsNeededPerMonth = Math.ceil(totalRepliesNeeded / rates.replyRate);
  const emailsPerWeek = Math.ceil(emailsNeededPerMonth / WEEKS_PER_MONTH);
  const emailsPerDayNeeded = Math.ceil(emailsPerWeek / SEND_DAYS_PER_WEEK);
  const mailboxesNeeded = Math.max(1, Math.ceil(emailsPerDayNeeded / epd));
  const domainsNeeded = Math.max(1, Math.ceil(mailboxesNeeded / MAILBOXES_PER_DOMAIN));
  const actualMailboxes = domainsNeeded * MAILBOXES_PER_DOMAIN;
  const actualDailyCapacity = actualMailboxes * epd;
  const actualMonthlyVolume = Math.round(actualDailyCapacity * SEND_DAYS_PER_WEEK * WEEKS_PER_MONTH);
  return { domains: domainsNeeded, mailboxes: actualMailboxes, monthlyEmailVolume: actualMonthlyVolume };
}

export function calculate(i: Inputs): Outputs {
  const risk = getRisk(i);
  const epd = emailsPerDay[risk];
  const rates = getConversionRates(i);
  const segment = getActiveSegment(i);
  const market = getMarketSize(segment);

  if (i.mode === "budget") {
    // Account for fixed costs before allocating budget to infrastructure
    const fixedCosts = i.enrichmentCost + i.dialerCost;
    const budgetAfterFixed = Math.max(0, i.budget - fixedCosts);

    // Start with max domains affordable after subtracting fixed costs and min Salesforge ($40)
    let domains = Math.max(1, Math.floor((budgetAfterFixed - 40) / COST_PER_DOMAIN_UNIT));

    // Iteratively reduce domains until totalCost <= budget
    while (domains >= 1) {
      const mailboxes = domains * MAILBOXES_PER_DOMAIN;
      const vol = Math.round(mailboxes * epd * SEND_DAYS_PER_WEEK * WEEKS_PER_MONTH);
      const attrition = i.attritionRate / 100;
      const contacts = Math.floor(vol / i.sequenceSteps * (1 - attrition));
      const infra = computeInfraCost(domains, mailboxes);
      const sf = getSalesforgePlan(vol, contacts);
      const total = infra + sf.cost + fixedCosts;
      if (total <= i.budget) break;
      domains--;
    }
    domains = Math.max(1, domains);

    // Calculate market-sustainable cap: enough contacts for 12+ months
    // Round DOWN so we stay within the sustainable cap (never exceed 12-month runway)
    const recommendedMaxContactsPerMonth = Math.round(market.findableEmails / 12);
    const attrition = i.attritionRate / 100;
    const sustainableEmailsPerMonth = Math.floor(recommendedMaxContactsPerMonth * i.sequenceSteps / (1 - attrition));
    const sustainableEmailsPerDay = Math.floor(sustainableEmailsPerMonth / (SEND_DAYS_PER_WEEK * WEEKS_PER_MONTH));
    const sustainableMailboxes = Math.max(MAILBOXES_PER_DOMAIN, Math.floor(sustainableEmailsPerDay / epd));
    const sustainableDomains = Math.max(1, Math.floor(sustainableMailboxes / MAILBOXES_PER_DOMAIN));

    // Use the lesser of budget-capped and market-sustainable
    const finalDomains = Math.min(domains, sustainableDomains);
    const mailboxes = finalDomains * MAILBOXES_PER_DOMAIN;
    const monthlyEmailVolume = Math.round(mailboxes * epd * SEND_DAYS_PER_WEEK * WEEKS_PER_MONTH);
    return buildOutputs(i, risk, epd, finalDomains, mailboxes, monthlyEmailVolume, rates, market);
  }

  if (i.mode === "meetings") {
    const infra = reverseFromMeetings(i.meetingGoal, rates, epd, i);
    return buildOutputs(i, risk, epd, infra.domains, infra.mailboxes, infra.monthlyEmailVolume, rates, market);
  }

  if (i.mode === "revenue") {
    const dealsNeeded = Math.ceil(i.revenueTarget / i.averageDealSize);
    const meetingsNeededYear = Math.ceil(dealsNeeded / (i.closeRate / 100));
    const meetingsPerMonthNeeded = Math.ceil(meetingsNeededYear / 12);
    const revenuePerMeeting = meetingsNeededYear > 0 ? i.revenueTarget / meetingsNeededYear : 0;
    const pipelineValueNeeded = Math.round(i.revenueTarget / (i.closeRate / 100));

    const infra = reverseFromMeetings(meetingsPerMonthNeeded, rates, epd, i);
    return buildOutputs(i, risk, epd, infra.domains, infra.mailboxes, infra.monthlyEmailVolume, rates, market, {
      dealsNeeded, meetingsNeededYear, meetingsPerMonthNeeded, revenuePerMeeting, pipelineValueNeeded,
    });
  }

  // List mode — derive runway from list size + sustainable send rate
  const attrition = i.attritionRate / 100;
  // Sustainable contacts per month based on market (12-month runway target)
  const recommendedMaxPerMonth = Math.max(1, Math.round(market.findableEmails / 12));
  // Use the sustainable cadence, but never more than the user's full list
  const contactsPerMonth = Math.max(1, Math.min(recommendedMaxPerMonth, i.totalContacts));
  const contactsPerWeek = Math.floor(contactsPerMonth / WEEKS_PER_MONTH);
  // Derive campaign duration from list size and sustainable cadence
  const derivedDuration = Math.max(1, Math.round(i.totalContacts / contactsPerMonth));
  const emailsPerMonth = Math.round(contactsPerMonth * i.sequenceSteps / (1 - attrition));
  const emailsPerDayNeeded = Math.ceil(emailsPerMonth / (SEND_DAYS_PER_WEEK * WEEKS_PER_MONTH));
  const mailboxesNeeded = Math.max(1, Math.ceil(emailsPerDayNeeded / epd));
  const domainsNeeded = Math.max(1, Math.ceil(mailboxesNeeded / MAILBOXES_PER_DOMAIN));
  const actualMailboxes = domainsNeeded * MAILBOXES_PER_DOMAIN;
  const actualMonthlyVolume = Math.round(actualMailboxes * epd * SEND_DAYS_PER_WEEK * WEEKS_PER_MONTH);

  const monthlyMeetings = contactsPerMonth * rates.replyRate * rates.positiveReplyRate * rates.meetingBookedRate;
  const totalMeetingsOverCampaign = monthlyMeetings * derivedDuration;

  return buildOutputs(i, risk, epd, domainsNeeded, actualMailboxes, actualMonthlyVolume, rates, market, {
    contactsPerMonth, contactsPerWeek, totalMeetingsOverCampaign, campaignDuration: derivedDuration,
  });
}

export interface AdjustedRates {
  openRate: number;
  replyRate: number;
  positiveReplyRate: number;
  meetingBookedRate: number;
}

export function scenarioMeetings(monthlyEmails: number, scenario: "conservative" | "moderate" | "optimistic", adjustedRates: AdjustedRates): { openRate: number; replyRate: number; positiveRate: number; meetingRate: number; meetings: number } {
  const scale = { conservative: 0.7, moderate: 1.0, optimistic: 1.3 }[scenario];
  const openRate = Math.min(adjustedRates.openRate * scale, 0.60);
  const replyRate = Math.min(adjustedRates.replyRate * scale, 0.15);
  const positiveRate = Math.min(adjustedRates.positiveReplyRate * scale, 0.50);
  const meetingRate = Math.min(adjustedRates.meetingBookedRate * scale, 0.95);
  return { openRate, replyRate, positiveRate, meetingRate, meetings: monthlyEmails * replyRate * positiveRate * meetingRate };
}
