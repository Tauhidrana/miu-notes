"use client";

import { Toaster as SonnerToaster, toast } from "sonner";

/**
 * Toast notifications.
 *
 * Sonner renders them into a portal at the end of the body, so a toast can
 * be fired from a server action response without threading a provider
 * through the tree.
 *
 * The position is offset upwards on mobile so the toasts clear the bottom
 * tab bar.
 */
export function Toaster() {
  return (
    <SonnerToaster
      position="top-center"
      offset={16}
      closeButton
      duration={4200}
      toastOptions={{
        classNames: {
          toast:
            "group rounded-xl border border-line bg-bg-raised text-ink shadow-lg text-sm font-medium",
          description: "text-muted",
          actionButton:
            "bg-accent text-on-accent rounded-lg text-xs font-semibold px-3 h-8",
          cancelButton:
            "bg-bg-inset text-muted rounded-lg text-xs font-semibold px-3 h-8",
          success: "[&_[data-icon]]:text-success",
          error: "[&_[data-icon]]:text-danger",
        },
      }}
    />
  );
}

export { toast };
