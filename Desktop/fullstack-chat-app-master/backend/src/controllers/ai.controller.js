import OpenAI from "openai";

export const chatAI = async (req, res) => {
  try {
    const { messages, prompt, model } = req.body || {};

    if (!process.env.OPENAI_API_KEY) {
      return res.status(500).json({ message: "OPENAI_API_KEY is not set on the server" });
    }

    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

    const chatMessages = messages?.length
      ? messages
      : [{ role: "user", content: prompt || "Hello" }];

    const response = await client.chat.completions.create({
      model: model || "gpt-4o-mini",
      messages: chatMessages,
      temperature: 0.7,
    });

    const text = response.choices?.[0]?.message?.content || "";
    return res.json({ text });
  } catch (e) {
    console.error("AI chat error:", e);
    return res.status(500).json({ message: "AI service error" });
  }
};
