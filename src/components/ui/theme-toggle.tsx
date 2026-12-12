"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/theme-provider";
import { cn } from "@/lib/utils";

/**
 * Light / dark / system switch.
 *
 * Rendered as a three-way segmented control so the current choice is always
 * visible, rather than a single button that toggles between two states and
 * leaves the visitor guessing.
 */
export function ThemeToggle({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  const { preference, setPreference } = useTheme();

  const options = [
    { value: "light" as const, label: "Light", Icon: Sun },
    { value: "dark" as const, label: "Dark", Icon: Moon },
    { value: "system" as const, label: "System", Icon: Monitor },
  ];

  if (compact) {
    // A single icon button that cycles through the three states.
    const current =
      options.find((option) => option.value === preference) ?? options[2];
    const Icon = current.Icon;

    const next =
      preference === "light"
        ? "dark"
        : preference === "dark"
          ? "system"
          : "light";

    return (
      <button
        type="button"
        onClick={() => setPreference(next)}
        aria-label={`Theme: ${current.label}. Switch to ${next}.`}
        title={`Theme: ${current.label}`}
        className={cn(
          "inline-flex size-10 items-center justify-center rounded-xl text-muted transition-colors hover:bg-bg-inset hover:text-ink",
          className,
        )}
      >
        <Icon aria-hidden="true" className="size-[18px]" />
      </button>
    );
  }

  return (
    <div
      role="radiogroup"
      aria-label="Colour theme"
      className={cn(
        "inline-flex items-center gap-0.5 rounded-xl border border-line bg-bg-inset p-0.5",
        className,
      )}
    >
      {options.map(({ value, label, Icon }) => {
        const isActive = preference === value;

        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={isActive}
            onClick={() => setPreference(value)}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-all duration-[var(--duration-fast)]",
              isActive
                ? "bg-bg-raised text-ink shadow-xs"
                : "text-muted hover:text-ink",
            )}
          >
            <Icon aria-hidden="true" className="size-3.5" />
            {label}
          </button>
        );
      })}
    </div>
  );
}
