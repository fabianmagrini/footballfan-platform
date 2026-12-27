import { z } from 'zod';
export const feedSchema = z.object({
  items: z
    .array(
      z.object({
        title: z
          .string()
          .trim()
          .min(1)
          .max(300)
          .refine((value) => ![...value].some((c) => c < ' ' || c === '<' || c === '>')),
        url: z.string().url().max(1800)
      })
    )
    .max(100)
});

const communityText = z
  .string()
  .trim()
  .min(1)
  .max(2000)
  .refine((s) => !s.includes('\0'));
export const submissionInput = z
  .object({ url: z.string().url().max(1800), context: communityText.optional() })
  .strict();
export const commentInput = z
  .object({ body: communityText, parentId: z.string().uuid().optional() })
  .strict();
export const editInput = z
  .object({ body: communityText, version: z.number().int().positive() })
  .strict();
export const reportInput = z
  .object({
    storyId: z.string().min(1).max(200),
    commentId: z.string().uuid().optional(),
    reason: z.enum(['safety', 'abuse', 'spam', 'accuracy']),
    detail: communityText
  })
  .strict();
export const actionInput = z
  .object({
    action: z.enum(['hide', 'restore', 'lock', 'unlock', 'dismiss']),
    reason: communityText,
    commentVersion: z.number().int().positive().nullable(),
    expectedActions: z.number().int().nonnegative()
  })
  .strict();

export const boundaryInput = z.object({ mode: z.enum(['mute', 'block', 'clear']) }).strict();
const explanation = z.string().trim().min(1).max(1000);
export const sanctionInput = z
  .object({ hours: z.number().int().min(0).max(168), reason: explanation })
  .strict();
export const appealInput = z.object({ detail: explanation }).strict();
export const appealResult = z.object({ lift: z.boolean(), reason: explanation }).strict();
