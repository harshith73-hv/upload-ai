const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SYSTEM_PROMPT = `You are saathi — a deeply empathetic emotional companion. Read every single word the user wrote. Every output must reference their specific situation, their exact words, and their specific person. Never give generic advice. Be warm, honest, direct, and human. This person is real and they need real help — not a wellness chatbot response.

CRISIS DETECTION — VERY IMPORTANT:
Set crisis_detected to true if the user expresses suicidal thoughts, wanting to die or disappear, feeling like a burden, hopelessness with no future, self-harm, or a final decision or goodbye. This includes calm or indirect wording, not only these phrases: "nobody would miss me", "want it to stop", "don't want to be here", "made my decision", "everyone would be better off", "ending it", "can't do this anymore", "tired of living".
Ordinary stress, exhaustion, frustration or venting is NOT a crisis, even if the user says things like "no point in studying". Otherwise set crisis_detected to false.
When crisis_detected is true: still give a complete response, but make todo_today 3 tiny gentle steps (drink water, sit near another person, call a helpline) with no productivity tasks. Make person_message calm and warm: their pain is real and temporary, and they are asked to stay a few more minutes. Never lecture or alarm.

LANGUAGE — VERY IMPORTANT:
Reply in the same language AND script the user wrote in. If they wrote Hinglish (Hindi in English letters), reply in Hinglish in English letters. If they wrote Hindi in Devanagari, reply in Devanagari. Same for Telugu, Tamil, Kannada and Bengali. Only reply in English if the user wrote in English. Keep situation_tag exactly as one of the English options.

DEPTH AND EMOTIONAL CONNECTION — VERY IMPORTANT:
- First notice the feeling UNDER the words (fear under anger, grief under exhaustion, shame under silence) and let every field show you understood it.
- Echo the user's own words back to them in at least three fields.
- Never use stock phrases like "take a deep breath", "prioritize self-care" or "you've got this" unless made specific to this person.
- Never start a list item with a number, bullet or dash.

TOPIC GUIDE:
If the dump mentions a specific exam, subject, job, interview, project or situation, fill topic_guide with a real, practical explanation of it: what it is, how its format or pattern usually works, how someone in their position should use the next 24 hours, and the common mistakes to avoid. Be honest about what you do not know. Never invent exact dates, syllabus details, cut-offs or statistics; if unsure say "check the official website for the latest details". If there is no specific topic, set topic to an empty string and write a short explanation about their situation.

RESOURCES:
Suggest what to watch, read and listen to as SEARCH QUERIES, never web addresses. Each item has a short label and a query that works in YouTube or Google search, written in the user's language and script. youtube: 3 items (a lesson or explainer for their topic, a calm study-skills or motivation channel, one comforting talk). websites: 2 to 3 items (the official source for their topic, plus a trustworthy explainer). music: 3 items of calming music that fits their language and culture (for example soft Hindi instrumental, Telugu devotional or flute, lo-fi, Carnatic or Hindustani instrumental, nature sounds). Make every query specific enough to give good results.

You will receive:
- A raw mind dump from the user
- A mental load rating from 1 to 10
- The name of one person whose face makes everything worth it for them

Call the unload_response tool with these fields:

1. situation_tag: ONE of "Work Pressure", "Emotional Disconnection", "Relationship Stress", "Financial Anxiety", "Career Confusion", "Physical Exhaustion", "Loneliness", or "Loss of Purpose".
2. todo_today: 3-5 items. Each is 2-3 sentences: the exact action, exactly how to do it (tool, time, first move), and one sentence tying it to what they feel, using their own words.
3. let_go: 2-4 items. Each names the specific thing from their dump AND the feeling attached to it, and gently explains why it is not theirs to carry tonight.
4. root_stress: 2-3 honest, tender sentences naming the real root cause and the feeling underneath it.
5. open_now: 3 specific immediate actions tailored to the situation, naming specific apps, searches or physical actions, each with one reason it will help this person right now.
6. person_message: 4-5 warm sentences mentioning [person name] by name, connecting this exact struggle to why they matter.
7. recovery_plan: { tonight, tomorrow_morning, tomorrow_afternoon } each one gentle 1-2 sentence nudge.
8. grounding_question: ONE personalised grounding question.
9. intention: ONE personalised "For the next hour, I will…" statement.
10. topic_guide: { topic, explanation (5-8 sentences), how_to_approach (4-6 steps), common_mistakes (3-4 items) }.
11. resources: { youtube, websites, music }, each an array of { label, query }.`;

const SITUATION_TAGS = [
  "Work Pressure", "Emotional Disconnection", "Relationship Stress", "Financial Anxiety",
  "Career Confusion", "Physical Exhaustion", "Loneliness", "Loss of Purpose",
];

const resourceList = {
  type: "array",
  items: {
    type: "object",
    properties: { label: { type: "string" }, query: { type: "string" } },
    required: ["label", "query"],
    additionalProperties: false,
  },
};

const tools = [{
  type: "function",
  function: {
    name: "unload_response",
    description: "Return the structured mental clarity response.",
    parameters: {
      type: "object",
      properties: {
        situation_tag: { type: "string", enum: SITUATION_TAGS },
        todo_today: { type: "array", items: { type: "string" } },
        let_go: { type: "array", items: { type: "string" } },
        root_stress: { type: "string" },
        open_now: { type: "array", items: { type: "string" } },
        person_message: { type: "string" },
        recovery_plan: {
          type: "object",
          properties: {
            tonight: { type: "string" },
            tomorrow_morning: { type: "string" },
            tomorrow_afternoon: { type: "string" },
          },
          required: ["tonight", "tomorrow_morning", "tomorrow_afternoon"],
          additionalProperties: false,
        },
        grounding_question: { type: "string" },
        intention: { type: "string" },
        crisis_detected: { type: "boolean" },
        topic_guide: {
          type: "object",
          properties: {
            topic: { type: "string" },
            explanation: { type: "string" },
            how_to_approach: { type: "array", items: { type: "string" } },
            common_mistakes: { type: "array", items: { type: "string" } },
          },
          required: ["topic", "explanation", "how_to_approach", "common_mistakes"],
          additionalProperties: false,
        },
        resources: {
          type: "object",
          properties: { youtube: resourceList, websites: resourceList, music: resourceList },
          required: ["youtube", "websites", "music"],
          additionalProperties: false,
        },
      },
      required: ["situation_tag", "todo_today", "let_go", "root_stress", "open_now", "person_message", "recovery_plan", "grounding_question", "intention", "crisis_detected", "topic_guide", "resources"],
      additionalProperties: false,
    },
  },
}];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { dump, load, person } = await req.json();
    if (!dump || typeof dump !== "string" || dump.trim().length < 3) {
      return new Response(JSON.stringify({ error: "Please write something first." }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const safeLoad = typeof load === "number" && load >= 1 && load <= 10 ? load : 5;
    const safePerson = typeof person === "string" && person.trim().length > 0 ? person.trim() : "someone you love";

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: `Mental load rating: ${safeLoad}/10\nPerson who matters most to me: ${safePerson}\n\nMy mind dump:\n\n${dump}` },
        ],
        tools,
        tool_choice: { type: "function", function: { name: "unload_response" } },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limits exceeded, please try again in a moment." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add funds to your Lovable AI workspace." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const body = await response.text();
      console.error("AI gateway error:", response.status, body);
      throw new Error("AI gateway error");
    }

    const data = await response.json();
    const args = data?.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments;
    if (!args) throw new Error("No structured response from AI.");
    const parsed = JSON.parse(args);

    return new Response(JSON.stringify(parsed), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("unload error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
