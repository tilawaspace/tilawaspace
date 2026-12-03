import { useEffect, useState, type ReactNode } from "react";
import { Coins } from "@phosphor-icons/react";
import { useI18n } from "../lib/i18n";
import { Field, PageHeader, Tabs } from "../components/ui";
import {
  CROPS_NISAB_KG, FITR_KG, GOLD_NISAB_G, SILVER_NISAB_G, camelsZakat, cattleZakat, cropsZakat, fitrZakat, moneyZakat,
  rikazZakat, sharesZakat, sheepZakat, tradeZakat, type Due, type Irrigation,
} from "../lib/zakat";

type Tab = "money" | "trade" | "shares" | "crops" | "livestock" | "rikaz" | "fitr";
const PRICES_KEY = "tilawa.zakat.prices";

const ANIMALS: Record<string, [string, string]> = {
  sheep: ["شاة", "sheep/goat"],
  bintMakhad: ["بنت مخاض (ناقة أتمّت سنة)", "bint makhad (1-year-old she-camel)"],
  bintLabun: ["بنت لبون (ناقة أتمّت سنتين)", "bint labun (2-year-old she-camel)"],
  hiqqah: ["حِقّة (ناقة أتمّت ثلاث سنين)", "hiqqah (3-year-old she-camel)"],
  jadhaah: ["جَذَعة (ناقة أتمّت أربع سنين)", "jadha'ah (4-year-old she-camel)"],
  tabi: ["تبيع (عجل أتمّ سنة)", "tabi' (1-year-old calf)"],
  musinnah: ["مُسِنّة (بقرة أتمّت سنتين)", "musinnah (2-year-old cow)"],
};

function NumberInput({ label, value, onChange, hint }: { label: ReactNode; value: number; onChange: (v: number) => void; hint?: ReactNode }) {
  return (
    <Field label={label} hint={hint}>
      <input type="number" inputMode="decimal" min={0} value={value || ""} placeholder="0" onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))} />
    </Field>
  );
}

/** Zakat calculator: money, gold & silver, trade goods, shares, crops, livestock, treasure, zakat al-fitr. */
export function ZakatPage() {
  const { lang } = useI18n();
  const L = (ar: string, en: string) => (lang === "ar" ? ar : en);
  const fmt = (n: number, d = 2) => n.toLocaleString(lang === "ar" ? "ar-EG" : "en-US", { maximumFractionDigits: d });
  const [tab, setTab] = useState<Tab>("money");
  const saved = (() => { try { return JSON.parse(localStorage.getItem(PRICES_KEY) ?? "{}"); } catch { return {}; } })();
  const [goldPrice, setGoldPrice] = useState<number>(saved.goldPrice ?? 0);
  const [silverPrice, setSilverPrice] = useState<number>(saved.silverPrice ?? 0);
  const [currency, setCurrency] = useState<string>(saved.currency ?? "");
  useEffect(() => { try { localStorage.setItem(PRICES_KEY, JSON.stringify({ goldPrice, silverPrice, currency })); } catch { /* private mode */ } }, [goldPrice, silverPrice, currency]);
  const cur = currency ? ` ${currency}` : "";

  const [m, setM] = useState({ cash: 0, bank: 0, receivables: 0, stocks: 0, other: 0, gold24: 0, gold21: 0, gold18: 0, silver: 0, debts: 0, basis: "gold" as "gold" | "silver" });
  const [tr, setTr] = useState({ inventory: 0, cash: 0, receivables: 0, liabilities: 0 });
  const [sh, setSh] = useState({ trading: 0, longTerm: 0, ratio: 25 });
  const [cr, setCr] = useState({ kg: 0, irrigation: "rain" as Irrigation });
  const [lv, setLv] = useState({ camels: 0, cattle: 0, sheep: 0 });
  const [rk, setRk] = useState({ treasure: 0, minerals: 0 });
  const [ft, setFt] = useState({ persons: 1, price: 0 });

  const needPrice = goldPrice <= 0 && <p className="small" style={{ color: "var(--danger, #b42318)" }}>{L("أدخل سعر جرام الذهب أولًا لحساب النصاب.", "Enter the price of one gram of gold first to work out the nisab.")}</p>;
  const Result = ({ due, zakat, nisab, extra }: { due: boolean; zakat: number; nisab?: number; extra?: ReactNode }) => (
    <div className={`zakat-result ${due ? "due" : ""}`}>
      {nisab != null && nisab > 0 && <div className="small muted">{L("النصاب", "Nisab")}: {fmt(nisab)}{cur}</div>}
      <div className="zakat-amount">{due ? <>{L("الزكاة الواجبة", "Zakat due")}: <strong>{fmt(zakat)}{cur}</strong></> : L("لم يبلغ المال النصاب — لا زكاة عليه.", "Below the nisab — no zakat is due.")}</div>
      {extra}
    </div>
  );
  const dueText = (d: Due) => d.length ? d.map(([c, k]) => `${fmt(c, 0)} × ${L(ANIMALS[k][0], ANIMALS[k][1])}`).join(L(" و ", " and ")) : L("لم تبلغ النصاب", "Below the nisab");

  const prices = (
    <section className="card stack-sm">
      <h3>{L("الأسعار اليوم", "Today's prices")}</h3>
      <div className="grid-2">
        <NumberInput label={L("سعر جرام الذهب عيار 24", "Price of 1 g of 24k gold")} value={goldPrice} onChange={setGoldPrice} />
        <NumberInput label={L("سعر جرام الفضة", "Price of 1 g of silver")} value={silverPrice} onChange={setSilverPrice} />
      </div>
      <Field label={L("العملة (اختياري)", "Currency (optional)")}><input value={currency} maxLength={10} onChange={(e) => setCurrency(e.target.value)} placeholder={L("مثال: جنيه", "e.g. USD")} /></Field>
      <p className="small muted">{L(`نصاب الذهب ${GOLD_NISAB_G} جرامًا عيار 24، ونصاب الفضة ${SILVER_NISAB_G} جرامًا. خذ السعر من محل ذهب أو موقع موثوق.`, `Nisab: ${GOLD_NISAB_G} g of 24k gold or ${SILVER_NISAB_G} g of silver. Use today's price from a jeweller or a trusted site.`)}</p>
    </section>
  );

  const money = moneyZakat({ ...m, goldPrice, silverPrice });
  const trade = tradeZakat({ ...tr, goldPrice });
  const shares = sharesZakat(sh.trading, sh.longTerm, sh.ratio, goldPrice);
  const crops = cropsZakat(cr.kg, cr.irrigation);
  const rikaz = rikazZakat(rk.treasure, rk.minerals, goldPrice);
  const fitr = fitrZakat(ft.persons, ft.price);

  return (
    <div className="narrow stack">
      <PageHeader title={<span className="row gap-sm"><Coins size={26} weight="duotone" /> {L("حاسبة الزكاة", "Zakat calculator")}</span>} subtitle={L("احسب زكاة مالك وذهبك وتجارتك وزروعك وأنعامك وزكاة الفطر.", "Work out the zakat on your money, gold, trade, crops, livestock and zakat al-fitr.")} />
      <Tabs<Tab> value={tab} onChange={setTab} items={[
        { value: "money", label: L("المال والذهب", "Money & gold") }, { value: "trade", label: L("التجارة", "Trade") },
        { value: "shares", label: L("الأسهم", "Shares") }, { value: "crops", label: L("الزروع", "Crops") },
        { value: "livestock", label: L("الأنعام", "Livestock") }, { value: "rikaz", label: L("الركاز والمعادن", "Treasure") },
        { value: "fitr", label: L("زكاة الفطر", "Zakat al-Fitr") },
      ]} />

      {["money", "trade", "shares", "rikaz"].includes(tab) && prices}

      {tab === "money" && (
        <section className="card stack-sm">
          <h3>{L("النقود والمدخرات", "Cash and savings")}</h3>
          <div className="grid-2">
            <NumberInput label={L("النقود في اليد", "Cash in hand")} value={m.cash} onChange={(v) => setM({ ...m, cash: v })} />
            <NumberInput label={L("الأرصدة البنكية والودائع", "Bank balances and deposits")} value={m.bank} onChange={(v) => setM({ ...m, bank: v })} />
            <NumberInput label={L("ديون لك مرجوّة السداد", "Money owed to you (expected back)")} value={m.receivables} onChange={(v) => setM({ ...m, receivables: v })} />
            <NumberInput label={L("أسهم وصناديق للمتاجرة", "Shares and funds held for trading")} value={m.stocks} onChange={(v) => setM({ ...m, stocks: v })} />
            <NumberInput label={L("أموال أخرى (جمعيات، عملات…)", "Other money (savings circles, currencies…)")} value={m.other} onChange={(v) => setM({ ...m, other: v })} />
          </div>
          <h3>{L("الذهب والفضة (بالجرام)", "Gold and silver (grams)")}</h3>
          <div className="grid-2">
            <NumberInput label={L("ذهب عيار 24", "24k gold")} value={m.gold24} onChange={(v) => setM({ ...m, gold24: v })} />
            <NumberInput label={L("ذهب عيار 21", "21k gold")} value={m.gold21} onChange={(v) => setM({ ...m, gold21: v })} />
            <NumberInput label={L("ذهب عيار 18", "18k gold")} value={m.gold18} onChange={(v) => setM({ ...m, gold18: v })} />
            <NumberInput label={L("فضة", "Silver")} value={m.silver} onChange={(v) => setM({ ...m, silver: v })} />
          </div>
          <p className="small muted">{L("حليّ المرأة المعدّ للبس: يرى جمهور العلماء ألّا زكاة فيه، ويرى الحنفية وجوبها. أدخله إن أردت الأحوط.", "Jewellery worn by a woman: most scholars see no zakat on it; the Hanafis say it is due. Include it to be on the safe side.")}</p>
          <NumberInput label={L("ديون عليك حالّة (تُخصم)", "Debts you owe now (deducted)")} value={m.debts} onChange={(v) => setM({ ...m, debts: v })} />
          <Field label={L("حساب النصاب على", "Nisab based on")}>
            <select value={m.basis} onChange={(e) => setM({ ...m, basis: e.target.value as "gold" | "silver" })}>
              <option value="gold">{L("الذهب (85 جرامًا)", "Gold (85 g)")}</option>
              <option value="silver">{L("الفضة (595 جرامًا) — أنفع للفقراء", "Silver (595 g) — better for the poor")}</option>
            </select>
          </Field>
          {needPrice}
          <Result due={money.due} zakat={money.zakat} nisab={money.nisab} extra={<div className="small muted">{L("صافي المال", "Net wealth")}: {fmt(money.net)}{cur}</div>} />
        </section>
      )}

      {tab === "trade" && (
        <section className="card stack-sm">
          <h3>{L("عروض التجارة", "Trade goods")}</h3>
          <div className="grid-2">
            <NumberInput label={L("قيمة البضاعة بسعر البيع اليوم", "Stock value at today's selling price")} value={tr.inventory} onChange={(v) => setTr({ ...tr, inventory: v })} />
            <NumberInput label={L("النقد لدى التجارة", "Business cash")} value={tr.cash} onChange={(v) => setTr({ ...tr, cash: v })} />
            <NumberInput label={L("ديون مرجوّة على العملاء", "Collectable customer debts")} value={tr.receivables} onChange={(v) => setTr({ ...tr, receivables: v })} />
            <NumberInput label={L("ديون حالّة على التجارة", "Business debts due now")} value={tr.liabilities} onChange={(v) => setTr({ ...tr, liabilities: v })} />
          </div>
          <p className="small muted">{L("لا زكاة في الأصول الثابتة (المحل، الأجهزة، السيارات المستخدمة في العمل)، والعقار المعدّ للبيع يُحسب ضمن البضاعة.", "No zakat on fixed assets (premises, equipment, work vehicles); property held for sale counts as stock.")}</p>
          {needPrice}
          <Result due={trade.due} zakat={trade.zakat} nisab={trade.nisab} />
        </section>
      )}

      {tab === "shares" && (
        <section className="card stack-sm">
          <h3>{L("الأسهم والاستثمارات", "Shares and investments")}</h3>
          <NumberInput label={L("أسهم للمضاربة (القيمة السوقية)", "Shares held for trading (market value)")} value={sh.trading} onChange={(v) => setSh({ ...sh, trading: v })} />
          <NumberInput label={L("أسهم للاستثمار طويل الأجل (القيمة السوقية)", "Long-term shares (market value)")} value={sh.longTerm} onChange={(v) => setSh({ ...sh, longTerm: v })} />
          <NumberInput label={L("نسبة الأصول الزكوية في الشركة %", "Company's zakatable assets %")} value={sh.ratio} onChange={(v) => setSh({ ...sh, ratio: Math.min(100, v) })} hint={L("من القوائم المالية للشركة؛ إن لم تعرفها فالتقدير الشائع 25%.", "From the company's financial statements; 25% is a common estimate if unknown.")} />
          {needPrice}
          <Result due={shares.due} zakat={shares.zakat} nisab={shares.nisab} extra={<div className="small muted">{L("الوعاء الزكوي", "Zakatable base")}: {fmt(shares.base)}{cur}</div>} />
        </section>
      )}

      {tab === "crops" && (
        <section className="card stack-sm">
          <h3>{L("الزروع والثمار", "Crops and fruits")}</h3>
          <NumberInput label={L("وزن المحصول بالكيلوجرام", "Harvest weight (kg)")} value={cr.kg} onChange={(v) => setCr({ ...cr, kg: v })} hint={L(`النصاب خمسة أوسق ≈ ${CROPS_NISAB_KG} كجم، ويُزكّى عند الحصاد.`, `Nisab: 5 awsuq ≈ ${CROPS_NISAB_KG} kg, due at harvest.`)} />
          <Field label={L("طريقة الري", "Irrigation")}>
            <select value={cr.irrigation} onChange={(e) => setCr({ ...cr, irrigation: e.target.value as Irrigation })}>
              <option value="rain">{L("بماء المطر أو الأنهار بلا كلفة — 10%", "Rain or rivers, no cost — 10%")}</option>
              <option value="irrigated">{L("بالآلات أو بكلفة — 5%", "Machines or paid water — 5%")}</option>
              <option value="mixed">{L("بالطريقتين — 7.5%", "Both — 7.5%")}</option>
            </select>
          </Field>
          <Result due={crops.due} zakat={0} extra={crops.due ? <div className="zakat-amount">{L("الزكاة", "Zakat")}: <strong>{fmt(crops.zakatKg)} {L("كجم", "kg")}</strong></div> : undefined} />
        </section>
      )}

      {tab === "livestock" && (
        <section className="card stack-sm">
          <h3>{L("بهيمة الأنعام السائمة", "Grazing livestock")}</h3>
          <p className="small muted">{L("تجب في السائمة التي ترعى أكثر العام، وحال عليها الحول.", "Due on animals that graze most of the year, after a full year.")}</p>
          <div className="grid-2">
            <NumberInput label={L("الإبل", "Camels")} value={lv.camels} onChange={(v) => setLv({ ...lv, camels: v })} hint={L("النصاب 5", "Nisab 5")} />
            <NumberInput label={L("البقر والجاموس", "Cattle and buffalo")} value={lv.cattle} onChange={(v) => setLv({ ...lv, cattle: v })} hint={L("النصاب 30", "Nisab 30")} />
            <NumberInput label={L("الغنم والماعز", "Sheep and goats")} value={lv.sheep} onChange={(v) => setLv({ ...lv, sheep: v })} hint={L("النصاب 40", "Nisab 40")} />
          </div>
          <div className="zakat-result due stack-sm">
            <div>🐪 {L("الإبل", "Camels")}: <strong>{dueText(camelsZakat(lv.camels))}</strong></div>
            <div>🐄 {L("البقر", "Cattle")}: <strong>{dueText(cattleZakat(lv.cattle))}</strong></div>
            <div>🐑 {L("الغنم", "Sheep")}: <strong>{dueText(sheepZakat(lv.sheep))}</strong></div>
          </div>
        </section>
      )}

      {tab === "rikaz" && (
        <section className="card stack-sm">
          <h3>{L("الركاز والمعادن", "Treasure and minerals")}</h3>
          <NumberInput label={L("قيمة الركاز (كنز مدفون)", "Value of buried treasure (rikaz)")} value={rk.treasure} onChange={(v) => setRk({ ...rk, treasure: v })} hint={L("فيه الخُمس 20% دون نصاب أو حول.", "One fifth (20%), no nisab or year needed.")} />
          <NumberInput label={L("قيمة المعادن المستخرجة", "Value of extracted minerals")} value={rk.minerals} onChange={(v) => setRk({ ...rk, minerals: v })} hint={L("ربع العشر 2.5% إذا بلغت النصاب.", "2.5% when it reaches the nisab.")} />
          <div className="zakat-result due stack-sm">
            <div>{L("زكاة الركاز", "Treasure")}: <strong>{fmt(rikaz.treasureZakat)}{cur}</strong></div>
            <div>{L("زكاة المعادن", "Minerals")}: <strong>{rikaz.mineralsDue ? `${fmt(rikaz.mineralsZakat)}${cur}` : L("لم تبلغ النصاب", "Below the nisab")}</strong></div>
          </div>
        </section>
      )}

      {tab === "fitr" && (
        <section className="card stack-sm">
          <h3>{L("زكاة الفطر", "Zakat al-Fitr")}</h3>
          <div className="grid-2">
            <NumberInput label={L("عدد الأفراد (أنت ومن تعول)", "People (you and your dependants)")} value={ft.persons} onChange={(v) => setFt({ ...ft, persons: Math.floor(v) })} />
            <NumberInput label={L("سعر الصاع (≈ 2.5 كجم) من قوت البلد", "Price of one saa' (≈ 2.5 kg) of staple food")} value={ft.price} onChange={(v) => setFt({ ...ft, price: v })} />
          </div>
          <div className="zakat-result due stack-sm">
            <div>{L("طعامًا", "In food")}: <strong>{fmt(fitr.kg)} {L("كجم", "kg")}</strong> ({FITR_KG} {L("كجم للفرد", "kg each")})</div>
            {ft.price > 0 && <div>{L("نقدًا (عند من يجيزه)", "In money (where accepted)")}: <strong>{fmt(fitr.value)}{cur}</strong></div>}
          </div>
          <p className="small muted">{L("تُخرج قبل صلاة العيد، ويجوز تقديمها بيوم أو يومين.", "Give it before the Eid prayer; a day or two earlier is fine.")}</p>
        </section>
      )}

      <p className="small muted">{L("الحاسبة للتيسير والتقريب، وفي المسائل الخاصة استشر أهل العلم. يشترط في زكاة المال مرور حول قمري كامل على بلوغ النصاب.", "This calculator is a helpful estimate; ask a scholar about special cases. Zakat on wealth is due after a full lunar year above the nisab.")}</p>
    </div>
  );
}
