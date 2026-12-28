import { useEffect, useRef } from "react";

/** Returns the first and last focusable elements inside `root`. */
function focusables(root: HTMLElement): HTMLElement[] {
  const nodes = root.querySelectorAll<HTMLElement>(
    'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])',
  );
  return [...nodes];
}

/**
 * Traps Tab focus inside the ref'd container while `active` is true, moves
 * focus to the first focusable element on open and restores it on close.
 *
 * @param active Whether the dialog is currently open.
 * @returns Ref to attach to the dialog container.
 *
 * @example
 * ```tsx
 * function Menu() {
 *   const ref = useFocusTrap(true)
 *   return <div role="dialog" aria-modal="true" ref={ref}>...</div>
 * }
 * ```
 */
export function useFocusTrap<T extends HTMLElement = HTMLDivElement>(active: boolean) {
  const ref = useRef<T | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!active || !el) return;
    const previous = document.activeElement as HTMLElement | null;
    const first = focusables(el)[0];
    first?.focus();

    /** Cycles Tab focus inside the container and closes on Escape. */
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Tab") {
        const list = focusables(el!);
        if (list.length === 0) return;
        const firstEl = list[0];
        const lastEl = list[list.length - 1];
        if (e.shiftKey && document.activeElement === firstEl) {
          e.preventDefault();
          lastEl.focus();
        } else if (!e.shiftKey && document.activeElement === lastEl) {
          e.preventDefault();
          firstEl.focus();
        }
      }
    }

    el.addEventListener("keydown", onKeyDown);
    return () => {
      el.removeEventListener("keydown", onKeyDown);
      previous?.focus();
    };
  }, [active]);

  return ref;
}
