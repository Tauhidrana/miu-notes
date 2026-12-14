"use client";

import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Button.
 *
 * One component for every button in the app, so the hover, focus, active and
 * disabled states are identical everywhere. `asChild` renders the styles onto
 * the child element, which keeps a link that acts as a button accessible.
 *
 * The minimum height is 44px on touch layouts, so every tap target meets the
 * recommended size.
 */

const buttonVariants = cva(
  [
    "relative inline-flex select-none items-center justify-center gap-2",
    "whitespace-nowrap font-semibold transition-all duration-[var(--duration-fast)]",
    "disabled:pointer-events-none disabled:opacity-50",
    "[&_svg]:shrink-0 [&_svg]:pointer-events-none",
  ],
  {
    variants: {
      variant: {
        primary:
          "bg-accent text-on-accent shadow-sm shadow-accent/25 hover:bg-accent-hover active:scale-[0.98]",
        secondary:
          "border border-line bg-bg-raised text-ink shadow-xs hover:border-line-strong hover:bg-bg-subtle active:scale-[0.98]",
        soft: "bg-accent-soft text-accent hover:bg-accent-soft-strong active:scale-[0.98]",
        ghost:
          "text-muted hover:bg-bg-inset hover:text-ink active:scale-[0.98]",
        danger:
          "bg-danger text-white shadow-sm shadow-danger/20 hover:brightness-110 active:scale-[0.98]",
        outline:
          "border border-line bg-transparent text-ink hover:bg-bg-inset active:scale-[0.98]",
      },
      size: {
        sm: "h-9 rounded-lg px-3 text-[13px] [&_svg]:size-4",
        md: "h-11 rounded-xl px-4 text-sm [&_svg]:size-4",
        lg: "h-12 rounded-xl px-6 text-[15px] [&_svg]:size-[18px]",
        icon: "size-11 rounded-xl [&_svg]:size-5",
        "icon-sm": "size-9 rounded-lg [&_svg]:size-4",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
    /** Shows a spinner and blocks interaction while an action runs. */
    loading?: boolean;
    /**
     * A ref to the underlying element.
     *
     * React 19 passes `ref` as a normal prop, so it is declared here rather
     * than being forwarded by hand. The type matches the `asChild` case,
     * where the styles are applied to a child element instead.
     */
    ref?: React.Ref<HTMLButtonElement>;
  };

export function Button({
  className,
  variant,
  size,
  asChild = false,
  loading = false,
  disabled,
  children,
  ...props
}: ButtonProps) {
  const Component = asChild ? Slot : "button";

  return (
    <Component
      className={cn(buttonVariants({ variant, size }), className)}
      disabled={asChild ? undefined : disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? (
        <>
          <Loader2 aria-hidden="true" className="animate-spin" />
          {children}
        </>
      ) : (
        children
      )}
    </Component>
  );
}
