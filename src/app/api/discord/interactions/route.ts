import {
  handleDiscordAutocomplete,
  handleDiscordInteraction,
} from "@/features/discord/commands/handler";
import type { DiscordInteraction } from "@/lib/discord/types";
import { InteractionType } from "@/lib/discord/types";
import { verifyDiscordInteraction } from "@/lib/discord/verify";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const signature = request.headers.get("X-Signature-Ed25519");
  const timestamp = request.headers.get("X-Signature-Timestamp");
  const body = await request.text();

  if (!verifyDiscordInteraction(body, signature, timestamp)) {
    return new Response("Invalid request signature", { status: 401 });
  }

  const interaction = JSON.parse(body) as DiscordInteraction;

  try {
    if (interaction.type === InteractionType.APPLICATION_COMMAND) {
      const response = await handleDiscordInteraction(interaction);
      return Response.json(response);
    }

    // Autocomplete
    if (interaction.type === 4) {
      const response = await handleDiscordAutocomplete(interaction);
      return Response.json(response);
    }

    if (interaction.type === InteractionType.PING) {
      return Response.json({ type: 1 });
    }

    return Response.json({ type: 1 });
  } catch (error) {
    console.error("Discord interaction error:", error);
    return Response.json({
      type: 4,
      data: {
        content: "Something went wrong processing that command.",
        flags: 64,
      },
    });
  }
}
