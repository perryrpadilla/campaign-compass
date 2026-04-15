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
          .slice(0, 5000);
        context += `Website content: ${text}\n`;
      } catch (e) {
        context += `Website URL provided but could not be fetched: ${websiteUrl}\n`;
      }
    }

    const prompt = `You are an expert B2B/B2C sales strategist. Based on the following information about a company, identify ALL distinct buyer segments for their products/services. Think carefully about whether they have both B2B and B2C opportunities.

For each segment, provide:
- A descriptive name (e.g., "B2B — Churches & Religious Institutions")
- Whether it's B2B or B2C
- The specific industry vertical (free text, be specific)
- Target company size range
- Geographic market
- Specific job title keywords that would be decision-makers or buyers (e.g., ["Pastor", "Youth Minister", "Church Administrator"])
- Seniority level of the target buyers
- The closest matching industry category from this list: Technology/Software, Healthcare/Biotech, Financial Services, Manufacturing, Professional Services, Retail/E-commerce, Real Estate/Property, Education, Construction, Media/Entertainment, Energy/Utilities, Other/Multiple
- Brief reasoning for why this segment makes sense

Company information:
${context}

Return an array of buyer segments. Identify at least 1 and up to 4 segments. Be specific with title keywords — don't use generic department names, use actual job titles that would appear on LinkedIn.`;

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
              name: "suggest_icp_segments",
              description: "Return an array of buyer segments for the company",
              parameters: {
                type: "object",
                properties: {
                  segments: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        name: { type: "string", description: "Descriptive segment name" },
                        type: { type: "string", enum: ["B2B", "B2C"] },
                        industry: { type: "string", description: "Specific industry vertical" },
                        companySize: { type: "string", enum: ["1-50", "51-500", "501-5000", "5000+"] },
                        geography: { type: "string", enum: ["US only", "North America", "English-speaking markets", "Europe", "Global"] },
                        titleKeywords: {
                          type: "array",
                          items: { type: "string" },
                          description: "Specific job titles of target buyers"
                        },
                        seniority: { type: "string", enum: ["C-Suite/Executive", "VP/SVP", "Director", "Manager", "Mixed/All levels"] },
                        industryCategory: { 
                          type: "string", 
                          enum: ["Technology/Software", "Healthcare/Biotech", "Financial Services", "Manufacturing", "Professional Services", "Retail/E-commerce", "Real Estate/Property", "Education", "Construction", "Media/Entertainment", "Energy/Utilities", "Other/Multiple"],
                          description: "The closest matching industry category for TAM lookup"
                        },
                        reasoning: { type: "string" },
                      },
                      required: ["name", "type", "industry", "companySize", "geography", "titleKeywords", "seniority", "industryCategory", "reasoning"],
                    },
                  },
                },
                required: ["segments"],
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "suggest_icp_segments" } },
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
