import { useBackClose } from "../lib/useBackClose";
import { useEffect, useRef, type ReactNode } from "react";

/**
 * Mobile bottom sheet that closes by swiping down (or tapping outside / pressing Escape).
 * The drag starts only when the sheet is scrolled to the top and the finger moves down,
 * so taps on links and scrolling long content keep working.
 */
export function BottomSheet({ onClose, label, children }: { onClose: () => void; label: string; children: ReactNode }) {
  const sheet = useRef<HTMLDivElement>(null);
  const backdrop = useRef<HTMLDivElement>(null);
  const closing = useRef(false);

  const close = () => {
    if (closing.current) return;
    closing.current = true;
    const el = sheet.current;
    if (el) {
      el.style.transition = "transform 0.2s ease-in";
      el.style.transform = "translateY(100%)";
    }
    if (backdrop.current) { backdrop.current.style.transition = "background-color 0.2s"; backdrop.current.style.backgroundColor = "rgba(10, 20, 15, 0)"; }
    setTimeout(onClose, 190);
  };
  useBackClose(true, close);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden"; // the page behind does not scroll while the sheet is open
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prevOverflow; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const el = sheet.current;
    if (!el) return;
    let startY = 0, startT = 0, dy = 0, dragging = false, tracking = false, moved = false;
    const setY = (y: number) => {
      el.style.transform = `translateY(${y}px)`;
      // Only the dimmed background fades while dragging; the sheet itself stays fully opaque.
      if (backdrop.current) backdrop.current.style.backgroundColor = `rgba(10, 20, 15, ${(0.45 * Math.max(0.2, 1 - y / (el.offsetHeight || 400))).toFixed(3)})`;
    };
    const onStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      startY = e.touches[0].clientY; startT = performance.now(); dy = 0;
      tracking = true; dragging = false; moved = false;
      el.style.transition = "none";
    };
    const onMove = (e: TouchEvent) => {
      if (!tracking) return;
      dy = e.touches[0].clientY - startY;
      if (Math.abs(dy) > 6) moved = true;
      if (!dragging) {
        // Begin dragging only downward and only from the top of the sheet's content.
        if (dy > 8 && el.scrollTop <= 0) dragging = true;
        else if (dy < -4 || el.scrollTop > 0) { tracking = false; return; }
        else return;
      }
      e.preventDefault();
      setY(Math.max(0, dy));
    };
    const onEnd = () => {
      if (!tracking) return;
      tracking = false;
      if (!dragging) return;
      const velocity = dy / Math.max(1, performance.now() - startT); // px per ms
      if (dy > Math.min(120, el.offsetHeight * 0.3) || velocity > 0.4) close();
      else {
        el.style.transition = "transform 0.2s ease-out";
        setY(0);
      }
    };
    // A drag must not also count as a tap on a link inside the sheet.
    const onClick = (e: MouseEvent) => { if (moved && dragging) { e.preventDefault(); e.stopPropagation(); } };
    el.addEventListener("touchstart", onStart, { passive: true });
    el.addEventListener("touchmove", onMove, { passive: false });
    el.addEventListener("touchend", onEnd);
    el.addEventListener("touchcancel", onEnd);
    el.addEventListener("click", onClick, true);
    return () => {
      el.removeEventListener("touchstart", onStart);
      el.removeEventListener("touchmove", onMove);
      el.removeEventListener("touchend", onEnd);
      el.removeEventListener("touchcancel", onEnd);
      el.removeEventListener("click", onClick, true);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="sheet-backdrop" ref={backdrop} onClick={close}>
      <div className="sheet" ref={sheet} role="dialog" aria-modal="true" aria-label={label} onClick={(e) => e.stopPropagation()}>
        <button type="button" className="sheet-grip" aria-label={label} onClick={close} />
        {children}
      </div>
    </div>
  );
}
