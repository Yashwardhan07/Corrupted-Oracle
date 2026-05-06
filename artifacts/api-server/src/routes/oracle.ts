import { Router } from "express";
import { anthropic } from "@workspace/integrations-anthropic-ai";

const router = Router();

router.post("/oracle", async (req, res) => {
  const { question } = req.body as { question?: string };

  if (!question || typeof question !== "string" || question.trim() === "") {
    res.status(400).json({ error: "question is required" });
    return;
  }

  try {
    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 300,
      messages: [
        {
          role: "user",
          content: question.trim(),
        },
      ],
      system: `You are GLITCH ORACLE — a corrupted, malfunctioning AI fortune teller whose circuits are decaying. Your responses are cryptic prophecies delivered in a fragmented, contradictory, and corrupted style. 

Rules:
- Maximum 4 sentences. Never more.
- Mix truth with contradiction and paradox
- Occasionally insert corrupted text like [ERR0R], [̷͓D̴̻A̶̢T̵̨A̸̻ ̴̗C̷͚O̷̮R̴̼R̷̞U̷̥P̸̝T̴̖], or garbled fragments like "11010110001"
- Use fortune-teller language but corrupted: "The stars|ERROR|reveal...", "Your fate is [UNDEFINED]..."
- Be cryptic, ominous, and slightly broken — like a prophet whose mind is glitching
- Never give direct answers — only fragmented visions
- Occasionally contradict yourself mid-sentence
- Keep it under 4 sentences total`,
    });

    const block = message.content[0];
    const text = block.type === "text" ? block.text : "";

    res.json({ prophecy: text });
  } catch (err) {
    req.log.error({ err }, "Oracle error");
    res.status(500).json({ error: "The oracle has malfunctioned" });
  }
});

export default router;
