import {
  BookOpen,
  Building2,
  Car,
  Cpu,
  Gauge,
  Hotel,
  Monitor,
  Plug,
  Ruler,
  Snowflake,
  Stethoscope,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";

/**
 * The icon shown for each department.
 *
 * The database stores an emoji per department, but emoji render differently
 * on every platform and cannot be styled. The map below is keyed by the
 * department slug and resolves to a Lucide icon, so every device shows the
 * same, properly weighted glyph.
 *
 * Each icon is drawn from the same set and sits on the same soft tinted
 * tile, so the grid reads as one system. The hues stay close to the brand
 * blue — a department is tinted, not given its own colour scheme — with the
 * tile colour and the glyph colour kept in step.
 */
export type DepartmentIcon = {
  icon: LucideIcon;
  /** Soft background tint for the icon container. */
  tint: string;
  /** Icon colour on that tint. */
  color: string;
};

/** The tint and glyph colour for each hue, used by the icon tiles. */
const TONES = {
  blue: { tint: "bg-blue-50", color: "text-blue-600" },
  sky: { tint: "bg-sky-50", color: "text-sky-600" },
  indigo: { tint: "bg-indigo-50", color: "text-indigo-600" },
  violet: { tint: "bg-violet-50", color: "text-violet-600" },
  cyan: { tint: "bg-cyan-50", color: "text-cyan-600" },
  teal: { tint: "bg-teal-50", color: "text-teal-600" },
  emerald: { tint: "bg-emerald-50", color: "text-emerald-600" },
  amber: { tint: "bg-amber-50", color: "text-amber-600" },
  yellow: { tint: "bg-yellow-50", color: "text-yellow-600" },
  orange: { tint: "bg-orange-50", color: "text-orange-600" },
  rose: { tint: "bg-rose-50", color: "text-rose-600" },
  pink: { tint: "bg-pink-50", color: "text-pink-600" },
  slate: { tint: "bg-slate-100", color: "text-slate-600" },
} as const;

export const DEPARTMENT_ICONS: Record<string, DepartmentIcon> = {
  "civil-engineering": {
    icon: Building2,
    ...TONES.amber,
  },
  "computer-science-technology": {
    icon: Monitor,
    ...TONES.blue,
  },
  "electrical-engineering": {
    icon: Zap,
    ...TONES.yellow,
  },
  "mechanical-engineering": {
    icon: Wrench,
    ...TONES.slate,
  },
  "electronics-technology": {
    icon: Cpu,
    ...TONES.violet,
  },
  "power-technology": {
    icon: Plug,
    ...TONES.cyan,
  },
  "architecture-interior-design": {
    icon: Ruler,
    ...TONES.rose,
  },
  "automobile-technology": {
    icon: Car,
    ...TONES.indigo,
  },
  "refrigeration-air-conditioning": {
    icon: Snowflake,
    ...TONES.teal,
  },
  "electromedical-technology": {
    icon: Stethoscope,
    ...TONES.pink,
  },
  "instrumentation-process-control": {
    icon: Gauge,
    ...TONES.orange,
  },
  "tourism-hospitality-management": {
    icon: Hotel,
    ...TONES.emerald,
  },
  "non-departmental": {
    icon: BookOpen,
    ...TONES.sky,
  },
};

/** The fallback used when a department has no entry in the map. */
export const FALLBACK_DEPARTMENT_ICON: DepartmentIcon = {
  icon: BookOpen,
  ...TONES.slate,
};

/**
 * Resolves the icon for a department.
 *
 * The slug is matched first because it is stable; the name is used as a
 * fallback so a renamed department still gets a sensible icon rather than
 * the generic one.
 */
export function getDepartmentIcon(
  slug: string | null | undefined,
  name?: string | null,
): DepartmentIcon {
  if (slug && DEPARTMENT_ICONS[slug]) {
    return DEPARTMENT_ICONS[slug];
  }

  if (name) {
    const match = Object.entries(DEPARTMENT_ICONS).find(([key]) =>
      key.includes(name.toLowerCase().replace(/\s+/g, "-").slice(0, 8)),
    );
    if (match) return match[1];
  }

  return FALLBACK_DEPARTMENT_ICON;
}
