let lockDepth = 0;
let savedScrollY = 0;

export function lockBodyScroll(doc: Document): void {
  if (lockDepth++ > 0) return;
  savedScrollY = doc.defaultView?.scrollY ?? 0;
  const body = doc.body;
  body.style.position = 'fixed';
  body.style.top = `-${savedScrollY}px`;
  body.style.width = '100%';
}

export function unlockBodyScroll(doc: Document): void {
  if (lockDepth === 0 || --lockDepth > 0) return;
  const body = doc.body;
  body.style.position = '';
  body.style.top = '';
  body.style.width = '';
  doc.defaultView?.scrollTo({ top: savedScrollY, behavior: 'instant' as ScrollBehavior });
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function trapTab(event: KeyboardEvent, container: HTMLElement): void {
  if (event.key !== 'Tab' || event.defaultPrevented) return;
  const items = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(el => el.offsetParent !== null);
  if (items.length === 0) { event.preventDefault(); return; }
  const first = items[0];
  const last = items[items.length - 1];
  const active = container.ownerDocument.activeElement;
  if (event.shiftKey && (active === first || !container.contains(active))) { event.preventDefault(); last.focus(); }
  else if (!event.shiftKey && (active === last || !container.contains(active))) { event.preventDefault(); first.focus(); }
}
