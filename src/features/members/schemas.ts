import { z } from "zod";

export const memberSchema = z.object({
  player_name: z.string().min(1, "Player name is required").max(100),
  rank: z.string().max(50).optional().nullable(),
  join_date: z.string().optional().nullable(),
  active: z.boolean().default(true),
  notes: z.string().max(500).optional().nullable(),
});

export const warningSchema = z.object({
  member_id: z.string().uuid(),
  reason: z.string().min(1, "Reason is required").max(500),
});

export type MemberInput = z.infer<typeof memberSchema>;
export type WarningInput = z.infer<typeof warningSchema>;
