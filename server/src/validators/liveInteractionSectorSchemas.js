const { z } = require('zod');

const iconNames = [
  'Building2',
  'Factory',
  'Cpu',
  'Shield',
  'Landmark',
  'Network',
  'Database',
  'BriefcaseBusiness',
  'Layers',
  'Settings',
];

const internalPath = (label) =>
  z
    .string()
    .trim()
    .max(1200)
    .refine(
      (value) => !value || (value.startsWith('/') && !value.startsWith('//')),
      `${label} باید یک مسیر داخلی سایت باشد که با / آغاز شود.`
    );

const sectorSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/i, 'شناسه باید لاتین و با خط تیره باشد.'),
  label_fa: z.string().trim().min(2).max(160),
  label_en: z.string().trim().max(160).optional().default(''),
  architecture_fa: z.string().trim().max(4000).optional().default(''),
  architecture_en: z.string().trim().max(4000).optional().default(''),
  impact_fa: z.string().trim().max(1500).optional().default(''),
  impact_en: z.string().trim().max(1500).optional().default(''),
  deployment_fa: z.string().trim().max(1500).optional().default(''),
  deployment_en: z.string().trim().max(1500).optional().default(''),
  recommended_slug: z.string().trim().max(120).optional().default(''),
  recommended_name_fa: z.string().trim().max(200).optional().default(''),
  recommended_name_en: z.string().trim().max(200).optional().default(''),
  product_url: internalPath('لینک محصول').optional().default(''),
  product_cta_fa: z.string().trim().max(120).optional().default(''),
  product_cta_en: z.string().trim().max(120).optional().default(''),
  consultation_url_fa: internalPath('لینک مشاوره فارسی').optional().default(''),
  consultation_url_en: internalPath('لینک مشاوره انگلیسی').optional().default(''),
  consultation_cta_fa: z.string().trim().max(120).optional().default(''),
  consultation_cta_en: z.string().trim().max(120).optional().default(''),
  icon_name: z.enum(iconNames).optional().default('Building2'),
  sort_order: z.coerce.number().int().min(0).max(9999).optional().default(0),
  is_active: z.boolean().optional().default(true),
});

module.exports = {
  iconNames,
  createLiveInteractionSectorSchema: sectorSchema,
  updateLiveInteractionSectorSchema: sectorSchema.partial(),
  liveInteractionSectorIdSchema: z.object({
    id: z.coerce.number().int().positive(),
  }),
};
