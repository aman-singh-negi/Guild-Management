import nacl from "tweetnacl";
import { getDiscordPublicKey } from "@/lib/env";

export function verifyDiscordInteraction(
  body: string,
  signature: string | null,
  timestamp: string | null
): boolean {
  const publicKey = getDiscordPublicKey();
  if (!publicKey || !signature || !timestamp) return false;

  try {
    return nacl.sign.detached.verify(
      Buffer.from(timestamp + body),
      Buffer.from(signature, "hex"),
      Buffer.from(publicKey, "hex")
    );
  } catch {
    return false;
  }
}
