import { useState, useEffect } from "react";
import type { Inputs, PlanningMode, ICPSegment } from "@/lib/types";
import { DEFAULT_INPUTS, DEFAULT_ICP_SEGMENT } from "@/lib/types";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { ChevronDown, ChevronRight, Sparkles, Loader2, DollarSign, Target, TrendingUp, List, X, Plus, RefreshCw, Pencil, Check } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface Props {
  inputs: Inputs;
  onChange: (inputs: Inputs) => void;
}

const MODES: { key: PlanningMode; label: string; desc: string; icon: React.ElementType }[] = [
  { key: "budget", label: "Budget", desc: "I know what I can spend", icon: DollarSign },
  { key: "meetings", label: "Meetings", desc: "I know how many meetings I need", icon: Target },
  { key: "revenue", label: "Revenue", desc: "I know my revenue target", icon: TrendingUp },
  { key: "list", label: "Leads", desc: "I know my list size", icon: List },
];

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
  const [local, setLocal] = useState<string>(String(value));

  useEffect(() => {
    if (local === "" ) return;
    if (Number(local) !== value) setLocal(String(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let raw = e.target.value;
    if (raw === "") {
      setLocal("");
      onChange(min ?? 0);
      return;
    }
    // strip leading zeros (but keep "0" or "0.x")
    if (/^0\d/.test(raw)) raw = raw.replace(/^0+/, "");
    setLocal(raw);
    const n = Number(raw);
    if (!Number.isNaN(n)) onChange(n);
  };

  const handleBlur = () => {
    if (local === "" || Number.isNaN(Number(local))) {
      const fallback = min ?? 0;
      setLocal(String(fallback));
      onChange(fallback);
    }
  };

  return (
    <Field label={label} helper={helper}>
      <div className="relative">
        {prefix && <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-sidebar-foreground/60">{prefix}</span>}
        <Input
          type="number"
          value={local}
          onChange={handleChange}
          onBlur={handleBlur}
          min={min}
          max={max}
          className={`bg-sidebar-accent border-sidebar-border text-sidebar-foreground ${prefix ? "pl-7" : ""} ${suffix ? "pr-8" : ""}`}
        />
        {suffix && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-sidebar-foreground/60">{suffix}</span>}
      </div>
    </Field>
  );
}

function TagInput({ tags, onChange }: { tags: string[]; onChange: (tags: string[]) => void }) {
  const [input, setInput] = useState("");

  const addTag = () => {
    const trimmed = input.trim();
    if (trimmed && !tags.includes(trimmed)) {
      onChange([...tags, trimmed]);
      setInput("");
    }
  };

  return (
    <div>
      <div className="flex flex-wrap gap-1.5 mb-1.5">
        {tags.map((tag, i) => (
          <span key={i} className="inline-flex items-center gap-1 bg-sidebar-primary/15 text-sidebar-primary text-xs px-2 py-0.5 rounded-full">
            {tag}
            <button onClick={() => onChange(tags.filter((_, j) => j !== i))} className="hover:text-destructive">
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}
      </div>
      <div className="flex gap-1">
        <Input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addTag(); } }}
          placeholder="Add title keyword..."
          className="bg-sidebar border-sidebar-border text-sidebar-foreground text-xs h-7"
        />
        <Button size="sm" variant="ghost" onClick={addTag} className="h-7 px-2">
          <Plus className="w-3 h-3" />
        </Button>
      </div>
    </div>
  );
}

function SegmentCard({
  segment,
  isActive,
  onSelect,
  onUpdate,
  onRemove,
  canRemove,
}: {
  segment: ICPSegment;
  isActive: boolean;
  onSelect: () => void;
  onUpdate: (seg: ICPSegment) => void;
  onRemove: () => void;
  canRemove: boolean;
}) {
  const [editing, setEditing] = useState(false);

  return (
    <div
      className={`rounded-lg border p-3 cursor-pointer transition-all ${
        isActive
          ? "bg-sidebar-primary/10 border-sidebar-primary"
          : "bg-sidebar-accent border-sidebar-border hover:border-sidebar-foreground/40"
      }`}
      onClick={() => !editing && onSelect()}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-1">
            <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${
              segment.type === "B2B" ? "bg-primary/20 text-primary" : "bg-accent text-accent-foreground"
            }`}>
              {segment.type}
            </span>
            {isActive && <span className="text-[10px] text-sidebar-primary font-semibold">Active</span>}
          </div>
          {editing ? (
            <Input
              value={segment.name}
              onChange={e => onUpdate({ ...segment, name: e.target.value })}
              className="bg-sidebar border-sidebar-border text-sidebar-foreground text-xs h-7 mb-1"
              onClick={e => e.stopPropagation()}
            />
          ) : (
            <p className="text-xs font-semibold text-sidebar-foreground truncate">{segment.name}</p>
          )}
          <p className="text-[10px] text-sidebar-foreground/60 truncate">{segment.industry}</p>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={e => { e.stopPropagation(); setEditing(!editing); }}
            className="p-1 rounded hover:bg-sidebar-border"
          >
            {editing ? <Check className="w-3 h-3 text-success" /> : <Pencil className="w-3 h-3 text-sidebar-foreground/50" />}
          </button>
          {canRemove && (
            <button
              onClick={e => { e.stopPropagation(); onRemove(); }}
              className="p-1 rounded hover:bg-destructive/20"
            >
              <X className="w-3 h-3 text-sidebar-foreground/50 hover:text-destructive" />
            </button>
          )}
        </div>
      </div>

      {editing && (
        <div className="mt-2 space-y-2" onClick={e => e.stopPropagation()}>
          <div>
            <label className="text-[10px] text-sidebar-foreground/60 uppercase">Industry</label>
            <Input
              value={segment.industry}
              onChange={e => onUpdate({ ...segment, industry: e.target.value })}
              className="bg-sidebar border-sidebar-border text-sidebar-foreground text-xs h-7"
            />
          </div>
          <div>
            <label className="text-[10px] text-sidebar-foreground/60 uppercase">Company Size</label>
            <Select value={segment.companySize} onValueChange={v => onUpdate({ ...segment, companySize: v as any })}>
              <SelectTrigger className="bg-sidebar border-sidebar-border text-sidebar-foreground text-xs h-7">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {["1-50", "51-500", "501-5000", "5000+"].map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-[10px] text-sidebar-foreground/60 uppercase">Geography</label>
            <Select value={segment.geography} onValueChange={v => onUpdate({ ...segment, geography: v as any })}>
              <SelectTrigger className="bg-sidebar border-sidebar-border text-sidebar-foreground text-xs h-7">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {["US only", "North America", "English-speaking markets", "Europe", "Global"].map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-[10px] text-sidebar-foreground/60 uppercase">Seniority</label>
            <Select value={segment.seniority} onValueChange={v => onUpdate({ ...segment, seniority: v as any })}>
              <SelectTrigger className="bg-sidebar border-sidebar-border text-sidebar-foreground text-xs h-7">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {["C-Suite/Executive", "VP/SVP", "Director", "Manager", "Mixed/All levels"].map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-[10px] text-sidebar-foreground/60 uppercase">Estimated TAM</label>
            <Input
              type="number"
              value={segment.estimatedTAM}
              onChange={e => onUpdate({ ...segment, estimatedTAM: Number(e.target.value) })}
              className="bg-sidebar border-sidebar-border text-sidebar-foreground text-xs h-7"
            />
          </div>
          <div>
            <label className="text-[10px] text-sidebar-foreground/60 uppercase">Title Keywords</label>
            <TagInput tags={segment.titleKeywords} onChange={titleKeywords => onUpdate({ ...segment, titleKeywords })} />
          </div>
        </div>
      )}

      {!editing && segment.titleKeywords.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-2">
          {segment.titleKeywords.slice(0, 4).map((kw, i) => (
            <span key={i} className="text-[10px] bg-sidebar-primary/10 text-sidebar-primary px-1.5 py-0.5 rounded-full">{kw}</span>
          ))}
          {segment.titleKeywords.length > 4 && (
            <span className="text-[10px] text-sidebar-foreground/50">+{segment.titleKeywords.length - 4} more</span>
          )}
        </div>
      )}

      {!editing && segment.estimatedTAM > 0 && (
        <p className="text-[10px] text-sidebar-foreground/50 mt-1">TAM: {segment.estimatedTAM.toLocaleString()} {segment.type === "B2B" ? "companies" : "individuals"}</p>
      )}
    </div>
  );
}

export default function InputSidebar({ inputs, onChange }: Props) {
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [bizDescription, setBizDescription] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const { toast } = useToast();

  const set = <K extends keyof Inputs>(key: K, value: Inputs[K]) => onChange({ ...inputs, [key]: value });

  const updateSegment = (index: number, segment: ICPSegment) => {
    const segs = [...inputs.icpSegments];
    segs[index] = segment;
    onChange({ ...inputs, icpSegments: segs });
  };

  const removeSegment = (index: number) => {
    const segs = inputs.icpSegments.filter((_, i) => i !== index);
    const activeIdx = inputs.activeSegmentIndex >= segs.length ? Math.max(0, segs.length - 1) : inputs.activeSegmentIndex;
    onChange({ ...inputs, icpSegments: segs, activeSegmentIndex: activeIdx });
  };

  const addManualSegment = () => {
    onChange({
      ...inputs,
      icpSegments: [...inputs.icpSegments, { ...DEFAULT_ICP_SEGMENT, name: `Segment ${inputs.icpSegments.length + 1}` }],
      activeSegmentIndex: inputs.icpSegments.length,
    });
  };

  const handleAiSuggest = async () => {
    if (!websiteUrl && !bizDescription) {
      toast({ title: "Please provide a website URL or business description", variant: "destructive" });
      return;
    }
    setAiLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("suggest-icp", {
        body: { websiteUrl, businessDescription: bizDescription },
      });
      if (error) throw error;
      if (data?.segments && data.segments.length > 0) {
        onChange({
          ...inputs,
          icpSegments: data.segments,
          activeSegmentIndex: 0,
        });
        toast({ title: `${data.segments.length} ICP segment${data.segments.length > 1 ? "s" : ""} identified!` });
      } else {
        toast({ title: "No segments returned. Try a more detailed description.", variant: "destructive" });
      }
    } catch (e: any) {
      console.error(e);
      toast({ title: "Could not analyze. Try again or add segments manually.", variant: "destructive" });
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

      {/* Mode Selector */}
      <div className="p-4 border-b border-sidebar-border">
        <label className="input-label mb-2 block">Planning Mode</label>
        <div className="grid grid-cols-2 gap-2">
          {MODES.map(m => {
            const active = inputs.mode === m.key;
            const Icon = m.icon;
            return (
              <button
                key={m.key}
                onClick={() => set("mode", m.key)}
                className={`flex flex-col items-start gap-0.5 rounded-lg p-2.5 text-left text-xs transition-all border ${
                  active
                    ? "bg-sidebar-primary/10 border-sidebar-primary text-sidebar-primary"
                    : "bg-sidebar-accent border-sidebar-border text-sidebar-foreground/70 hover:border-sidebar-foreground/40"
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <Icon className="w-3.5 h-3.5" />
                  <span className="font-semibold">{m.label}</span>
                </div>
                <span className="text-[10px] opacity-70 leading-tight">{m.desc}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Mode-Specific Primary Input */}
      <div className="sidebar-section">
        <h2 className="text-sm font-semibold text-sidebar-primary mb-3 uppercase tracking-wider">
          {inputs.mode === "budget" && "Budget & Profile"}
          {inputs.mode === "meetings" && "Meeting Goal & Profile"}
          {inputs.mode === "revenue" && "Revenue Target & Profile"}
          {inputs.mode === "list" && "List Size & Profile"}
        </h2>

        {inputs.mode === "budget" && (
          <NumberField label="Monthly budget ceiling" helper="Total monthly spend for domains, mailboxes, warmup." value={inputs.budget} onChange={v => set("budget", v)} min={0} prefix="$" />
        )}

        {inputs.mode === "meetings" && (
          <NumberField label="Target meetings per month" helper="How many meetings do you need to book each month?" value={inputs.meetingGoal} onChange={v => set("meetingGoal", v)} min={1} />
        )}

        {inputs.mode === "revenue" && (
          <>
            <NumberField label="Annual revenue target" helper="How much revenue do you want to generate this year?" value={inputs.revenueTarget} onChange={v => set("revenueTarget", v)} min={0} prefix="$" />
            <NumberField label="Average deal size" helper="Average revenue per closed deal." value={inputs.averageDealSize} onChange={v => set("averageDealSize", v)} min={1} prefix="$" />
            <NumberField label="Close rate (meeting → deal)" helper="What % of meetings convert to closed deals?" value={inputs.closeRate} onChange={v => set("closeRate", v)} min={1} max={100} suffix="%" />
          </>
        )}

        {inputs.mode === "list" && (
          <>
            <NumberField label="Total contacts in your list" helper="How many verified contacts do you have?" value={inputs.totalContacts} onChange={v => set("totalContacts", v)} min={1} />
            <NumberField label="Campaign duration (months)" helper="How long do you want this list to last?" value={inputs.campaignDuration} onChange={v => set("campaignDuration", v)} min={1} max={36} />
          </>
        )}

        <SelectField label="Cold outreach experience" helper="Your level of experience with cold email." value={inputs.experience} options={["Beginner", "Intermediate", "Advanced"]} onChange={v => set("experience", v as any)} />
        <SelectField label="Company stage" helper="Your company's current stage." value={inputs.companyStage} options={["Pre-revenue", "Early-stage", "Growth", "Established"]} onChange={v => set("companyStage", v as any)} />
        <SelectField label="Current number of clients" helper="Affects credibility and social proof." value={inputs.clientCount} options={["0", "1-10", "11-50", "50+"]} onChange={v => set("clientCount", v as any)} />
        <SelectField label="Found product-market fit?" helper="Repeatable demand and strong retention?" value={inputs.pmf} options={["Yes", "No", "Not sure"]} onChange={v => set("pmf", v as any)} />
        <SelectField label="Have strong messaging?" helper="Clear value prop you've tested?" value={inputs.messaging} options={["Yes", "No", "Not sure"]} onChange={v => set("messaging", v as any)} />

        <div className="mb-4">
          <label className="input-label mb-2 block">Forecast scenario</label>
          <div className="grid grid-cols-3 gap-1.5">
            {(["conservative", "moderate", "optimistic"] as const).map(s => {
              const active = inputs.scenario === s;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => set("scenario", s)}
                  className={`rounded-md py-2 px-1 text-[11px] font-semibold capitalize transition-all border ${
                    active
                      ? "bg-sidebar-primary/15 border-sidebar-primary text-sidebar-primary"
                      : "bg-sidebar-accent border-sidebar-border text-sidebar-foreground/70 hover:border-sidebar-foreground/40"
                  }`}
                >
                  {s}
                </button>
              );
            })}
          </div>
          <span className="input-helper">How aggressively to project conversion rates.</span>
        </div>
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
            {aiLoading ? <><Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> Analyzing...</> : <><Sparkles className="w-3.5 h-3.5 mr-1.5" /> Analyze & Build ICP</>}
          </Button>
        </div>

        {/* Segment Cards */}
        <div className="space-y-2 mb-3">
          {inputs.icpSegments.map((seg, i) => (
            <SegmentCard
              key={i}
              segment={seg}
              isActive={i === inputs.activeSegmentIndex}
              onSelect={() => onChange({ ...inputs, activeSegmentIndex: i })}
              onUpdate={updated => updateSegment(i, updated)}
              onRemove={() => removeSegment(i)}
              canRemove={inputs.icpSegments.length > 1}
            />
          ))}
        </div>

        <div className="flex gap-2 text-secondary-foreground">
          <Button
            onClick={addManualSegment}
            size="sm"
            variant="outline"
            className="flex-1 text-xs border-sidebar-border text-sidebar"
          >
            <Plus className="w-3 h-3 mr-1" /> Add Segment
          </Button>
          {inputs.icpSegments.length > 0 && inputs.icpSegments[0].name !== DEFAULT_ICP_SEGMENT.name && (
            <Button
              onClick={handleAiSuggest}
              size="sm"
              variant="outline"
              disabled={aiLoading}
              className="text-xs border-sidebar-border text-sidebar"
            >
              <RefreshCw className={`w-3 h-3 mr-1 ${aiLoading ? "animate-spin" : ""}`} /> Regenerate
            </Button>
          )}
        </div>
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
          </div>
        )}
      </div>
    </div>
  );
}
