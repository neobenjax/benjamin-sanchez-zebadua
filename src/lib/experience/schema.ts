import { z } from 'zod';

const YEAR_MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
const KEBAB_CASE_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const YearMonthSchema = z
  .string()
  .regex(YEAR_MONTH_RE, 'Expected YYYY-MM date (for example "2024-10")');

function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

export const ExperienceActingSchema = z.strictObject({
  title: z.string().min(1),
  start: YearMonthSchema,
  end: YearMonthSchema,
  approximate: z.boolean().optional(),
});

export const ExperienceAchievementSchema = z.strictObject({
  text: z.string().min(1),
  metric: z.string().min(1).optional(),
  source: z.string().optional(),
  confirm: z.boolean(),
});

export const ExperienceLinkSchema = z.strictObject({
  label: z.string().min(1),
  href: z.string().refine(isHttpsUrl, 'Link href must use https://'),
});

export const ExperienceLanguageSchema = z.strictObject({
  name: z.string().min(1),
  level: z.string().min(1),
  confirm: z.boolean().default(true),
});

export const ExperienceRoleSchema = z.strictObject({
  id: z.string().regex(KEBAB_CASE_RE, 'Role id must be kebab-case'),
  title: z.string().min(1),
  company: z.string().min(1),
  location: z.string().min(1).optional(),
  start: YearMonthSchema.optional(),
  end: z.union([YearMonthSchema, z.literal('present')]),
  nature: z.enum(['employment', 'open-source', 'education']),
  confirm: z.boolean().default(true),
  summary: z.string().min(1).optional(),
  acting: z.array(ExperienceActingSchema).optional(),
  achievements: z.array(ExperienceAchievementSchema).default([]),
  skills: z.array(z.string().min(1)).default([]),
  links: z.array(ExperienceLinkSchema).default([]),
});

export const ExperienceFileSchema = z
  .strictObject({
    version: z.literal(1),
    roles: z.array(ExperienceRoleSchema),
    languages: z.array(ExperienceLanguageSchema).optional(),
  })
  .superRefine((data, ctx) => {
    const seen = new Set<string>();
    data.roles.forEach((role, index) => {
      if (seen.has(role.id)) {
        ctx.addIssue({
          code: 'custom',
          path: ['roles', index, 'id'],
          message: `Duplicate role id "${role.id}"`,
        });
      } else {
        seen.add(role.id);
      }
    });
  });

export type ExperienceActing = z.infer<typeof ExperienceActingSchema>;
export type ExperienceAchievement = z.infer<typeof ExperienceAchievementSchema>;
export type ExperienceLink = z.infer<typeof ExperienceLinkSchema>;
export type ExperienceLanguage = z.infer<typeof ExperienceLanguageSchema>;
export type ExperienceRole = z.infer<typeof ExperienceRoleSchema>;
export type ExperienceFile = z.infer<typeof ExperienceFileSchema>;
