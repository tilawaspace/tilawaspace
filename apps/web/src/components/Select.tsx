import {
  Children, Fragment, isValidElement, useEffect, useId, useLayoutEffect, useMemo, useRef, useState,
  type ChangeEvent, type CSSProperties, type KeyboardEvent, type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { CaretDown, Check } from "@phosphor-icons/react";
import { BottomSheet } from "./BottomSheet";

/**
 * Styled replacement for <select>, used everywhere in the site.
 * Drop-in: takes <option> children and calls onChange with an event-like object whose
 * `target.value` is the chosen value, so existing handlers keep working.
 * Desktop: a floating list; phones: a swipeable bottom sheet. Fully keyboard accessible.
 */
interface Opt { value: string; label: ReactNode; text: string; disabled: boolean }

function textOf(node: ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return "";
}

function collect(children: ReactNode, out: Opt[] = []): Opt[] {
  Children.forEach(children, (child) => {
    if (!isValidElement<{ children?: ReactNode; value?: string | number; disabled?: boolean }>(child)) return;
    if (child.type === Fragment) { collect(child.props.children, out); return; }
    if (child.type === "option") {
      const text = textOf(child.props.children);
      out.push({ value: child.props.value !== undefined ? String(child.props.value) : text, label: child.props.children, text, disabled: !!child.props.disabled });
    }
  });
  return out;
}

const isSmall = () => typeof window !== "undefined" && window.matchMedia("(max-width: 760px)").matches;

export interface SelectProps {
  value?: string | number;
  defaultValue?: string | number;
  onChange?: (e: ChangeEvent<HTMLSelectElement>) => void;
  children: ReactNode;
  className?: string;
  disabled?: boolean;
  required?: boolean;
  id?: string;
  title?: string;
  style?: CSSProperties;
  "aria-label"?: string;
}

export function Select({ value, defaultValue, onChange, children, className = "", disabled, required, id, title, style, "aria-label": ariaLabel }: SelectProps) {
  const options = useMemo(() => collect(children), [children]);
  const [inner, setInner] = useState(String(defaultValue ?? options[0]?.value ?? ""));
  const current = value !== undefined ? String(value) : inner;
  const selected = options.find((o) => o.value === current);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [pos, setPos] = useState<{ top: number; left: number; width: number; maxHeight: number; up: boolean } | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: "", at: 0 });
  const listId = useId();
  const [sheet, setSheet] = useState(false);

  const choose = (o: Opt) => {
    if (o.disabled) return;
    setOpen(false);
    trigger.current?.focus();
    if (o.value === current) return;
    if (value === undefined) setInner(o.value);
    const target = { value: o.value, name: undefined };
    onChange?.({ target, currentTarget: target } as unknown as ChangeEvent<HTMLSelectElement>);
  };

  const show = () => {
    if (disabled) return;
    setSheet(isSmall());
    setActive(Math.max(0, options.findIndex((o) => o.value === current)));
    setOpen(true);
  };

  // Desktop list: placed under (or above) the trigger, kept in view while scrolling.
  useLayoutEffect(() => {
    if (!open || sheet) return;
    const place = () => {
      const r = trigger.current?.getBoundingClientRect();
      if (!r) return;
      const below = window.innerHeight - r.bottom - 8;
      const above = r.top - 8;
      const up = below < 220 && above > below;
      const maxHeight = Math.min(320, Math.max(140, up ? above : below));
      setPos({ top: up ? r.top - 4 : r.bottom + 4, left: r.left, width: r.width, maxHeight, up });
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => { window.removeEventListener("resize", place); window.removeEventListener("scroll", place, true); };
  }, [open, sheet]);

  useEffect(() => {
    if (!open || sheet) return;
    const onDoc = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!trigger.current?.contains(t) && !list.current?.contains(t)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open, sheet]);

  // Keep the highlighted option visible.
  useEffect(() => {
    if (!open) return;
    list.current?.querySelector<HTMLElement>(`[data-i="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active, open, pos]);

  const move = (dir: 1 | -1, from = active) => {
    for (let i = from + dir; i >= 0 && i < options.length; i += dir) if (!options[i].disabled) { setActive(i); return; }
  };

  const onKey = (e: KeyboardEvent) => {
    if (disabled) return;
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) { e.preventDefault(); show(); }
      return;
    }
    if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
    else if (e.key === "Home") { e.preventDefault(); move(1, -1); }
    else if (e.key === "End") { e.preventDefault(); move(-1, options.length); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (options[active]) choose(options[active]); }
    else if (e.key === "Escape" || e.key === "Tab") { setOpen(false); }
    else if (e.key.length === 1) {
      // Type to jump to an option.
      const now = Date.now();
      typed.current = { text: (now - typed.current.at < 700 ? typed.current.text : "") + e.key.toLowerCase(), at: now };
      const i = options.findIndex((o) => !o.disabled && o.text.toLowerCase().trim().startsWith(typed.current.text));
      if (i >= 0) setActive(i);
    }
  };

  const items = (
    <ul ref={list} id={listId} role="listbox" className="sel-list" aria-activedescendant={open ? `${listId}-${active}` : undefined}>
      {options.map((o, i) => (
        <li
          key={`${o.value}-${i}`}
          id={`${listId}-${i}`}
          data-i={i}
          data-value={o.value}
          role="option"
          aria-selected={o.value === current}
          aria-disabled={o.disabled || undefined}
          className={`${i === active ? "active" : ""} ${o.value === current ? "selected" : ""} ${o.disabled ? "disabled" : ""}`}
          onMouseEnter={() => setActive(i)}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => choose(o)}
        >
          <span className="sel-label">{o.label}</span>
          {o.value === current && <Check size={16} weight="bold" className="sel-check" />}
        </li>
      ))}
    </ul>
  );

  return (
    <span className={`sel ${className} ${disabled ? "is-disabled" : ""}`} style={style}>
      <button
        ref={trigger}
        type="button"
        id={id}
        className="sel-trigger"
        disabled={disabled}
        title={title}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKey}
      >
        <span className="sel-value">{selected?.label ?? "—"}</span>
        <CaretDown size={14} weight="bold" className="sel-caret" aria-hidden />
      </button>
      {/* Lets the browser's own form validation work for required fields. */}
      {required && <input className="sel-validate" tabIndex={-1} aria-hidden required value={current} onChange={() => {}} onFocus={() => trigger.current?.focus()} />}
      {/* Rendered outside the field's <label>: a tap inside a label would re-open the dropdown. */}
      {open && sheet && createPortal(
        <BottomSheet onClose={() => setOpen(false)} label={ariaLabel ?? title ?? textOf(selected?.label)}>
          <div className="sel-sheet" onKeyDown={onKey}>{items}</div>
        </BottomSheet>,
        document.body,
      )}
      {open && !sheet && pos && createPortal(
        <div
          className={`sel-pop ${pos.up ? "up" : ""}`}
          style={{ top: pos.top, left: pos.left, width: Math.max(pos.width, 160), maxHeight: pos.maxHeight, transform: pos.up ? "translateY(-100%)" : undefined }}
          onKeyDown={onKey}
        >
          {items}
        </div>,
        document.body,
      )}
    </span>
  );
}
