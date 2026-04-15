import { useState } from "react";
import { useNavigate } from "react-router-dom";
import type { Inputs } from "@/lib/types";
import { DEFAULT_INPUTS } from "@/lib/types";
import InputSidebar from "@/components/InputSidebar";
import { Button } from "@/components/ui/button";
import { ArrowRight, BarChart3, Zap, Target } from "lucide-react";

export default function Home() {
  const [inputs, setInputs] = useState<Inputs>(DEFAULT_INPUTS);
  const navigate = useNavigate();

  const handleViewResults = () => {
    navigate("/results", { state: { inputs } });
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Hero header */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(135deg,hsl(217,91%,50%),hsl(230,80%,60%))] opacity-[0.06]" />
        <div className="relative max-w-3xl mx-auto px-6 pt-12 pb-8 text-center">
          <div className="inline-flex items-center gap-2 bg-primary/10 text-primary text-xs font-semibold px-3 py-1.5 rounded-full mb-4">
            <Zap className="w-3.5 h-3.5" />
            Cold Email Campaign Planner
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-foreground tracking-tight mb-3">
            Plan your outbound campaign
          </h1>
          <p className="text-muted-foreground text-base md:text-lg max-w-lg mx-auto">
            Configure your inputs below and get a realistic forecast of meetings, costs, and infrastructure needs.
          </p>

          {/* Feature pills */}
          <div className="flex flex-wrap justify-center gap-3 mt-6">
            {[
              { icon: Target, text: "Funnel projections" },
              { icon: BarChart3, text: "Budget breakdown" },
              { icon: Zap, text: "Infrastructure plan" },
            ].map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-1.5 bg-card border rounded-full px-3 py-1.5 text-xs font-medium text-muted-foreground shadow-sm">
                <Icon className="w-3.5 h-3.5 text-primary" />
                {text}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Form card */}
      <div className="max-w-xl mx-auto px-4 pb-32">
        <div className="bg-sidebar rounded-2xl shadow-lg border border-sidebar-border overflow-hidden">
          <InputSidebar inputs={inputs} onChange={setInputs} />
        </div>
      </div>

      {/* Sticky CTA */}
      <div className="fixed bottom-0 inset-x-0 z-50">
        <div className="max-w-xl mx-auto px-4 pb-4 pt-3 bg-gradient-to-t from-background via-background to-transparent">
          <Button
            onClick={handleViewResults}
            size="lg"
            className="w-full h-12 text-base font-semibold gap-2 rounded-xl shadow-lg"
          >
            View Results <ArrowRight className="w-5 h-5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
