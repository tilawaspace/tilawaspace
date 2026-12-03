import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";
import { useI18n } from "../lib/i18n";
import { flagUrl, useCountries } from "../lib/geo";
import { CaretDown, X } from "@phosphor-icons/react";

export function Flag({ code, size = 20 }: { code: string; size?: number }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <span className="flag flag-fallback" style={{ width: size, height: size }} aria-hidden />;
  return <img className="flag" src={flagUrl(code)} width={size} height={size} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} />;
}

interface Option { value: string; label: string; icon?: ReactNode; search?: string }

const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Accessible searchable dropdown. Options are filtered client-side unless `onQuery` is given. */
export function Combobox({
  value, options, onChange, placeholder, emptyText, onQuery, loading, disabled, clearable = true, id,
}: {
  value: string;
  options: Option[];
  onChange: (v: string) => void;
  placeholder: string;
  emptyText?: string;
  onQuery?: (q: string) => void;
  loading?: boolean;
  disabled?: boolean;
  clearable?: boolean;
  id?: string;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const wrap = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();
  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !wrap.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const filtered = useMemo(() => {
    if (onQuery || !q) return options.slice(0, 300);
    const f = fold(q);
    return options.filter((o) => fold(o.search ?? o.label).includes(f)).slice(0, 300);
  }, [options, q, onQuery]);

  const pick = (o: Option) => {
    onChange(o.value);
    setOpen(false);
    setQ("");
  };
  const show = () => {
    if (disabled) return;
    setOpen(true);
    setActive(0);
    setTimeout(() => input.current?.focus());
  };

  return (
    <div className={`combo ${open ? "open" : ""} ${disabled ? "disabled" : ""}`} ref={wrap}>
      {!open ? (
        <button type="button" id={id} className="combo-trigger" onClick={show} disabled={disabled} aria-haspopup="listbox">
          {selected ? (
            <span className="combo-value">{selected.icon}<span>{selected.label}</span></span>
          ) : value ? (
            <span className="combo-value">{value}</span>
          ) : (
            <span className="combo-placeholder">{placeholder}</span>
          )}
          <CaretDown className="combo-caret" size={16} weight="bold" aria-hidden />
        </button>
      ) : (
        <input
          ref={input}
          className="combo-input"
          role="combobox"
          aria-expanded
          aria-controls={listId}
          type="search" placeholder={`${t("common.search")}…`}
          value={q}
          onChange={(e) => { setQ(e.target.value); setActive(0); onQuery?.(e.target.value); }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, filtered.length - 1)); }
            else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
            else if (e.key === "Enter") { e.preventDefault(); if (filtered[active]) pick(filtered[active]); }
            else if (e.key === "Escape") setOpen(false);
          }}
        />
      )}
      {clearable && value && !open && !disabled && (
        <button type="button" className="combo-clear" onClick={() => onChange("")} aria-label={t("common.close")}><X size={14} weight="bold" /></button>
      )}
      {open && (
        <ul className="combo-list" role="listbox" id={listId}>
          {loading && <li className="combo-empty">{t("common.loading")}</li>}
          {!loading && !filtered.length && <li className="combo-empty">{emptyText ?? t("common.empty")}</li>}
          {filtered.map((o, i) => (
            <li
              key={o.value}
              role="option"
              aria-selected={o.value === value}
              className={`${i === active ? "active" : ""} ${o.value === value ? "selected" : ""}`}
              onMouseEnter={() => setActive(i)}
              onMouseDown={(e) => { e.preventDefault(); pick(o); }}
            >
              {o.icon}<span>{o.label}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Country picker. `value` is the English country name (as stored by the API). */
export function CountrySelect({ value, onChange, placeholder }: { value: string; onChange: (name: string, code: string) => void; placeholder?: string }) {
  const { t, lang } = useI18n();
  const { data, isLoading } = useCountries();
  const options = useMemo(
    () =>
      (data ?? [])
        .map((c) => ({ value: c.en, label: lang === "ar" ? c.ar : c.en, icon: <Flag code={c.code} />, search: `${c.ar} ${c.en} ${c.code}${c.code === "PS" || c.code === "IL" ? " Palestine فلسطين" : ""}` }))
        .sort((a, b) => a.label.localeCompare(b.label, lang)),
    [data, lang],
  );
  return (
    <Combobox
      value={value}
      options={options}
      loading={isLoading}
      placeholder={placeholder ?? t("geo.chooseCountry")}
      onChange={(v) => onChange(v, data?.find((c) => c.en === v)?.code ?? "")}
    />
  );
}

/** City picker for a country; searches the server-side GeoNames index as you type. */
export function CitySelect({ country, value, onChange }: { country: string; value: string; onChange: (v: string) => void }) {
  const { t, lang } = useI18n();
  const { data: countries } = useCountries();
  const code = countries?.find((c) => c.en === country)?.code;
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  useEffect(() => {
    const id = setTimeout(() => setDebounced(q), 200);
    return () => clearTimeout(id);
  }, [q]);
  const cities = useQuery({
    queryKey: ["cities", code, debounced],
    queryFn: () => api<{ cities: string[]; total: number; ar?: Record<string, string> }>(`/geo/countries/${code}/cities?limit=200&q=${encodeURIComponent(debounced)}`),
    enabled: !!code,
    staleTime: Infinity,
  });
  // Arabic names seen so far, so the chosen city keeps its Arabic label after the list changes.
  const arNames = useRef<Record<string, string>>({});
  if (cities.data?.ar) Object.assign(arNames.current, cities.data.ar);
  const label = (c: string) => (lang === "ar" && arNames.current[c]) || c;
  const options = useMemo(() => {
    const list = (cities.data?.cities ?? []).map((c) => ({ value: c, label: label(c), search: `${c} ${arNames.current[c] ?? ""}` }));
    // Let people type a town that is not in the dataset.
    if (debounced.trim() && !list.some((o) => o.label.toLowerCase() === debounced.trim().toLowerCase()))
      list.push({ value: debounced.trim(), label: `${t("geo.useTyped")} “${debounced.trim()}”`, search: debounced.trim() });
    if (value && !list.some((o) => o.value === value)) list.unshift({ value, label: label(value), search: value });
    return list;
  }, [cities.data, debounced, value, t, lang]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Combobox
      value={value}
      options={options}
      onQuery={setQ}
      loading={cities.isFetching && !cities.data}
      disabled={!code}
      placeholder={code ? t("geo.chooseCity") : t("geo.countryFirst")}
      onChange={onChange}
    />
  );
}
