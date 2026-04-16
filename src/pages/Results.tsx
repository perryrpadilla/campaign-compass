import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import type { Inputs } from "@/lib/types";
import { DEFAULT_INPUTS } from "@/lib/types";
import InputSidebar from "@/components/InputSidebar";
import OutputArea from "@/components/OutputArea";
import { Menu, X } from "lucide-react";

export default function Results() {
  const location = useLocation();
  const navigate = useNavigate();
  const initialInputs = (location.state as any)?.inputs ?? DEFAULT_INPUTS;
  const [inputs, setInputs] = useState<Inputs>(initialInputs);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleCostUpdate = (key: "enrichmentCost" | "dialerCost", value: number) => {
    setInputs(prev => ({ ...prev, [key]: value }));
  };

  return (
    <div className="flex min-h-screen">
      {/* Mobile toggle */}
      <button
        onClick={() => setMobileOpen(!mobileOpen)}
        className="fixed top-4 left-4 z-50 lg:hidden bg-sidebar text-sidebar-foreground p-2 rounded-lg shadow-lg no-print"
      >
        {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </button>

      {/* Sidebar */}
      <aside className={`
        fixed lg:sticky top-0 left-0 z-40 h-screen w-80 flex-shrink-0
        transform transition-transform duration-200
        ${mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
      `}>
        <InputSidebar inputs={inputs} onChange={setInputs} />
      </aside>

      {/* Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-30 bg-foreground/20 lg:hidden" onClick={() => setMobileOpen(false)} />
      )}

      {/* Main content */}
      <main className="flex-1 min-h-screen overflow-y-auto">
        <OutputArea inputs={inputs} onUpdateCosts={handleCostUpdate} />
      </main>
    </div>
  );
}
