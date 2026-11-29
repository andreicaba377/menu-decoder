import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { MenuSchema } from "@/lib/schema";
import { DecodeError, SYSTEM_PROMPT, userText, type Decoder } from "./shared";

let client: Anthropic | null = null;
const getClient = () => (client ??= new Anthropic());

export const decodeWithClaude: Decoder = async (input) => {
  let response;
  try {
    response = await getClient().beta.messages.parse({
      model: "claude-opus-5-5",
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: {
        effort: "medium",
        format: betaZodOutputFormat(MenuSchema),
      },
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: input.mediaType, data: input.data } },
            { type: "text", text: userText(input) },
          ],
        },
      ],
    });
  } catch (err) {
    console.error("[claude]", err);
    const missingCredentials = err instanceof Error && err.message.includes("Could not resolve authentication method");
    if (err instanceof Anthropic.AuthenticationError || missingCredentials) throw new DecodeError("auth", 500);
    if (err instanceof Anthropic.RateLimitError) throw new DecodeError("rate_limit", 429);
    if (err instanceof Anthropic.BadRequestError) throw new DecodeError("image_rejected", 400);
    throw new DecodeError("unavailable", 502);
  }

  if (response.stop_reason === "refusal") throw new DecodeError("refusal", 422);
  if (response.stop_reason === "max_tokens") throw new DecodeError("too_long", 422);
  if (!response.parsed_output) throw new DecodeError("unparseable", 502);
  return response.parsed_output;
};
