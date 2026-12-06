import { z } from 'zod';

/** Mirrors POST /assistant/messages. Backend remains authoritative for permissions/scope. */
export const AssistantRequestSchema = z.object({
  message: z.string().trim().min(1).max(2000),
  branchId: z.number().int().positive().optional(),
});

export const AssistantResponseSchema = z.object({
  message: z.literal('Success.Assistant'),
  answer: z.string(),
  tool: z.enum([
    'get_revenue_summary',
    'get_revenue_by_item',
    'search_help_docs',
    'clarify',
  ]),
  data: z.record(z.string(), z.any()).nullable(),
  sources: z.array(
    z.object({ id: z.string(), title: z.string(), path: z.string() }),
  ),
  scope: z.object({ branchId: z.number().nullable(), label: z.string() }),
  fetchedAt: z.string(),
  model: z.string(),
  provider: z.enum(['gemini', 'mistral']),
  budgetSource: z.enum(['free', 'vibe']).nullable(),
  usage: z.object({ inputTokens: z.number(), outputTokens: z.number() }),
  privacy: z.object({
    businessDataSentToModel: z.literal(false),
    historyStored: z.literal(false),
  }),
});

export type AssistantRequestType = z.infer<typeof AssistantRequestSchema>;
export type AssistantResponseType = z.infer<typeof AssistantResponseSchema>;
