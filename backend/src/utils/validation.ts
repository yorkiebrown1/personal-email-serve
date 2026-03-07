import { z } from 'zod';

export const emailSchema = z.object({
  to: z.array(z.string().email()).min(1),
  cc: z.array(z.string().email()).optional(),
  bcc: z.array(z.string().email()).optional(),
  subject: z.string().min(1),
  body: z.string(),
  isDraft: z.boolean().optional(),
  attachments: z.array(z.object({
    filename: z.string(),
    mimeType: z.string(),
    size: z.number(),
    path: z.string().optional(),
    url: z.string().optional(),
  })).optional(),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().optional(),
});

export const mailAccountSchema = z.object({
  domain: z.string(),
  displayName: z.string().optional(),
  smtp: z.object({
    host: z.string(),
    port: z.number(),
    username: z.string(),
    password: z.string(),
    encryption: z.enum(['ssl', 'tls', 'none']),
    authMethod: z.string().default('basic'),
  }),
  imap: z.object({
    host: z.string(),
    port: z.number(),
    username: z.string(),
    password: z.string(),
    encryption: z.enum(['ssl', 'tls', 'none']),
  }),
});

export const filterSchema = z.object({
  name: z.string().min(1),
  enabled: z.boolean().default(true),
  matchAll: z.boolean().default(true),
  conditions: z.array(
    z.object({
      type: z.enum(['from', 'to', 'subject', 'body']),
      matchType: z.enum(['contains', 'equals', 'startsWith', 'endsWith']),
      value: z.string(),
    })
  ),
  actions: z.array(
    z.object({
      type: z.enum(['archive', 'delete', 'markRead', 'addLabel']),
      value: z.string().optional(),
    })
  ),
});

export const labelSchema = z.object({
  name: z.string().min(1),
  color: z.string().regex(/^#[0-9A-F]{6}$/i),
  isSmart: z.boolean().default(false),
  description: z.string().optional(),
});

export function validateRequest<T>(schema: z.ZodSchema<T>, data: unknown): T {
  return schema.parse(data);
}
