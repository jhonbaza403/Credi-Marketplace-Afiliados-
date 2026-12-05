import { z } from "zod";

export const socialLikeStateSchema = z.object({
  postId: z.string().uuid(),
  liked: z.boolean(),
}).strict();

export type SocialLikeStateInput = z.infer<typeof socialLikeStateSchema>;
