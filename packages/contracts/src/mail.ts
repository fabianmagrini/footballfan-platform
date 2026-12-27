import { z } from 'zod';
export const recipient = z
  .email()
  .max(254)
  .transform((value) => value.toLowerCase());
export const mailCommand = z.discriminatedUnion('action', [
  z.object({ action: z.literal('invite'), request: z.uuid(), to: recipient }).strict(),
  z.object({ action: z.literal('status'), request: z.uuid() }).strict(),
  z.object({ action: z.literal('suppress'), to: recipient }).strict()
]);
export const mailReceipt = z.object({ id: z.uuid() });
export const mailStatus = mailReceipt.extend({
  last_event: z.enum([
    'scheduled',
    'queued',
    'sent',
    'delivered',
    'delivery_delayed',
    'opened',
    'clicked',
    'failed',
    'canceled',
    'bounced',
    'complained',
    'suppressed'
  ])
});
