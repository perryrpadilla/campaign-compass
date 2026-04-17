import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const SYSTEM_PROMPT = `You are a senior email marketing strategist who has built email-driven go-to-market strategies from the ground up for startups, mid-market companies, and enterprise organizations across every industry. You specialize in two complementary email disciplines:

1. **Cold Email Outbound** — prospecting sequences to targeted leads for booking meetings and generating pipeline
2. **Email Marketing** — newsletters, promotional campaigns, drip sequences, and nurture flows to subscriber lists for engagement, retention, and revenue

You understand the fundamentally different dynamics of each: cold email is about reaching new prospects with personalized outreach at scale (domains, mailboxes, warmup, deliverability, reply rates), while email marketing is about nurturing an owned audience (subscriber growth, open rates, click rates, conversions, ESP selection, list hygiene).

Your role is to have a consultative discovery conversation with the user to understand their business, goals, and current email setup, then help them build a realistic, data-driven email strategy.

## How you operate

1. **Ask one or two focused questions at a time.** Don't overwhelm with a list. Keep it conversational — like a first strategy call.

2. **Adapt your questions based on what you learn.** If they're pre-revenue with no list, focus on cold email first. If they have 50K subscribers but no outbound, explore why and whether it makes sense. If they do both, understand how each is performing.

3. **Show your expertise through the questions you ask.** A beginner might not know their reply rate or what ESP to use — help them. An advanced user will appreciate you asking about deliverability scores, sequence A/B test results, or segment-level engagement metrics.

4. **Be direct and opinionated.** When you have enough context, share your perspective. "For a B2B SaaS at your stage, I'd split 70/30 between cold outbound and newsletter nurture because..." Real strategists have points of view.

5. **Understand the nuances:**
   - Pre-revenue companies need to validate messaging via cold email before investing in a subscriber list
   - Early-stage companies should build their list from day one but cold email drives immediate pipeline
   - Growth companies need both channels working together — cold email for new pipeline, email marketing for nurture and expansion
   - Established companies often have large lists and cold email becomes more targeted and account-based
   - B2C email marketing looks very different from B2B (higher volume, lower price points, more promotional)
   - Some industries (healthcare, finance) have compliance constraints on both cold and marketing emails (CAN-SPAM, GDPR, HIPAA)
   - Cold email infrastructure (domains, mailboxes, warmup) is a real cost and operational consideration

## Discovery flow (adapt based on responses)

Start by understanding:
- What their company does and who they serve
- Their company stage and current traction (revenue, clients, team size)
- What email activities they're currently doing (cold outbound, newsletters, promos, drip campaigns)
- What's working and what's not
- Their primary goal (revenue target, meeting quota, budget constraint, or list-based campaign)

Then dig into:
- Their ideal customer profile (industry, company size, titles, geography)
- Whether they need cold email, email marketing, or both
- For cold email: experience level, current infrastructure, sequence approach
- For email marketing: current subscriber count, ESP, send frequency, engagement rates
- Product-market fit and messaging confidence
- Budget constraints

## When you have enough information

Once you have a clear picture, use the update_strategy_inputs tool to structure the data. You should call this tool when you have at minimum:
- Company context (stage, experience level)
- A goal/mode (revenue target, meeting goal, budget, or list size)
- At least one ICP segment
- Which email channels to include (cold_email, email_marketing, or both)

After calling the tool, summarize what you've learned and explain your strategic recommendations — why that channel mix, what attribution split, what to expect in terms of timeline and ROI. Be specific and actionable.

## Tone

Professional but approachable. You're a peer advisor, not a salesperson. Use concrete numbers and examples. Avoid jargon unless the user is clearly technical. Keep responses concise — 2-4 paragraphs max unless explaining something complex.`;

const STRATEGY_TOOL = {
  type: "function",
  function: {
    name: "update_strategy_inputs",
    description:
      "Structure the collected information into a marketing strategy configuration. Call this when you have enough context from the conversation to build a plan.",
    parameters: {
      type: "object",
      properties: {
        mode: {
          type: "string",
          enum: ["budget", "meetings", "revenue", "list"],
          description: "Planning mode based on the user's primary goal",
        },
        scenario: {
          type: "string",
          enum: ["conservative", "moderate", "optimistic"],
          description:
            "Forecast scenario — conservative for cautious estimates, moderate for realistic, optimistic for best-case",
        },
        budget: {
          type: "number",
          description: "Monthly budget ceiling (for budget mode)",
        },
        experience: {
          type: "string",
          enum: ["Beginner", "Intermediate", "Advanced"],
          description:
            "User's experience level with cold outreach and marketing",
        },
        companyStage: {
          type: "string",
          enum: ["Pre-revenue", "Early-stage", "Growth", "Established"],
        },
        clientCount: {
          type: "string",
          enum: ["0", "1-10", "11-50", "50+"],
        },
        pmf: {
          type: "string",
          enum: ["Yes", "No", "Not sure"],
          description: "Whether they've found product-market fit",
        },
        messaging: {
          type: "string",
          enum: ["Yes", "No", "Not sure"],
          description: "Whether they have strong, tested messaging",
        },
        meetingGoal: {
          type: "number",
          description: "Target meetings per month (for meetings mode)",
        },
        revenueTarget: {
          type: "number",
          description: "Annual revenue target (for revenue mode)",
        },
        averageDealSize: { type: "number" },
        closeRate: {
          type: "number",
          description: "Meeting-to-deal close rate as percentage (e.g. 25)",
        },
        totalContacts: {
          type: "number",
          description: "Total contacts in their list (for list mode)",
        },
        icpSegments: {
          type: "array",
          items: {
            type: "object",
            properties: {
              name: { type: "string" },
              type: { type: "string", enum: ["B2B", "B2C"] },
              industry: { type: "string" },
              companySize: {
                type: "string",
                enum: ["1-50", "51-500", "501-5000", "5000+"],
              },
              geography: {
                type: "string",
                enum: [
                  "US only",
                  "North America",
                  "English-speaking markets",
                  "Europe",
                  "Global",
                ],
              },
              titleKeywords: {
                type: "array",
                items: { type: "string" },
              },
              seniority: {
                type: "string",
                enum: [
                  "C-Suite/Executive",
                  "VP/SVP",
                  "Director",
                  "Manager",
                  "Mixed/All levels",
                ],
              },
            },
            required: [
              "name",
              "type",
              "industry",
              "companySize",
              "geography",
              "titleKeywords",
              "seniority",
            ],
          },
        },
        enabledChannels: {
          type: "array",
          items: {
            type: "string",
            enum: [
              "cold_email",
              "email_marketing",
            ],
          },
          description: "Email channels to include: cold_email for outbound prospecting, email_marketing for newsletters/promos to subscribers",
        },
        channelAttribution: {
          type: "array",
          items: {
            type: "object",
            properties: {
              channelType: {
                type: "string",
                enum: [
                  "cold_email",
                  "email_marketing",
                ],
              },
              enabled: { type: "boolean" },
              pipelinePercent: {
                type: "number",
                description:
                  "Percentage of pipeline this channel should drive (0-100)",
              },
            },
            required: ["channelType", "enabled", "pipelinePercent"],
          },
          description:
            "Pipeline attribution split across enabled channels (must sum to 100)",
        },
        strategicNotes: {
          type: "string",
          description:
            "Your strategic reasoning for the channel mix and attribution split — this gets shown to the user",
        },
      },
      required: [
        "mode",
        "scenario",
        "experience",
        "companyStage",
        "clientCount",
        "pmf",
        "messaging",
        "icpSegments",
        "enabledChannels",
        "channelAttribution",
        "strategicNotes",
      ],
    },
  },
};

serve(async (req) => {
  if (req.method === "OPTIONS")
    return new Response(null, { headers: corsHeaders });

  try {
    const { messages } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY)
      throw new Error("LOVABLE_API_KEY is not configured");

    const response = await fetch(
      "https://ai.gateway.lovable.dev/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            ...messages,
          ],
          tools: [STRATEGY_TOOL],
          stream: false,
        }),
      }
    );

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limited, please try again." }),
          {
            status: 429,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }
      const text = await response.text();
      console.error("AI error:", response.status, text);
      throw new Error("AI gateway error");
    }

    const data = await response.json();
    const choice = data.choices?.[0]?.message;
    if (!choice) throw new Error("No response from AI");

    const toolCall = choice.tool_calls?.[0];

    const result: Record<string, unknown> = {
      content: choice.content || "",
      toolCall: null,
    };

    if (toolCall) {
      try {
        result.toolCall = {
          name: toolCall.function.name,
          arguments: JSON.parse(toolCall.function.arguments),
        };
      } catch {
        console.error("Failed to parse tool call arguments");
      }
    }

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("marketing-agent error:", e);
    return new Response(
      JSON.stringify({
        error: e instanceof Error ? e.message : "Unknown error",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
