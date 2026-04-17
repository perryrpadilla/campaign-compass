import { useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import type {
  Inputs,
  ChannelType,
  ChannelAttribution,
  PlanningMode,
  CompanyStage,
  Experience,
  ClientCount,
  PMFStatus,
  MessagingStrength,
  Scenario,
  ICPSegment,
} from "@/lib/types";
import { DEFAULT_INPUTS, DEFAULT_ICP_SEGMENT } from "@/lib/types";
import { getDefaultAttribution } from "@/lib/channelDefaults";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface ToolCallResult {
  name: string;
  arguments: {
    mode: PlanningMode;
    scenario: Scenario;
    budget?: number;
    experience: Experience;
    companyStage: CompanyStage;
    clientCount: ClientCount;
    pmf: PMFStatus;
    messaging: MessagingStrength;
    meetingGoal?: number;
    revenueTarget?: number;
    averageDealSize?: number;
    closeRate?: number;
    totalContacts?: number;
    icpSegments: ICPSegment[];
    enabledChannels: ChannelType[];
    channelAttribution: {
      channelType: ChannelType;
      enabled: boolean;
      pipelinePercent: number;
    }[];
    strategicNotes: string;
  };
}

export interface StrategyResult {
  inputs: Inputs;
  enabledChannels: ChannelType[];
  channelAttribution: ChannelAttribution[];
  strategicNotes: string;
}

export function useMarketingAgent() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [strategyResult, setStrategyResult] = useState<StrategyResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const sendMessage = useCallback(async (userMessage: string) => {
    setError(null);
    const newUserMsg: ChatMessage = { role: "user", content: userMessage };
    const updatedMessages = [...messages, newUserMsg];
    setMessages(updatedMessages);
    setIsLoading(true);

    try {
      const { data, error: fnError } = await supabase.functions.invoke(
        "marketing-agent",
        {
          body: {
            messages: updatedMessages.map((m) => ({
              role: m.role,
              content: m.content,
            })),
          },
        }
      );

      if (fnError) throw fnError;

      const assistantContent = data.content || "";
      const toolCall = data.toolCall as ToolCallResult | null;

      if (assistantContent) {
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: assistantContent },
        ]);
      }

      if (toolCall?.name === "update_strategy_inputs") {
        const args = toolCall.arguments;

        const segments: ICPSegment[] =
          args.icpSegments?.map((seg: any) => ({
            ...DEFAULT_ICP_SEGMENT,
            name: seg.name || "Default Segment",
            type: seg.type || "B2B",
            industry: seg.industry || "Technology/Software",
            companySize: seg.companySize || "51-500",
            geography: seg.geography || "US only",
            titleKeywords: seg.titleKeywords || [],
            seniority: seg.seniority || "Director",
            reasoning: seg.reasoning || "",
          })) || [DEFAULT_ICP_SEGMENT];

        const inputs: Inputs = {
          ...DEFAULT_INPUTS,
          mode: args.mode,
          scenario: args.scenario || "moderate",
          budget: args.budget || 500,
          experience: args.experience,
          companyStage: args.companyStage,
          clientCount: args.clientCount,
          pmf: args.pmf,
          messaging: args.messaging,
          icpSegments: segments,
          activeSegmentIndex: 0,
          meetingGoal: args.meetingGoal || 8,
          revenueTarget: args.revenueTarget || 0,
          averageDealSize: args.averageDealSize || 25000,
          closeRate: args.closeRate || 25,
          totalContacts: args.totalContacts || 5000,
        };

        const enabledChannels: ChannelType[] = args.enabledChannels || [
          "cold_email",
        ];

        const channelAttribution: ChannelAttribution[] =
          args.channelAttribution?.length > 0
            ? args.channelAttribution
            : getDefaultAttribution(args.companyStage, enabledChannels);

        setStrategyResult({
          inputs,
          enabledChannels,
          channelAttribution,
          strategicNotes: args.strategicNotes || "",
        });
      }
    } catch (e: any) {
      console.error("Marketing agent error:", e);
      const errMsg =
        e?.message || "Something went wrong. Please try again.";
      setError(errMsg);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            "I'm having trouble connecting right now. Could you try again in a moment?",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  }, [messages]);

  const reset = useCallback(() => {
    setMessages([]);
    setStrategyResult(null);
    setError(null);
  }, []);

  return {
    messages,
    isLoading,
    strategyResult,
    error,
    sendMessage,
    reset,
  };
}
