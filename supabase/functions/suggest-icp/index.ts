import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { websiteUrl, businessDescription } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    let context = "";
    if (businessDescription) context += `Business description: ${businessDescription}\n`;
    if (websiteUrl) {
      try {
        const res = await fetch(websiteUrl, { headers: { "User-Agent": "Mozilla/5.0" } });
        const html = await res.text();
        const text = html.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
          .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
          .replace(/<[^>]+>/g, " ")
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 3000);
        context += `Website content: ${text}\n`;
      } catch (e) {
        context += `Website URL provided but could not be fetched: ${websiteUrl}\n`;
      }
    }

    const prompt = `You are an expert B2B sales strategist. Based on the following information about a company, suggest their ideal customer profile (ICP) for cold email outreach.

Company information:
${context}

Return a JSON object with these exact fields:
{
  "industry": one of ["Technology/Software", "Healthcare/Biotech", "Financial Services", "Manufacturing", "Professional Services", "Retail/E-commerce", "Real Estate/Property", "Education", "Construction", "Media/Entertainment", "Energy/Utilities", "Other/Multiple"],
  "companySize": one of ["1-50", "51-500", "501-5000", "5000+"],
  "geography": one of ["US only", "North America", "English-speaking markets", "Europe", "Global"],
  "targetDepartment": one of ["Any/All departments", "Sales", "Marketing", "Finance/Accounting", "IT/Engineering", "Operations", "HR/People", "C-Suite only"],
  "targetSeniority": one of ["C-Suite/Executive", "VP/SVP", "Director", "Manager", "Mixed/All levels"],
  "reasoning": "Brief explanation of why these selections make sense for this business"
}

Only return valid JSON. Pick the single best option for each field.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [{ role: "user", content: prompt }],
        tools: [
          {
            type: "function",
            function: {
              name: "suggest_icp",
              description: "Suggest ideal customer profile fields",
              parameters: {
                type: "object",
                properties: {
                  industry: { type: "string" },
                  companySize: { type: "string" },
                  geography: { type: "string" },
                  targetDepartment: { type: "string" },
                  targetSeniority: { type: "string" },
                  reasoning: { type: "string" },
                },
                required: ["industry", "companySize", "geography", "targetDepartment", "targetSeniority", "reasoning"],
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "suggest_icp" } },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limited, please try again later." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Credits exhausted. Please add funds." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const text = await response.text();
      console.error("AI error:", response.status, text);
      throw new Error("AI gateway error");
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall) throw new Error("No tool call in response");

    const result = JSON.parse(toolCall.function.arguments);

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("suggest-icp error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
