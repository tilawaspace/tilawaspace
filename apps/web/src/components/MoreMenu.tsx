import { useEffect, useRef, useState, type ReactNode } from "react";
import { DotsThree } from "@phosphor-icons/react";
import { BottomSheet } from "./BottomSheet";

export interface MoreItem { key: string; icon: ReactNode; label: string; onSelect: () => void; danger?: boolean }

const isSmall = () => typeof window !== "undefined" && window.matchMedia("(max-width: 760px)").matches;

/** "⋯" button: a dropdown on desktop, a swipeable bottom sheet on phones. */
export function MoreMenu({ label, items, className = "" }: { label: string; items: MoreItem[]; className?: string }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open || isSmall()) return;
    const onDoc = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDoc); document.removeEventListener("keydown", onKey); };
  }, [open]);
  if (!items.length) return null;
  const list = (
    <div className="pm-items" role="menu">
      {items.map((i) => (
        <button key={i.key} role="menuitem" className={i.danger ? "danger-item" : ""} onClick={() => { setOpen(false); i.onSelect(); }}>
          {i.icon} {i.label}
        </button>
      ))}
    </div>
  );
  return (
    <div className={`pm-wrap ${className}`} ref={wrap}>
      <button type="button" className="pm-btn" onClick={() => setOpen(!open)} aria-haspopup="menu" aria-expanded={open} aria-label={label} title={label}>
        <DotsThree size={22} weight="bold" />
      </button>
      {open && (isSmall() ? <BottomSheet onClose={() => setOpen(false)} label={label}>{list}</BottomSheet> : <div className="pm-dropdown">{list}</div>)}
    </div>
  );
}
