import { useState } from "react";
import { useNavigate } from "react-router-dom";
import type { Inputs } from "@/lib/types";
import { DEFAULT_INPUTS } from "@/lib/types";
import InputSidebar from "@/components/InputSidebar";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";

export default function Home() {
  const [inputs, setInputs] = useState<Inputs>(DEFAULT_INPUTS);
  const navigate = useNavigate();

  const handleViewResults = () => {
    navigate("/results", { state: { inputs } });
  };

  return (
    <div className="min-h-screen bg-sidebar flex flex-col items-center">
      <div className="w-full max-w-xl mx-auto flex flex-col min-h-screen">
        <InputSidebar inputs={inputs} onChange={setInputs} />

        {/* Sticky CTA */}
        <div className="sticky bottom-0 p-4 bg-sidebar border-t border-sidebar-border">
          <Button
            onClick={handleViewResults}
            size="lg"
            className="w-full bg-sidebar-primary text-sidebar-primary-foreground hover:opacity-90 text-base font-semibold gap-2"
          >
            View Results <ArrowRight className="w-5 h-5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
