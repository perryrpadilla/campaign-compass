import type { Industry, CompanySize, Geography, Department, Seniority } from "./types";

export const companyCountTable: Record<Industry, Record<CompanySize, number>> = {
  "Technology/Software":     { "1-50": 150000, "51-500": 25000, "501-5000": 5000,  "5000+": 1500 },
  "Healthcare/Biotech":      { "1-50": 200000, "51-500": 30000, "501-5000": 4000,  "5000+": 1000 },
  "Financial Services":      { "1-50": 120000, "51-500": 20000, "501-5000": 3000,  "5000+": 1000 },
  "Manufacturing":           { "1-50": 100000, "51-500": 25000, "501-5000": 4000,  "5000+": 800 },
  "Professional Services":   { "1-50": 250000, "51-500": 15000, "501-5000": 2000,  "5000+": 500 },
  "Retail/E-commerce":       { "1-50": 300000, "51-500": 20000, "501-5000": 3000,  "5000+": 700 },
  "Real Estate/Property":    { "1-50": 150000, "51-500": 8000,  "501-5000": 1000,  "5000+": 300 },
  "Education":               { "1-50": 50000,  "51-500": 10000, "501-5000": 2000,  "5000+": 500 },
  "Construction":            { "1-50": 200000, "51-500": 15000, "501-5000": 2000,  "5000+": 300 },
  "Media/Entertainment":     { "1-50": 80000,  "51-500": 8000,  "501-5000": 1500,  "5000+": 400 },
  "Energy/Utilities":        { "1-50": 30000,  "51-500": 5000,  "501-5000": 1500,  "5000+": 400 },
  "Other/Multiple":          { "1-50": 400000, "51-500": 30000, "501-5000": 5000,  "5000+": 1000 },
};

export const geographyMultiplier: Record<Geography, number> = {
  "US only": 1.00,
  "North America": 1.15,
  "English-speaking markets": 1.50,
  "Europe": 1.30,
  "Global": 3.00,
};

export const contactsPerCompanyTable: Record<Seniority, Record<CompanySize, number>> = {
  "C-Suite/Executive": { "1-50": 1.5, "51-500": 3,  "501-5000": 5,  "5000+": 10 },
  "VP/SVP":            { "1-50": 0.5, "51-500": 3,  "501-5000": 8,  "5000+": 20 },
  "Director":          { "1-50": 1,   "51-500": 5,  "501-5000": 15, "5000+": 30 },
  "Manager":           { "1-50": 2,   "51-500": 10, "501-5000": 25, "5000+": 50 },
  "Mixed/All levels":  { "1-50": 3,   "51-500": 8,  "501-5000": 15, "5000+": 25 },
};

export const departmentMultiplier: Record<Department, number> = {
  "Any/All departments": 1.00,
  "Sales": 0.20,
  "Marketing": 0.15,
  "Finance/Accounting": 0.12,
  "IT/Engineering": 0.18,
  "Operations": 0.15,
  "HR/People": 0.10,
  "C-Suite only": 0.08,
};
