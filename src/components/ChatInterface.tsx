import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Send, Loader2, ArrowRight, RotateCcw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { ChatMessage, StrategyResult } from "@/hooks/useMarketingAgent";

interface Props {
  messages: ChatMessage[];
  isLoading: boolean;
  strategyResult: StrategyResult | null;
  onSendMessage: (message: string) => void;
  onReset: () => void;
}

const STARTER_PROMPTS = [
  "I'm building a SaaS startup and need help planning my cold email outreach",
  "I want to hit $1M ARR this year — how should I structure my email strategy?",
  "We have 10K newsletter subscribers but no outbound — should we start cold email?",
  "I'm doing cold email but want to add a newsletter to nurture leads who don't convert",
];

export default function ChatInterface({
  messages,
  isLoading,
  strategyResult,
  onSendMessage,
  onReset,
}: Props) {
  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    onSendMessage(trimmed);
    setInput("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleViewResults = () => {
    if (!strategyResult) return;
    navigate("/results", {
      state: {
        inputs: strategyResult.inputs,
        enabledChannels: strategyResult.enabledChannels,
        channelAttribution: strategyResult.channelAttribution,
      },
    });
  };

  return (
    <div className="flex flex-col h-full max-w-3xl mx-auto">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-4">
        {messages.length === 0 && (
          <div className="text-center py-12">
            <div className="inline-flex items-center gap-2 bg-primary/10 text-primary text-xs font-semibold px-3 py-1.5 rounded-full mb-4">
              <Sparkles className="w-3.5 h-3.5" />
              AI Marketing Strategist
            </div>
            <h2 className="text-2xl font-bold text-foreground mb-3">
              Let's build your marketing strategy
            </h2>
            <p className="text-muted-foreground text-sm max-w-md mx-auto mb-8">
              I'm a marketing strategist with experience building go-to-market
              plans for companies of all sizes. Tell me about your business and
              goals, and I'll help you create a data-driven plan.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-w-lg mx-auto">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  onClick={() => onSendMessage(prompt)}
                  className="text-left text-xs bg-card border rounded-xl px-4 py-3 text-muted-foreground hover:border-primary/30 hover:bg-muted/30 transition-all leading-relaxed"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <div
            key={i}
            className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                msg.role === "user"
                  ? "bg-primary text-primary-foreground"
                  : "bg-card border text-foreground"
              }`}
            >
              <MessageContent content={msg.content} />
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-card border rounded-2xl px-4 py-3">
              <div className="flex items-center gap-2 text-muted-foreground text-sm">
                <Loader2 className="w-4 h-4 animate-spin" />
                Thinking...
              </div>
            </div>
          </div>
        )}

        {strategyResult && (
          <div className="bg-primary/5 border border-primary/20 rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary" />
              <span className="text-sm font-semibold text-primary">
                Strategy Ready
              </span>
            </div>
            {strategyResult.strategicNotes && (
              <p className="text-sm text-foreground leading-relaxed">
                {strategyResult.strategicNotes}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              {strategyResult.enabledChannels.map((ch) => (
                <span
                  key={ch}
                  className="text-xs bg-primary/10 text-primary px-2.5 py-1 rounded-full"
                >
                  {ch.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase())}
                </span>
              ))}
            </div>
            <div className="flex gap-2 pt-1">
              <Button onClick={handleViewResults} className="gap-2">
                View Full Results <ArrowRight className="w-4 h-4" />
              </Button>
              <Button variant="outline" size="sm" onClick={onReset} className="gap-1">
                <RotateCcw className="w-3.5 h-3.5" /> Start Over
              </Button>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="border-t bg-background px-4 py-3">
        <form onSubmit={handleSubmit} className="flex items-end gap-2">
          <Textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              messages.length === 0
                ? "Tell me about your company and marketing goals..."
                : "Type your response..."
            }
            rows={1}
            className="resize-none min-h-[44px] max-h-32 bg-card border-border text-foreground"
            disabled={isLoading}
          />
          <Button
            type="submit"
            size="icon"
            disabled={!input.trim() || isLoading}
            className="h-11 w-11 flex-shrink-0"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </Button>
        </form>
      </div>
    </div>
  );
}

function MessageContent({ content }: { content: string }) {
  const paragraphs = content.split("\n\n");
  if (paragraphs.length <= 1) {
    return <span className="whitespace-pre-wrap">{content}</span>;
  }
  return (
    <div className="space-y-2">
      {paragraphs.map((p, i) => (
        <p key={i} className="whitespace-pre-wrap">
          {p}
        </p>
      ))}
    </div>
  );
}
