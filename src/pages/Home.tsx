import { useState } from "react";
import { useNavigate } from "react-router-dom";
import type { Inputs, PlanningMode, ICPSegment, ChannelType, ChannelAttribution } from "@/lib/types";
import { DEFAULT_ICP_SEGMENT, CHANNEL_LABELS } from "@/lib/types";
import { getDefaultAttribution } from "@/lib/channelDefaults";
import { CHANNEL_METADATA } from "@/lib/channelDefaults";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import {
  ArrowRight, DollarSign, Target, TrendingUp, List, Zap, BarChart3,
  Sparkles, Loader2, X, Plus, RefreshCw, Pencil, Check, ChevronDown, ChevronRight, Settings2, Users,
  Mail, Inbox, Percent, Megaphone
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useMarketingAgent } from "@/hooks/useMarketingAgent";
import ChatInterface from "@/components/ChatInterface";
import { MessageSquare, SlidersHorizontal } from "lucide-react";

const CHANNEL_ICONS: Record<ChannelType, React.ElementType> = {
  cold_email: Mail,
  email_marketing: Inbox,
};

const ALL_CHANNELS: ChannelType[] = [
  "cold_email",
  "email_marketing",
];

/* ── Types for the form (nullable versions) ── */
interface FormState {
  mode: PlanningMode | "";
  scenario: "" | "conservative" | "moderate" | "optimistic";
  budget: string;
  experience: string;
  companyStage: string;
  clientCount: string;
  pmf: string;
  messaging: string;
  icpSegments: ICPSegment[];
  activeSegmentIndex: number;
  attritionRate: string;
  sequenceSteps: string;
  meetingGoal: string;
  revenueTarget: string;
  averageDealSize: string;
  closeRate: string;
  totalContacts: string;
  campaignDuration: string;
  enabledChannels: ChannelType[];
  channelAttribution: ChannelAttribution[];
}

const EMPTY_FORM: FormState = {
  mode: "",
  scenario: "",
  budget: "",
  experience: "",
  companyStage: "",
  clientCount: "",
  pmf: "",
  messaging: "",
  icpSegments: [{ ...DEFAULT_ICP_SEGMENT, name: "", industry: "", titleKeywords: [], estimatedTAM: 0, reasoning: "" }],
  activeSegmentIndex: 0,
  attritionRate: "",
  sequenceSteps: "",
  meetingGoal: "",
  revenueTarget: "",
  averageDealSize: "",
  closeRate: "",
  totalContacts: "",
  campaignDuration: "",
  enabledChannels: [],
  channelAttribution: [],
};

const MODES: { key: PlanningMode; label: string; desc: string; icon: React.ElementType }[] = [
  { key: "budget", label: "Budget", desc: "I know what I can spend", icon: DollarSign },
  { key: "meetings", label: "Meetings", desc: "I know how many meetings I need", icon: Target },
  { key: "revenue", label: "Revenue", desc: "I know my revenue target", icon: TrendingUp },
  { key: "list", label: "Leads", desc: "I know my list size", icon: List },
];

/* ── Validation ── */
function isFormComplete(f: FormState): boolean {
  if (!f.mode) return false;
  if (!f.scenario) return false;
  if (!f.experience || !f.companyStage || !f.clientCount || !f.pmf || !f.messaging) return false;

  // Mode-specific
  if (f.mode === "budget" && !f.budget) return false;
  if (f.mode === "meetings" && !f.meetingGoal) return false;
  if (f.mode === "revenue" && (!f.revenueTarget || !f.averageDealSize || !f.closeRate)) return false;
  if (f.mode === "list" && !f.totalContacts) return false;

  // At least one segment with a name
  if (f.icpSegments.length === 0 || !f.icpSegments[0].name.trim()) return false;

  return true;
}

function formToInputs(f: FormState): Inputs {
  return {
    mode: f.mode as PlanningMode,
    scenario: (f.scenario || "moderate") as any,
    budget: Number(f.budget) || 0,
    experience: f.experience as any,
    companyStage: f.companyStage as any,
    clientCount: f.clientCount as any,
    pmf: f.pmf as any,
    messaging: f.messaging as any,
    icpSegments: f.icpSegments,
    activeSegmentIndex: f.activeSegmentIndex,
    attritionRate: Number(f.attritionRate) || 8,
    sequenceSteps: Number(f.sequenceSteps) || 5,
    enrichmentCost: 0,
    dialerCost: 0,
    meetingGoal: Number(f.meetingGoal) || 8,
    revenueTarget: Number(f.revenueTarget) || 0,
    averageDealSize: Number(f.averageDealSize) || 1,
    closeRate: Number(f.closeRate) || 25,
    totalContacts: Number(f.totalContacts) || 1,
    campaignDuration: Number(f.campaignDuration) || 6,
  };
}

/* ── Light-themed field helpers ── */
function Field({ label, helper, children }: { label: string; helper: string; children: React.ReactNode }) {
  return (
    <div className="mb-4">
      <label className="text-sm font-medium text-foreground mb-1.5 block">{label}</label>
      {children}
      <span className="text-xs mt-1 block text-muted-foreground">{helper}</span>
    </div>
  );
}

function SelectField({ label, helper, value, options, onChange, placeholder }: { label: string; helper: string; value: string; options: string[]; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <Field label={label} helper={helper}>
      <Select value={value || undefined} onValueChange={onChange}>
        <SelectTrigger className={`bg-background border-border ${value ? "text-foreground" : "text-muted-foreground"}`}>
          <SelectValue placeholder={placeholder || "Select..."} />
        </SelectTrigger>
        <SelectContent>
          {options.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
        </SelectContent>
      </Select>
    </Field>
  );
}

function NumberField({ label, helper, value, onChange, min, max, prefix, suffix, placeholder }: { label: string; helper: string; value: string; onChange: (v: string) => void; min?: number; max?: number; prefix?: string; suffix?: string; placeholder?: string }) {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (raw === "" || raw === "-") { onChange(raw); return; }
    const num = parseFloat(raw);
    if (!isNaN(num)) onChange(String(num));
  };
  return (
    <Field label={label} helper={helper}>
      <div className="relative">
        {prefix && <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">{prefix}</span>}
        <Input
          type="number"
          value={value}
          onChange={handleChange}
          min={min}
          max={max}
          placeholder={placeholder || ""}
          className={`bg-background border-border text-foreground ${prefix ? "pl-7" : ""} ${suffix ? "pr-8" : ""}`}
        />
        {suffix && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">{suffix}</span>}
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
          <span key={i} className="inline-flex items-center gap-1 bg-primary/10 text-primary text-xs px-2 py-0.5 rounded-full">
            {tag}
            <button onClick={() => onChange(tags.filter((_, j) => j !== i))} className="hover:text-destructive"><X className="w-3 h-3" /></button>
          </span>
        ))}
      </div>
      <div className="flex gap-1">
        <Input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addTag(); } }}
          placeholder="Add title keyword..."
          className="bg-background border-border text-foreground text-xs h-7"
        />
        <Button size="sm" variant="ghost" onClick={addTag} className="h-7 px-2"><Plus className="w-3 h-3" /></Button>
      </div>
    </div>
  );
}

function SegmentCard({ segment, isActive, onSelect, onUpdate, onRemove, canRemove }: {
  segment: ICPSegment; isActive: boolean; onSelect: () => void; onUpdate: (seg: ICPSegment) => void; onRemove: () => void; canRemove: boolean;
}) {
  const [editing, setEditing] = useState(false);
  return (
    <div
      className={`rounded-xl border p-4 cursor-pointer transition-all ${
        isActive ? "bg-primary/5 border-primary shadow-sm" : "bg-card border-border hover:border-primary/30"
      }`}
      onClick={() => !editing && onSelect()}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-1">
            <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${
              segment.type === "B2B" ? "bg-primary/15 text-primary" : "bg-accent text-accent-foreground"
            }`}>{segment.type}</span>
            {isActive && <span className="text-[10px] text-primary font-semibold">Active</span>}
          </div>
          {editing ? (
            <Input value={segment.name} onChange={e => onUpdate({ ...segment, name: e.target.value })}
              placeholder="e.g. Enterprise SaaS" className="bg-background border-border text-foreground text-xs h-7 mb-1" onClick={e => e.stopPropagation()} />
          ) : (
            <p className="text-sm font-semibold text-foreground truncate">{segment.name || <span className="text-muted-foreground italic">Unnamed segment</span>}</p>
          )}
          <p className="text-xs text-muted-foreground truncate">{segment.industry || "No industry set"}</p>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={e => { e.stopPropagation(); setEditing(!editing); }} className="p-1 rounded hover:bg-muted">
            {editing ? <Check className="w-3 h-3 text-primary" /> : <Pencil className="w-3 h-3 text-muted-foreground" />}
          </button>
          {canRemove && (
            <button onClick={e => { e.stopPropagation(); onRemove(); }} className="p-1 rounded hover:bg-destructive/10">
              <X className="w-3 h-3 text-muted-foreground hover:text-destructive" />
            </button>
          )}
        </div>
      </div>

      {editing && (
        <div className="mt-3 space-y-2" onClick={e => e.stopPropagation()}>
          <div>
            <label className="text-[10px] text-muted-foreground uppercase">Segment Name</label>
            <Input value={segment.name} onChange={e => onUpdate({ ...segment, name: e.target.value })}
              placeholder="e.g. Mid-market SaaS" className="bg-background border-border text-foreground text-xs h-7" />
          </div>
          <div>
            <label className="text-[10px] text-muted-foreground uppercase">Industry</label>
            <Input value={segment.industry} onChange={e => onUpdate({ ...segment, industry: e.target.value })}
              placeholder="e.g. Technology/Software" className="bg-background border-border text-foreground text-xs h-7" />
          </div>
          <div>
            <label className="text-[10px] text-muted-foreground uppercase">Company Size</label>
            <Select value={segment.companySize} onValueChange={v => onUpdate({ ...segment, companySize: v as any })}>
              <SelectTrigger className="bg-background border-border text-foreground text-xs h-7"><SelectValue /></SelectTrigger>
              <SelectContent>{["1-50", "51-500", "501-5000", "5000+"].map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-[10px] text-muted-foreground uppercase">Geography</label>
            <Select value={segment.geography} onValueChange={v => onUpdate({ ...segment, geography: v as any })}>
              <SelectTrigger className="bg-background border-border text-foreground text-xs h-7"><SelectValue /></SelectTrigger>
              <SelectContent>{["US only", "North America", "English-speaking markets", "Europe", "Global"].map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-[10px] text-muted-foreground uppercase">Seniority</label>
            <Select value={segment.seniority} onValueChange={v => onUpdate({ ...segment, seniority: v as any })}>
              <SelectTrigger className="bg-background border-border text-foreground text-xs h-7"><SelectValue /></SelectTrigger>
              <SelectContent>{["C-Suite/Executive", "VP/SVP", "Director", "Manager", "Mixed/All levels"].map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-[10px] text-muted-foreground uppercase">Estimated TAM</label>
            <Input type="number" value={segment.estimatedTAM || ""} onChange={e => onUpdate({ ...segment, estimatedTAM: Number(e.target.value) })}
              placeholder="e.g. 5000" className="bg-background border-border text-foreground text-xs h-7" />
          </div>
          <div>
            <label className="text-[10px] text-muted-foreground uppercase">Title Keywords</label>
            <TagInput tags={segment.titleKeywords} onChange={titleKeywords => onUpdate({ ...segment, titleKeywords })} />
          </div>
        </div>
      )}

      {!editing && segment.titleKeywords.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-2">
          {segment.titleKeywords.slice(0, 4).map((kw, i) => (
            <span key={i} className="text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded-full">{kw}</span>
          ))}
          {segment.titleKeywords.length > 4 && <span className="text-[10px] text-muted-foreground">+{segment.titleKeywords.length - 4} more</span>}
        </div>
      )}

      {!editing && (segment.estimatedTAM ?? 0) > 0 && (
        <p className="text-[10px] text-muted-foreground mt-1">TAM: {(segment.estimatedTAM ?? 0).toLocaleString()} {segment.type === "B2B" ? "companies" : "individuals"}</p>
      )}
    </div>
  );
}

/* ── Section wrapper ── */
function Section({ icon: Icon, title, children, step }: { icon: React.ElementType; title: string; children: React.ReactNode; step: number }) {
  return (
    <div className="bg-card rounded-2xl border shadow-sm p-6 md:p-8">
      <div className="flex items-center gap-3 mb-6">
        <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary text-sm font-bold">{step}</div>
        <div className="flex items-center gap-2">
          <Icon className="w-5 h-5 text-primary" />
          <h2 className="text-lg font-semibold text-foreground">{title}</h2>
        </div>
      </div>
      {children}
    </div>
  );
}

/* ── Main Home Page ── */
type ViewMode = "chat" | "form";

export default function Home() {
  const [viewMode, setViewMode] = useState<ViewMode>("chat");
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [bizDescription, setBizDescription] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [icpGenerated, setIcpGenerated] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  const agent = useMarketingAgent();

  const complete = isFormComplete(form);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm(prev => ({ ...prev, [key]: value }));

  const updateSegment = (index: number, segment: ICPSegment) => {
    const segs = [...form.icpSegments];
    segs[index] = segment;
    setForm(prev => ({ ...prev, icpSegments: segs }));
  };

  const removeSegment = (index: number) => {
    const segs = form.icpSegments.filter((_, i) => i !== index);
    const activeIdx = form.activeSegmentIndex >= segs.length ? Math.max(0, segs.length - 1) : form.activeSegmentIndex;
    setForm(prev => ({ ...prev, icpSegments: segs, activeSegmentIndex: activeIdx }));
  };

  const addManualSegment = () => {
    setForm(prev => ({
      ...prev,
      icpSegments: [...prev.icpSegments, { ...DEFAULT_ICP_SEGMENT, name: "", industry: "", titleKeywords: [], estimatedTAM: 0, reasoning: "" }],
      activeSegmentIndex: prev.icpSegments.length,
    }));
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
        setForm(prev => ({ ...prev, icpSegments: data.segments, activeSegmentIndex: 0 }));
        setIcpGenerated(true);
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

  const toggleChannel = (ch: ChannelType) => {
    setForm(prev => {
      const wasEnabled = prev.enabledChannels.includes(ch);
      const updated = wasEnabled
        ? prev.enabledChannels.filter(c => c !== ch)
        : [...prev.enabledChannels, ch];
      if (updated.length === 0) return prev;
      const stage = (prev.companyStage || "Early-stage") as any;
      return { ...prev, enabledChannels: updated, channelAttribution: getDefaultAttribution(stage, updated) };
    });
  };

  const updateAttribution = (channelType: ChannelType, percent: number) => {
    setForm(prev => ({
      ...prev,
      channelAttribution: prev.channelAttribution.map(a =>
        a.channelType === channelType ? { ...a, pipelinePercent: percent } : a
      ),
    }));
  };

  const useRecommendedSplit = () => {
    const stage = (form.companyStage || "Early-stage") as any;
    setForm(prev => ({ ...prev, channelAttribution: getDefaultAttribution(stage, prev.enabledChannels) }));
  };

  const handleViewResults = () => {
    if (!complete) return;
    navigate("/results", {
      state: {
        inputs: formToInputs(form),
        enabledChannels: form.enabledChannels,
        channelAttribution: form.channelAttribution,
      },
    });
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Hero */}
      <div className="relative overflow-hidden border-b">
        <div className="absolute inset-0 bg-[linear-gradient(135deg,hsl(217,91%,50%),hsl(230,80%,60%))] opacity-[0.04]" />
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-[radial-gradient(circle,hsl(217,91%,50%)_0%,transparent_70%)] opacity-[0.06] -translate-y-1/2 translate-x-1/4" />
        <div className="relative max-w-3xl mx-auto px-6 pt-14 pb-8 text-center">
          <div className="inline-flex items-center gap-2 bg-primary/10 text-primary text-xs font-semibold px-3 py-1.5 rounded-full mb-5">
            <Zap className="w-3.5 h-3.5" />
            Marketing Strategy Planner
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold text-foreground tracking-tight mb-4 leading-tight">
            Plan your marketing<br />strategy with confidence
          </h1>
          <p className="text-muted-foreground text-base md:text-lg max-w-lg mx-auto leading-relaxed">
            Plan your cold email outbound and email marketing campaigns with realistic, formula-driven ROI projections.
          </p>

          {/* View mode toggle */}
          <div className="flex justify-center mt-7">
            <div className="inline-flex bg-muted rounded-lg p-1 gap-1">
              <button
                onClick={() => setViewMode("chat")}
                className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${
                  viewMode === "chat"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <MessageSquare className="w-4 h-4" />
                AI Strategist
              </button>
              <button
                onClick={() => setViewMode("form")}
                className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${
                  viewMode === "form"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <SlidersHorizontal className="w-4 h-4" />
                Manual Setup
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Chat mode */}
      {viewMode === "chat" && (
        <div className="flex-1 flex flex-col">
          <ChatInterface
            messages={agent.messages}
            isLoading={agent.isLoading}
            strategyResult={agent.strategyResult}
            onSendMessage={agent.sendMessage}
            onReset={agent.reset}
          />
        </div>
      )}

      {/* Form mode */}
      {viewMode === "form" && (
      <>
      <div className="max-w-2xl mx-auto px-4 py-10 space-y-6 pb-32">

        {/* 1: Planning Mode */}
        <Section icon={Target} title="Planning Mode" step={1}>
          <div className="grid grid-cols-2 gap-3">
            {MODES.map(m => {
              const active = form.mode === m.key;
              const Icon = m.icon;
              return (
                <button
                  key={m.key}
                  onClick={() => set("mode", m.key)}
                  className={`flex flex-col items-start gap-1 rounded-xl p-4 text-left text-sm transition-all border ${
                    active
                      ? "bg-primary/5 border-primary text-primary shadow-sm"
                      : "bg-background border-border text-muted-foreground hover:border-primary/30 hover:bg-muted/30"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Icon className="w-4 h-4" />
                    <span className="font-semibold">{m.label}</span>
                  </div>
                  <span className="text-xs opacity-70 leading-tight">{m.desc}</span>
                </button>
              );
            })}
          </div>
        </Section>

        {/* 2: Marketing Channels */}
        {form.mode && (
          <Section icon={Megaphone} title="Marketing Channels" step={2}>
            <p className="text-sm text-muted-foreground mb-4">
              Select all channels you're using or plan to use. This ensures your projections account for your full marketing mix.
            </p>
            <div className="grid grid-cols-2 gap-3 mb-6">
              {ALL_CHANNELS.map(ch => {
                const active = form.enabledChannels.includes(ch);
                const Icon = CHANNEL_ICONS[ch];
                const meta = CHANNEL_METADATA[ch];
                return (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => toggleChannel(ch)}
                    className={`flex flex-col items-start gap-1 rounded-xl p-4 text-left text-sm transition-all border ${
                      active
                        ? "bg-primary/5 border-primary text-primary shadow-sm"
                        : "bg-background border-border text-muted-foreground hover:border-primary/30 hover:bg-muted/30"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Icon className="w-4 h-4" />
                      <span className="font-semibold text-xs">{CHANNEL_LABELS[ch]}</span>
                    </div>
                    <span className="text-[10px] opacity-70 leading-tight">{meta.description}</span>
                  </button>
                );
              })}
            </div>

            {form.enabledChannels.length > 1 && (
              <div className="bg-muted/40 rounded-xl p-5 border border-border">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Percent className="w-4 h-4 text-primary" />
                    <span className="text-sm font-semibold text-foreground">Pipeline Attribution</span>
                  </div>
                  <Button size="sm" variant="ghost" onClick={useRecommendedSplit} className="text-xs h-7">
                    <RefreshCw className="w-3 h-3 mr-1" /> Use recommended split
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground mb-4">
                  What percentage of your pipeline will each channel drive? This affects revenue projections.
                </p>
                <div className="space-y-3">
                  {form.channelAttribution
                    .filter(a => a.enabled)
                    .map(attr => {
                      const Icon = CHANNEL_ICONS[attr.channelType];
                      return (
                        <div key={attr.channelType} className="flex items-center gap-3">
                          <Icon className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                          <span className="text-sm text-foreground w-40 truncate">{CHANNEL_LABELS[attr.channelType]}</span>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={attr.pipelinePercent}
                            onChange={e => updateAttribution(attr.channelType, Number(e.target.value))}
                            className="flex-1 h-2 accent-primary"
                          />
                          <span className="text-sm font-semibold text-foreground w-12 text-right">{attr.pipelinePercent}%</span>
                        </div>
                      );
                    })}
                </div>
                {(() => {
                  const total = form.channelAttribution.filter(a => a.enabled).reduce((s, a) => s + a.pipelinePercent, 0);
                  return total !== 100 ? (
                    <p className="text-xs text-amber-600 mt-3">Attribution totals {total}% — should equal 100%</p>
                  ) : null;
                })()}
              </div>
            )}
          </Section>
        )}

        {/* 3: Mode-specific + profile — only show if mode is selected */}
        {form.mode && (
          <Section
            icon={form.mode === "budget" ? DollarSign : form.mode === "meetings" ? Target : form.mode === "revenue" ? TrendingUp : List}
            title={
              form.mode === "budget" ? "Budget & Profile" :
              form.mode === "meetings" ? "Meeting Goal & Profile" :
              form.mode === "revenue" ? "Revenue Target & Profile" :
              "List Size & Profile"
            }
            step={3}
          >
            {form.mode === "budget" && (
              <NumberField label="Monthly budget ceiling" helper="Total monthly spend for domains, mailboxes, warmup." value={form.budget} onChange={v => set("budget", v)} min={0} prefix="$" placeholder="e.g. 500" />
            )}
            {form.mode === "meetings" && (
              <NumberField label="Target meetings per month" helper="How many meetings do you need to book each month?" value={form.meetingGoal} onChange={v => set("meetingGoal", v)} min={1} placeholder="e.g. 8" />
            )}
            {form.mode === "revenue" && (
              <>
                <NumberField label="Annual revenue target" helper="How much revenue do you want to generate this year?" value={form.revenueTarget} onChange={v => set("revenueTarget", v)} min={0} prefix="$" placeholder="e.g. 500000" />
                <NumberField label="Average deal size" helper="Average revenue per closed deal." value={form.averageDealSize} onChange={v => set("averageDealSize", v)} min={1} prefix="$" placeholder="e.g. 25000" />
                <NumberField label="Close rate (meeting → deal)" helper="What % of meetings convert to closed deals?" value={form.closeRate} onChange={v => set("closeRate", v)} min={1} max={100} suffix="%" placeholder="e.g. 25" />
              </>
            )}
            {form.mode === "list" && (
              <NumberField label="Total contacts in your list" helper="Campaign duration is derived from your list size and a sustainable monthly send rate." value={form.totalContacts} onChange={v => set("totalContacts", v)} min={1} placeholder="e.g. 5000" />
            )}

            <div className="border-t pt-5 mt-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6">
                <SelectField label="Cold outreach experience" helper="Your level of experience with cold email." value={form.experience} options={["Beginner", "Intermediate", "Advanced"]} onChange={v => set("experience", v)} placeholder="Select experience..." />
                <SelectField label="Company stage" helper="Your company's current stage." value={form.companyStage} options={["Pre-revenue", "Early-stage", "Growth", "Established"]} onChange={v => set("companyStage", v)} placeholder="Select stage..." />
                <SelectField label="Current number of clients" helper="Affects credibility and social proof." value={form.clientCount} options={["0", "1-10", "11-50", "50+"]} onChange={v => set("clientCount", v)} placeholder="Select..." />
                <SelectField label="Found product-market fit?" helper="Repeatable demand and strong retention?" value={form.pmf} options={["Yes", "No", "Not sure"]} onChange={v => set("pmf", v)} placeholder="Select..." />
              </div>
              <SelectField label="Have strong messaging?" helper="Clear value prop you've tested?" value={form.messaging} options={["Yes", "No", "Not sure"]} onChange={v => set("messaging", v)} placeholder="Select..." />

              <div className="mt-2">
                <label className="text-sm font-medium text-foreground mb-1.5 block">Forecast scenario</label>
                <div className="grid grid-cols-3 gap-2">
                  {([
                    { key: "conservative", label: "Conservative", desc: "Cautious estimates" },
                    { key: "moderate", label: "Moderate", desc: "Realistic baseline" },
                    { key: "optimistic", label: "Optimistic", desc: "Best-case outcome" },
                  ] as const).map(s => {
                    const active = form.scenario === s.key;
                    return (
                      <button
                        key={s.key}
                        type="button"
                        onClick={() => set("scenario", s.key)}
                        className={`flex flex-col items-start gap-0.5 rounded-lg p-3 text-left text-xs transition-all border ${
                          active
                            ? "bg-primary/5 border-primary text-primary shadow-sm"
                            : "bg-background border-border text-muted-foreground hover:border-primary/30 hover:bg-muted/30"
                        }`}
                      >
                        <span className="font-semibold">{s.label}</span>
                        <span className="text-[10px] opacity-70 leading-tight">{s.desc}</span>
                      </button>
                    );
                  })}
                </div>
                <span className="text-xs mt-1 block text-muted-foreground">How aggressively to project conversion rates.</span>
              </div>
            </div>
          </Section>
        )}

        {/* 4: ICP */}
        {form.mode && (
          <Section icon={Users} title="Ideal Customer Profile" step={4}>
            {/* AI Assist */}
            <div className="bg-muted/40 rounded-xl p-5 mb-6 border border-border">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="w-4 h-4 text-primary" />
                <span className="text-sm font-semibold text-primary">AI-Powered ICP Builder</span>
              </div>
              <p className="text-xs text-muted-foreground mb-4">Provide your website URL <strong>and/or</strong> a business description — either one or both.</p>
              <Field label="Website URL" helper="Paste your company website for analysis.">
                <Input placeholder="https://yourcompany.com" value={websiteUrl} onChange={e => setWebsiteUrl(e.target.value)}
                  className="bg-background border-border text-foreground" />
              </Field>
              <Field label="Business description" helper="Describe what you do, who you serve, problems you solve.">
                <Textarea placeholder="We help mid-market SaaS companies reduce churn..."
                  value={bizDescription} onChange={e => setBizDescription(e.target.value)} rows={3}
                  className="bg-background border-border text-foreground" />
              </Field>
              <Button onClick={handleAiSuggest} disabled={aiLoading || (!websiteUrl.trim() && !bizDescription.trim())} className="w-full">
                {aiLoading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Analyzing...</> : <><Sparkles className="w-4 h-4 mr-2" /> Analyze & Build ICP</>}
              </Button>
            </div>

            {/* Segments — only show after AI analysis or manual add */}
            {icpGenerated && (
              <>
                <div className="space-y-3 mb-4">
                  {form.icpSegments.map((seg, i) => (
                    <SegmentCard key={i} segment={seg} isActive={i === form.activeSegmentIndex}
                      onSelect={() => setForm(prev => ({ ...prev, activeSegmentIndex: i }))}
                      onUpdate={updated => updateSegment(i, updated)}
                      onRemove={() => removeSegment(i)}
                      canRemove={form.icpSegments.length > 1} />
                  ))}
                </div>

                <div className="flex gap-2">
                  <Button onClick={addManualSegment} variant="outline" className="flex-1">
                    <Plus className="w-4 h-4 mr-1" /> Add Segment
                  </Button>
                  <Button onClick={handleAiSuggest} variant="outline" disabled={aiLoading}>
                    <RefreshCw className={`w-4 h-4 mr-1 ${aiLoading ? "animate-spin" : ""}`} /> Regenerate
                  </Button>
                </div>
              </>
            )}

            {!icpGenerated && (
              <p className="text-center text-sm text-muted-foreground py-4">
                Use the AI builder above or{" "}
                <button onClick={() => { setIcpGenerated(true); }} className="text-primary underline underline-offset-2 hover:text-primary/80">
                  add segments manually
                </button>
              </p>
            )}
          </Section>
        )}

        {/* 5: Advanced (optional) */}
        {form.mode && (
          <div className="bg-card rounded-2xl border shadow-sm overflow-hidden">
            <button
              onClick={() => setAdvancedOpen(!advancedOpen)}
              className="flex items-center justify-between w-full p-6 md:p-8 text-left"
            >
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary text-sm font-bold">5</div>
                <div className="flex items-center gap-2">
                  <Settings2 className="w-5 h-5 text-primary" />
                  <h2 className="text-lg font-semibold text-foreground">Campaign Settings <span className="text-sm font-normal text-muted-foreground">(optional)</span></h2>
                </div>
              </div>
              {advancedOpen ? <ChevronDown className="w-5 h-5 text-muted-foreground" /> : <ChevronRight className="w-5 h-5 text-muted-foreground" />}
            </button>
            {advancedOpen && (
              <div className="px-6 md:px-8 pb-6 md:pb-8 pt-0">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6">
                  <NumberField label="Bounce/opt-out attrition rate" helper="Contacts that drop off before completing the sequence." value={form.attritionRate} onChange={v => set("attritionRate", v)} min={0} max={100} suffix="%" placeholder="e.g. 8" />
                  <NumberField label="Steps in email sequence" helper="Total emails per prospect. 3-5 is standard." value={form.sequenceSteps} onChange={v => set("sequenceSteps", v)} min={1} max={10} placeholder="e.g. 5" />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Sticky CTA */}
      <div className="fixed bottom-0 inset-x-0 z-50">
        <div className="max-w-2xl mx-auto px-4 pb-5 pt-4 bg-gradient-to-t from-background via-background to-transparent">
          <Button
            onClick={handleViewResults}
            disabled={!complete}
            size="lg"
            className={`w-full h-13 text-base font-semibold gap-2 rounded-xl shadow-lg transition-all ${
              complete
                ? ""
                : "bg-muted text-muted-foreground hover:bg-muted cursor-not-allowed"
            }`}
          >
            View Results <ArrowRight className="w-5 h-5" />
          </Button>
          {!complete && (
            <p className="text-center text-xs text-muted-foreground mt-2">Complete all required fields to continue</p>
          )}
        </div>
      </div>
      </>
      )}
    </div>
  );
}
