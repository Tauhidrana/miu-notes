import {
  Atom,
  BatteryCharging,
  BookOpen,
  Building2,
  Car,
  Cpu,
  Gauge,
  Landmark,
  ScrollText,
  Syringe,
  Thermometer,
  Wrench,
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
 * `tone` is the tint of the container the icon sits in. The hues are chosen
 * to stay inside the brand: each is a soft, desaturated wash rather than a
 * saturated colour, so the grid reads as one system.
 */
export type DepartmentIcon = {
  icon: LucideIcon;
  /** Soft background tint for the icon container. */
  tint: string;
  /** Icon colour on that tint. */
  color: string;
};

export const DEPARTMENT_ICONS: Record<string, DepartmentIcon> = {
  "civil-engineering": {
    icon: Building2,
    tint: "bg-amber-50 dark:bg-amber-950/40",
    color: "text-amber-600 dark:text-amber-400",
  },
  "computer-science-technology": {
    icon: Cpu,
    tint: "bg-blue-50 dark:bg-blue-950/40",
    color: "text-blue-600 dark:text-blue-400",
  },
  "electrical-engineering": {
    icon: BatteryCharging,
    tint: "bg-yellow-50 dark:bg-yellow-950/40",
    color: "text-yellow-600 dark:text-yellow-400",
  },
  "mechanical-engineering": {
    icon: Wrench,
    tint: "bg-slate-100 dark:bg-slate-800/60",
    color: "text-slate-600 dark:text-slate-300",
  },
  "electronics-technology": {
    icon: Atom,
    tint: "bg-violet-50 dark:bg-violet-950/40",
    color: "text-violet-600 dark:text-violet-400",
  },
  "power-technology": {
    icon: Gauge,
    tint: "bg-cyan-50 dark:bg-cyan-950/40",
    color: "text-cyan-600 dark:text-cyan-400",
  },
  "architecture-interior-design": {
    icon: Landmark,
    tint: "bg-rose-50 dark:bg-rose-950/40",
    color: "text-rose-600 dark:text-rose-400",
  },
  "automobile-technology": {
    icon: Car,
    tint: "bg-indigo-50 dark:bg-indigo-950/40",
    color: "text-indigo-600 dark:text-indigo-400",
  },
  "refrigeration-air-conditioning": {
    icon: Thermometer,
    tint: "bg-teal-50 dark:bg-teal-950/40",
    color: "text-teal-600 dark:text-teal-400",
  },
  "electromedical-technology": {
    icon: Syringe,
    tint: "bg-pink-50 dark:bg-pink-950/40",
    color: "text-pink-600 dark:text-pink-400",
  },
  "instrumentation-process-control": {
    icon: ScrollText,
    tint: "bg-orange-50 dark:bg-orange-950/40",
    color: "text-orange-600 dark:text-orange-400",
  },
  "tourism-hospitality-management": {
    icon: BookOpen,
    tint: "bg-emerald-50 dark:bg-emerald-950/40",
    color: "text-emerald-600 dark:text-emerald-400",
  },
  "non-departmental": {
    icon: BookOpen,
    tint: "bg-slate-100 dark:bg-slate-800/60",
    color: "text-slate-600 dark:text-slate-300",
  },
};

/** The fallback used when a department has no entry in the map. */
export const FALLBACK_DEPARTMENT_ICON: DepartmentIcon = {
  icon: BookOpen,
  tint: "bg-slate-100 dark:bg-slate-800/60",
  color: "text-slate-600 dark:text-slate-300",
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
