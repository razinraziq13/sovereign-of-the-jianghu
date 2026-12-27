import { useEffect } from 'react';

// Dialogs can open other dialogs, e.g. Skills → Artifacts.
export function useDialogFocus() {
  useEffect(() => {
    const previous = new WeakMap<HTMLElement, HTMLElement>();
    let active: HTMLElement | undefined;
    const controls = (dialog: HTMLElement) => Array.from(dialog.querySelectorAll<HTMLElement>(
      'button:enabled, input:enabled, select:enabled, textarea:enabled, a[href], [tabindex="0"]',
    )).filter(el => el.getClientRects().length);

    function sync() {
      const dialogs = document.querySelectorAll<HTMLElement>('.modal-overlay');
      const next = dialogs[dialogs.length - 1];
      if (next === active) return;
      const restore = active && previous.get(active);
      active = next;
      if (restore?.isConnected && (!next || next.contains(restore))) {
        restore.focus({ preventScroll: true });
      } else if (next) {
        if (document.activeElement instanceof HTMLElement) previous.set(next, document.activeElement);
        controls(next)[0]?.focus({ preventScroll: true });
      }
    }
    function onKey(event: KeyboardEvent) {
      if (!active || event.defaultPrevented) return;
      if (event.key === 'Escape') {
        active.querySelector<HTMLButtonElement>('button[aria-label="Close"]')?.click();
      } else if (event.key === 'Tab') {
        const list = controls(active);
        const index = list.indexOf(document.activeElement as HTMLElement);
        if (index < 0 || (event.shiftKey ? index === 0 : index === list.length - 1)) {
          event.preventDefault();
          list[event.shiftKey ? list.length - 1 : 0]?.focus();
        }
      }
    }
    const observer = new MutationObserver(sync);
    observer.observe(document.body, { childList: true, subtree: true });
    document.addEventListener('keydown', onKey);
    sync();
    return () => {
      observer.disconnect();
      document.removeEventListener('keydown', onKey);
    };
  }, []);
}
