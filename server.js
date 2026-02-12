import express from "express";
import cors from "cors";
import { OpenAI } from "openai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;
const hfToken = process.env.HF_TOKEN;
const modelName =
  process.env.MODEL_NAME || "mistralai/Mistral-7B-Instruct-v0.2:together";

if (!hfToken) {
  console.warn("Warning: HF_TOKEN missing in environment.");
}

const client = new OpenAI({
  baseURL: "https://router.huggingface.co/v1",
  apiKey: hfToken,
});

app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.post("/api/apology", async (req, res) => {
  const { confession, tone, sliders, isSpicyMode, flavorSeeds, creativeToken } =
    req.body || {};

  if (!confession || !sliders) {
    return res
      .status(400)
      .json({ error: "Confession and sliders are required." });
  }

  try {
    const systemPrompt = buildSystemPrompt({
      tone,
      sliders,
      isSpicyMode,
      flavorSeeds,
    });
    const userPrompt = buildUserPrompt({ confession, creativeToken });

    const chatCompletion = await client.chat.completions.create({
      model: modelName,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      max_tokens: 220,
      temperature: mapTemperature(sliders),
      top_p: mapTopP(sliders),
      frequency_penalty: mapFrequencyPenalty(sliders),
    });

    const apologyText = chatCompletion.choices[0]?.message?.content?.trim();

    if (!apologyText) {
      throw new Error("Empty response from LLM.");
    }

    res.json({ apologyText });
  } catch (error) {
    console.error("Apology generation failed:", error);
    res
      .status(500)
      .json({ error: "Failed to generate apology. Please retry." });
  }
});

app.get("/health", (_req, res) => {
  res.json({ ok: true, model: modelName });
});

app.listen(PORT, () => {
  console.log(`Apology Bot API listening on http://localhost:${PORT}`);
});

function buildSystemPrompt({
  tone = "earnest",
  sliders,
  isSpicyMode,
  flavorSeeds = [],
}) {
  const { guilt, flowery, sincerity, toxic, freaky } = sliders;
  const seedExamples = buildSeedExamples({ tone, sliders });
  return `You are a sincere person writing an apology to your partner.

Guidelines:
- Output 2-3 sentences (4 max only when guilt > 90) in a single paragraph.
- Reference the confession directly; avoid generic apologies.
- Keep content affectionate, and non threatening. When toxic/freaky dials are high, lean dramatic and sensual.
- Write entirely in first-person ("I" voice) addressing the recipient as "you".
- Do not sign the message or include closing signatures.
- Vary sentence openings and metaphors—do not repeat the same imagery.

${seedExamples}

Freestyle cues:
${(flavorSeeds || []).map((seed) => `- ${seed}`).join("\n") || "- (none provided)"}

Settings:
Tone: ${tone}
Guilt level: ${guilt}/100 → higher = more remorse and restitution pledges
Flowery level: ${flowery}/100 → controls poetic language
Sincerity level: ${sincerity}/100 → controls accountability
Toxic level: ${toxic}/100 → emulate romantic toxicity when high
Freaky level: ${freaky}/100 → controls sensual/romantic intensity`;
}