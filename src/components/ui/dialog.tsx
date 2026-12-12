"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Dialog and bottom sheet.
 *
 * Both are built on the Radix primitive, which handles the focus trap, the
 * escape key, the scroll lock and the `aria-modal` wiring. On a phone the
 * sheet slides up from the bottom edge, where the thumb is; on a wider
 * screen it becomes a centred dialog.
 */

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

export function DialogContent({
  className,
  children,
  title,
  description,
  hideClose = false,
  variant = "dialog",
}: {
  className?: string;
  children: React.ReactNode;
  title: string;
  description?: string;
  hideClose?: boolean;
  variant?: "dialog" | "sheet";
}) {
  const isSheet = variant === "sheet";

  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay
        className={cn(
          "fixed inset-0 z-50 bg-ink/40 backdrop-blur-[2px]",
          "data-[state=open]:animate-[miu-fade-in_var(--duration-base)_var(--ease-out)]",
        )}
      />

      <DialogPrimitive.Content
        className={cn(
          "fixed z-50 bg-bg-raised shadow-xl focus:outline-none",
          "data-[state=open]:animate-[miu-slide-up_var(--duration-base)_var(--ease-out)]",
          isSheet
            ? [
                "inset-x-0 bottom-0 max-h-[88dvh] overflow-y-auto",
                "rounded-t-2xl border-t border-line",
                "pb-[max(1.25rem,env(safe-area-inset-bottom))]",
              ]
            : [
                "left-1/2 top-1/2 max-h-[88dvh] w-[calc(100%-2rem)] max-w-lg",
                "-translate-x-1/2 -translate-y-1/2 overflow-y-auto",
                "rounded-xl border border-line",
              ],
          className,
        )}
      >
        {/* A grab handle gives the sheet an obvious drag affordance. */}
        {isSheet ? (
          <div
            aria-hidden="true"
            className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-line-strong"
          />
        ) : null}

        <div className="flex items-start justify-between gap-4 px-5 pb-2 pt-5">
          <div className="min-w-0">
            <DialogPrimitive.Title className="text-base font-bold tracking-tight text-ink">
              {title}
            </DialogPrimitive.Title>
            {description ? (
              <DialogPrimitive.Description className="mt-1 text-sm leading-relaxed text-muted">
                {description}
              </DialogPrimitive.Description>
            ) : null}
          </div>

          {!hideClose ? (
            <DialogPrimitive.Close
              className="-mr-1.5 -mt-1 inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-bg-inset hover:text-ink"
              aria-label="Close"
            >
              <X aria-hidden="true" className="size-4.5" />
            </DialogPrimitive.Close>
          ) : null}
        </div>

        <div className="px-5 pb-5">{children}</div>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
