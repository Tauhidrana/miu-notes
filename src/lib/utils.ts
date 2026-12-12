import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merges class names.
 *
 * `clsx` resolves the conditional syntax and `tailwind-merge` removes the
 * conflicting Tailwind utilities, so a component's own classes always win
 * over the ones a caller passes in.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
