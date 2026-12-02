import { useI18n } from "../lib/i18n";
import { useSurahs } from "../lib/quran";
import { Select } from "./Select";

export interface Ref {
  surahNumber: number | null;
  ayahFrom: number | null;
  ayahTo: number | null;
}

/** Surah + optional ayah range selector, constrained to valid ayah counts. */
export function SurahPicker({ value, onChange, required }: { value: Ref; onChange: (r: Ref) => void; required?: boolean }) {
  const { t, lang } = useI18n();
  const { data: surahs } = useSurahs();
  const surah = value.surahNumber ? surahs?.[value.surahNumber - 1] : undefined;
  const ayahOptions = surah ? Array.from({ length: surah.ayahs }, (_, i) => i + 1) : [];
  return (
    <div className="row wrap gap-sm">
      <label className="field grow">
        <span className="field-label">{t("composer.surah")}</span>
        <Select
          required={required}
          value={value.surahNumber ?? ""}
          onChange={(e) => onChange({ surahNumber: e.target.value ? Number(e.target.value) : null, ayahFrom: null, ayahTo: null })}
        >
          <option value="">{t("composer.noSurah")}</option>
          {surahs?.map((s) => (
            <option key={s.number} value={s.number}>
              {s.number}. {lang === "ar" ? s.nameAr : `${s.nameTranslit} (${s.nameEn})`}
            </option>
          ))}
        </Select>
      </label>
      {surah && (
        <>
          <label className="field">
            <span className="field-label">{t("composer.ayahFrom")}</span>
            <Select
              value={value.ayahFrom ?? ""}
              onChange={(e) => {
                const from = e.target.value ? Number(e.target.value) : null;
                onChange({ ...value, ayahFrom: from, ayahTo: from && value.ayahTo && value.ayahTo < from ? from : value.ayahTo });
              }}
            >
              <option value="">—</option>
              {ayahOptions.map((n) => <option key={n} value={n}>{n}</option>)}
            </Select>
          </label>
          <label className="field">
            <span className="field-label">{t("composer.ayahTo")}</span>
            <Select value={value.ayahTo ?? ""} onChange={(e) => onChange({ ...value, ayahTo: e.target.value ? Number(e.target.value) : null })}>
              <option value="">—</option>
              {ayahOptions.filter((n) => !value.ayahFrom || n >= value.ayahFrom).map((n) => <option key={n} value={n}>{n}</option>)}
            </Select>
          </label>
        </>
      )}
    </div>
  );
}
