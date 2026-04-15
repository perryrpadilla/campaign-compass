import { useState } from "react";
import type { Inputs } from "@/lib/types";
import { DEFAULT_INPUTS } from "@/lib/types";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { ChevronDown, ChevronRight, Sparkles, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface Props {
  inputs: Inputs;
  onChange: (inputs: Inputs) => void;
}

function Field({ label, helper, children }: { label: string; helper: string; children: React.ReactNode }) {
  return (
    <div className="mb-4">
      <label className="input-label">{label}</label>
      {children}
      <span className="input-helper">{helper}</span>
    </div>
  );
}

function SelectField({ label, helper, value, options, onChange }: { label: string; helper: string; value: string; options: string[]; onChange: (v: string) => void }) {
  return (
    <Field label={label} helper={helper}>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="bg-sidebar-accent border-sidebar-border text-sidebar-foreground">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
        </SelectContent>
      </Select>
    </Field>
  );
}

function NumberField({ label, helper, value, onChange, min, max, prefix, suffix }: { label: string; helper: string; value: number; onChange: (v: number) => void; min?: number; max?: number; prefix?: string; suffix?: string }) {
  return (
    <Field label={label} helper={helper}>
      <div className="relative">
        {prefix && <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-sidebar-foreground/60">{prefix}</span>}
        <Input
          type="number"
          value={value}
          onChange={e => onChange(Number(e.target.value))}
          min={min}
          max={max}
          className={`bg-sidebar-accent border-sidebar-border text-sidebar-foreground ${prefix ? "pl-7" : ""} ${suffix ? "pr-8" : ""}`}
        />
        {suffix && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-sidebar-foreground/60">{suffix}</span>}
      </div>
    </Field>
  );
}

export default function InputSidebar({ inputs, onChange }: Props) {
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [bizDescription, setBizDescription] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiReasoning, setAiReasoning] = useState("");
  const { toast } = useToast();

  const set = <K extends keyof Inputs>(key: K, value: Inputs[K]) => onChange({ ...inputs, [key]: value });
  const providerSum = inputs.googlePercent + inputs.microsoftPercent + inputs.otherPercent;

  const handleAiSuggest = async () => {
    if (!websiteUrl && !bizDescription) {
      toast({ title: "Please provide a website URL or business description", variant: "destructive" });
      return;
    }
    setAiLoading(true);
    setAiReasoning("");
    try {
      const { data, error } = await supabase.functions.invoke("suggest-icp", {
        body: { websiteUrl, businessDescription: bizDescription },
      });
      if (error) throw error;
      if (data) {
        onChange({
          ...inputs,
          industry: data.industry || inputs.industry,
          companySize: data.companySize || inputs.companySize,
          geography: data.geography || inputs.geography,
          department: data.targetDepartment || inputs.department,
          seniority: data.targetSeniority || inputs.seniority,
        });
        setAiReasoning(data.reasoning || "");
        toast({ title: "ICP suggestions applied!" });
      }
    } catch (e: any) {
      console.error(e);
      toast({ title: "Could not analyze. Please fill in the ICP fields manually.", variant: "destructive" });
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="h-full overflow-y-auto bg-sidebar text-sidebar-foreground">
      <div className="p-4 border-b border-sidebar-border">
        <h1 className="text-lg font-bold text-sidebar-primary">Cold Email Planner</h1>
        <p className="text-xs text-sidebar-foreground/60 mt-1">Plan realistic cold email campaigns</p>
      </div>

      {/* Section 1: Budget & Profile */}
      <div className="sidebar-section">
        <h2 className="text-sm font-semibold text-sidebar-primary mb-3 uppercase tracking-wider">Budget & Profile</h2>
        <NumberField label="Monthly budget ceiling" helper="Total monthly spend for domains, mailboxes, warmup." value={inputs.budget} onChange={v => set("budget", v)} min={0} prefix="$" />
        <SelectField label="Cold outreach experience" helper="Your level of experience with cold email." value={inputs.experience} options={["Beginner", "Intermediate", "Advanced"]} onChange={v => set("experience", v as any)} />
        <SelectField label="Company stage" helper="Your company's current stage." value={inputs.companyStage} options={["Pre-revenue", "Early-stage", "Growth", "Established"]} onChange={v => set("companyStage", v as any)} />
        <SelectField label="Current number of clients" helper="Affects credibility and social proof." value={inputs.clientCount} options={["0", "1-10", "11-50", "50+"]} onChange={v => set("clientCount", v as any)} />
        <SelectField label="Found product-market fit?" helper="Repeatable demand and strong retention?" value={inputs.pmf} options={["Yes", "No", "Not sure"]} onChange={v => set("pmf", v as any)} />
        <SelectField label="Have strong messaging?" helper="Clear value prop you've tested?" value={inputs.messaging} options={["Yes", "No", "Not sure"]} onChange={v => set("messaging", v as any)} />
      </div>

      {/* Section 2: ICP */}
      <div className="sidebar-section">
        <h2 className="text-sm font-semibold text-sidebar-primary mb-3 uppercase tracking-wider">Ideal Customer Profile</h2>

        {/* AI Assist */}
        <div className="bg-sidebar-accent rounded-lg p-3 mb-4">
          <div className="flex items-center gap-1.5 mb-2">
            <Sparkles className="w-3.5 h-3.5 text-sidebar-primary" />
            <span className="text-xs font-semibold text-sidebar-primary">AI-Powered ICP Builder</span>
          </div>
          <Field label="Website URL" helper="Paste your company website for analysis.">
            <Input
              placeholder="https://yourcompany.com"
              value={websiteUrl}
              onChange={e => setWebsiteUrl(e.target.value)}
              className="bg-sidebar border-sidebar-border text-sidebar-foreground text-sm"
            />
          </Field>
          <Field label="Business description" helper="Describe what you do, who you serve, problems you solve.">
            <Textarea
              placeholder="We help mid-market SaaS companies reduce churn..."
              value={bizDescription}
              onChange={e => setBizDescription(e.target.value)}
              rows={3}
              className="bg-sidebar border-sidebar-border text-sidebar-foreground text-sm"
            />
          </Field>
          <Button
            onClick={handleAiSuggest}
            disabled={aiLoading}
            size="sm"
            className="w-full bg-sidebar-primary text-sidebar-primary-foreground hover:opacity-90"
          >
            {aiLoading ? <><Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> Analyzing...</> : <><Sparkles className="w-3.5 h-3.5 mr-1.5" /> Suggest ICP</>}
          </Button>
          {aiReasoning && (
            <p className="text-xs mt-2 text-sidebar-foreground/70 bg-sidebar rounded p-2">{aiReasoning}</p>
          )}
        </div>

        <SelectField label="Industry vertical" helper="Target companies' industry." value={inputs.industry} options={["Technology/Software", "Healthcare/Biotech", "Financial Services", "Manufacturing", "Professional Services", "Retail/E-commerce", "Real Estate/Property", "Education", "Construction", "Media/Entertainment", "Energy/Utilities", "Other/Multiple"]} onChange={v => set("industry", v as any)} />
        <SelectField label="Company size (employees)" helper="Employee count range." value={inputs.companySize} options={["1-50", "51-500", "501-5000", "5000+"]} onChange={v => set("companySize", v as any)} />
        <SelectField label="Geographic market" helper="Where are your target companies?" value={inputs.geography} options={["US only", "North America", "English-speaking markets", "Europe", "Global"]} onChange={v => set("geography", v as any)} />
        <SelectField label="Target department" helper="Which department are you selling to?" value={inputs.department} options={["Any/All departments", "Sales", "Marketing", "Finance/Accounting", "IT/Engineering", "Operations", "HR/People", "C-Suite only"]} onChange={v => set("department", v as any)} />
        <SelectField label="Target seniority" helper="Decision-maker level." value={inputs.seniority} options={["C-Suite/Executive", "VP/SVP", "Director", "Manager", "Mixed/All levels"]} onChange={v => set("seniority", v as any)} />
      </div>

      {/* Section 3: Advanced */}
      <div className="sidebar-section">
        <button
          onClick={() => setAdvancedOpen(!advancedOpen)}
          className="flex items-center gap-2 text-sm font-semibold text-sidebar-primary uppercase tracking-wider w-full"
        >
          {advancedOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          Campaign Settings
        </button>
        {advancedOpen && (
          <div className="mt-3">
            <NumberField label="Bounce/opt-out attrition rate" helper="Contacts that drop off before completing the sequence." value={inputs.attritionRate} onChange={v => set("attritionRate", v)} min={0} max={100} suffix="%" />
            <NumberField label="Steps in email sequence" helper="Total emails per prospect. 3-5 is standard." value={inputs.sequenceSteps} onChange={v => set("sequenceSteps", v)} min={1} max={10} />
            <NumberField label="% prospects on Google Workspace" helper="" value={inputs.googlePercent} onChange={v => set("googlePercent", v)} min={0} max={100} suffix="%" />
            <NumberField label="% prospects on Microsoft 365" helper="" value={inputs.microsoftPercent} onChange={v => set("microsoftPercent", v)} min={0} max={100} suffix="%" />
            <NumberField label="% prospects on other providers" helper="" value={inputs.otherPercent} onChange={v => set("otherPercent", v)} min={0} max={100} suffix="%" />
            {providerSum !== 100 && (
              <p className="text-xs text-destructive font-medium">⚠ Provider percentages must sum to 100% (currently {providerSum}%)</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
