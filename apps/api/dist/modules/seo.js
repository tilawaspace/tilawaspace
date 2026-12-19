/**
 * Search-engine pages: each public page is served with its own <title>, description, canonical URL,
 * Open Graph / Twitter tags and schema.org structured data (rendered on the server, so Google and link
 * previews see them without running the app). Private pages get "noindex".
 */
import { prisma } from "../lib/prisma.js";
import { config } from "../config.js";
import { SURAHS } from "../data/surahs.js";
import { cityDay, cityDates, cityPath, countryName, findPrayerCity } from "./prayer-cities.js";
const site = () => config.appUrl.replace(/\/$/, "");
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const abs = (u) => (/^https?:\/\//.test(u) ? u : `${site()}${u.startsWith("/") ? "" : "/"}${u}`);
const clip = (s, n = 160) => { const t = s.replace(/\s+/g, " ").trim(); return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t; };
export const BRAND = "مجتمع تلاوة";
const COVER = "/brand/tilawaspace-cover-1200x630.png";
const crumbs = (items) => ({
    "@type": "BreadcrumbList",
    itemListElement: [[BRAND, "/"], ...items].map(([name, p], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${site()}${p}` })),
});
/** Fixed pages: title (≈ 60 chars) and description (≈ 155 chars) written for the results page. */
const STATIC = {
    "/explore": { t: "استكشف التلاوات والخواطر القرآنية | مجتمع تلاوة", d: "استمع إلى تلاوات القرّاء والطلاب، واقرأ الخواطر الإيمانية، وتابع أحدث ما يشاركه أهل القرآن على مجتمع تلاوة.", crumb: "استكشف" },
    "/teachers": { t: "معلمو قرآن موثّقون للتجويد والتحفيظ | مجتمع تلاوة", d: "ابحث عن معلم قرآن موثّق للتجويد والتحفيظ والإجازة، أونلاين أو حضوريًا، للرجال والنساء والأطفال. قارن التقييمات واطلب التسميع.", crumb: "المعلمون" },
    "/institutions": { t: "مراكز تحفيظ القرآن ودور القرآن | مجتمع تلاوة", d: "تعرّف على مراكز تحفيظ القرآن ودور القرآن الموثّقة، وحلقاتها ودوراتها، وتواصل معها مباشرة.", crumb: "المراكز" },
    "/opportunities": { t: "حلقات ودورات قرآنية مجانية ومدفوعة | مجتمع تلاوة", d: "حلقات تحفيظ ودورات تجويد وفرص تعليم القرآن قريبة منك أو أونلاين، مجانية ومدفوعة، لكل الأعمار.", crumb: "الفرص" },
    "/prayer-times": { t: "مواقيت الصلاة في جميع المدن والدول اليوم | مجتمع تلاوة", d: "مواقيت الصلاة اليوم لأكثر من ٥٠٠٠ مدينة حول العالم: الفجر والشروق والظهر والعصر والمغرب والعشاء، بطريقة الحساب المعتمدة في كل دولة، مع التاريخ الهجري واتجاه القبلة.", crumb: "مواقيت الصلاة في المدن" },
    "/tasbih": { t: "السبحة الإلكترونية — عداد التسبيح أونلاين مجانًا | مجتمع تلاوة", d: "سبحة إلكترونية وعداد تسبيح مجاني: سبحان الله والحمد لله والله أكبر ٣٣، أذكار بعد الصلاة تلقائيًا، الاستغفار والصلاة على النبي ﷺ، أهدافك وإحصاءاتك اليومية — على الموقع والتطبيق وودجت.", crumb: "السبحة", app: "السبحة الإلكترونية" },
    "/azkar": { t: "أذكار الصباح والمساء وأذكار بعد الصلاة مكتوبة | مجتمع تلاوة", d: "أذكار الصباح والمساء، وأذكار بعد الصلاة، وأذكار النوم والاستيقاظ، والأدعية من القرآن والسنة الصحيحة مكتوبة بالتشكيل مع عدد المرات والترجمة.", crumb: "الأذكار" },
    "/tasks": { t: "مهامي اليومية للمسلم: الصلوات والسنن والأذكار والورد | مجتمع تلاوة", d: "رتّب يومك كمسلم: الصلوات الخمس في وقتها، السنن الرواتب والضحى والوتر، أذكار الصباح والمساء، ورد القرآن، سورة الكهف يوم الجمعة وصيام الأيام البيض.", crumb: "مهامي اليومية", app: "مهام المسلم اليومية" },
    "/utilities": { t: "مواقيت الصلاة اليوم والأذان لمدينتك | مجتمع تلاوة", d: "مواقيت الصلاة الدقيقة اليوم لمدينتك: الفجر والظهر والعصر والمغرب والعشاء، مع الأذان بأصوات كبار المؤذنين، واتجاه القبلة، والمصحف والأذكار — في مكان واحد.", crumb: "مواقيت الصلاة", app: "مواقيت الصلاة والأذان" },
    "/qibla": { t: "اتجاه القبلة من موقعك الآن — بوصلة القبلة | مجتمع تلاوة", d: "اعرف اتجاه القبلة بدقة من موقعك الحالي ببوصلة سهلة على الجوال أو الكمبيوتر، مع المسافة إلى الكعبة المشرفة.", crumb: "القبلة", app: "بوصلة القبلة" },
    "/zakat": { t: "حاسبة الزكاة: المال والذهب والفضة والتجارة | مجتمع تلاوة", d: "احسب زكاتك بدقة: النقود والمدخرات، والذهب والفضة، وعروض التجارة، والأسهم، والزروع، والأنعام، وزكاة الفطر — مع النصاب.", crumb: "حاسبة الزكاة", app: "حاسبة الزكاة" },
    "/app": { t: "حمّل تطبيق مجتمع تلاوة لأندرويد وآيفون", d: "تطبيق مجتمع تلاوة: شارك تلاوتك، المصحف بدون إنترنت، مواقيت الصلاة والأذان، القبلة، الأذكار والزكاة. مجاني وبدون إعلانات.", crumb: "التطبيق" },
    "/download-apk": { t: "تحميل تطبيق مجتمع تلاوة APK لأندرويد", d: "حمّل تطبيق مجتمع تلاوة لأندرويد مباشرة (APK) من الموقع الرسمي، مع خطوات التثبيت. مجاني وبدون إعلانات.", crumb: "تحميل APK" },
    "/contact": { t: "تواصل معنا | مجتمع تلاوة", d: "راسل فريق مجتمع تلاوة: الدعم الفني، الإبلاغ عن مشكلة، انضمام المعلمين والمراكز، التعاون والاقتراحات.", crumb: "تواصل معنا" },
    "/terms": { t: "شروط الاستخدام | مجتمع تلاوة", d: "شروط استخدام منصة وتطبيق مجتمع تلاوة.", crumb: "شروط الاستخدام" },
    "/privacy": { t: "سياسة الخصوصية | مجتمع تلاوة", d: "كيف يجمع مجتمع تلاوة بياناتك ويستخدمها ويحميها، وحقوقك في حذفها.", crumb: "سياسة الخصوصية" },
    "/delete-account": { t: "حذف الحساب | مجتمع تلاوة", d: "طريقة حذف حسابك وبياناتك من مجتمع تلاوة، من التطبيق أو الموقع.", crumb: "حذف الحساب" },
};
/** Pages that must not show up in search results. */
const NOINDEX = /^\/(login|register|forgot-password|search|verify-email|settings|notifications|saved|messages|review|kids|learning|admin|workspace|report)(\/|$)/;
export async function pageMeta(pathname) {
    const p = pathname.replace(/\/+$/, "") || "/";
    if (p === "/")
        return null; // index.html already carries the home page tags
    if (NOINDEX.test(p))
        return { title: `${BRAND} · TilawaSpace`, description: "", path: p, noindex: true };
    const fixed = STATIC[p];
    if (fixed) {
        const ld = fixed.crumb ? [crumbs([[fixed.crumb, p]])] : [];
        // Free Islamic tools: marked as web applications (free, works in the browser) for rich results.
        if (fixed.app)
            ld.push({
                "@type": "WebApplication", name: fixed.app, alternateName: `${fixed.app} — ${BRAND}`, url: `${site()}${p}`, description: fixed.d,
                applicationCategory: "LifestyleApplication", operatingSystem: "Web, Android, iOS", inLanguage: ["ar", "en"], isAccessibleForFree: true,
                offers: { "@type": "Offer", price: "0", priceCurrency: "USD" }, publisher: { "@id": `${site()}/#org` },
            });
        return { title: fixed.t, description: fixed.d, path: p, jsonLd: ld.length ? ld : undefined };
    }
    const pc = /^\/prayer-times\/([a-z]{2})\/([a-z0-9-]{1,80})$/.exec(p);
    if (pc) {
        const c = findPrayerCity(pc[1], pc[2]);
        if (!c)
            return null;
        const day = cityDay(c, cityDates(c, 1)[0]);
        const t = day.times;
        const ctry = countryName(c.country, "ar");
        const sameName = c.nameAr === c.nameEn;
        const name = sameName ? c.nameEn : c.nameAr;
        const path = cityPath(c);
        return {
            // Today's times in the description: they show right on the results page.
            title: `مواقيت الصلاة في ${name}${sameName ? "" : ` (${c.nameEn})`} اليوم — ${ctry} | ${BRAND}`,
            description: `مواقيت الصلاة في ${name} اليوم ${day.hijri}: الفجر ${t.fajr.local} · الشروق ${t.sunrise.local} · الظهر ${t.dhuhr.local} · العصر ${t.asr.local} · المغرب ${t.maghrib.local} · العشاء ${t.isha.local}. Prayer times in ${c.nameEn} today.`,
            path,
            jsonLd: [
                crumbs([["مواقيت الصلاة في المدن", "/prayer-times"], [ctry, `/prayer-times#${c.country.toLowerCase()}`], [name, path]]),
                {
                    "@type": "WebPage", name: `مواقيت الصلاة في ${name}`, url: `${site()}${path}`, inLanguage: "ar",
                    about: { "@type": "City", name: c.nameEn, alternateName: c.nameAr, geo: { "@type": "GeoCoordinates", latitude: c.lat, longitude: c.lng }, containedInPlace: { "@type": "Country", name: countryName(c.country, "en") } },
                },
            ],
        };
    }
    const q = /^\/quran\/(\d{1,3})$/.exec(p);
    if (q) {
        const s = SURAHS[Number(q[1]) - 1];
        if (!s)
            return null;
        return {
            title: `سورة ${s.nameAr} مكتوبة ومسموعة (${s.nameTranslit}) | ${BRAND}`,
            description: `اقرأ سورة ${s.nameAr} كاملة بالرسم العثماني واستمع إليها آيةً آية بأصوات كبار القرّاء — ${s.ayahs} آية. Surah ${s.nameTranslit} (${s.nameEn}): read and listen online.`,
            path: p,
            jsonLd: [crumbs([["المصحف", "/quran/1"], [`سورة ${s.nameAr}`, p]])],
        };
    }
    const u = /^\/u\/([A-Za-z0-9_.-]{1,40})$/.exec(p);
    if (u) {
        const user = await prisma.user.findFirst({
            where: { username: { equals: u[1], mode: "insensitive" } },
            select: { username: true, displayName: true, bio: true, avatarUrl: true, coverUrl: true, accountType: true, isTeacher: true, isVerified: true, isBanned: true, isPrivate: true, city: true, country: true },
        }).catch(() => null);
        if (!user || user.isBanned)
            return null;
        const inst = user.accountType === "INSTITUTION";
        const role = inst ? "مركز قرآني" : user.isTeacher ? "معلم قرآن" : "";
        const place = [user.city, user.country].filter(Boolean).join("، ");
        const title = `${user.displayName}${role ? ` — ${role}` : ""} (@${user.username}) | ${BRAND}`;
        if (user.isPrivate)
            return { title, description: "", path: `/u/${user.username}`, noindex: true };
        const description = clip(user.bio || `${user.displayName}${role ? `، ${role}` : ""}${place ? ` في ${place}` : ""} على مجتمع تلاوة: التلاوات والخواطر${user.isTeacher || inst ? " والدروس والتقييمات" : ""}.`);
        const url = `${site()}/u/${user.username}`;
        const entity = {
            "@type": inst ? "EducationalOrganization" : "Person",
            name: user.displayName,
            alternateName: `@${user.username}`,
            identifier: user.username,
            url,
            ...(user.avatarUrl ? { image: abs(user.avatarUrl) } : {}),
            ...(user.bio ? { description: clip(user.bio, 300) } : {}),
            ...(place ? (inst ? { address: { "@type": "PostalAddress", addressLocality: user.city ?? undefined, addressCountry: user.country ?? undefined } } : { homeLocation: { "@type": "Place", name: place } }) : {}),
            ...(!inst && user.isTeacher ? { jobTitle: "معلم قرآن" } : {}),
        };
        return {
            title, description, path: `/u/${user.username}`, type: "profile",
            image: user.avatarUrl ? abs(user.avatarUrl) : undefined,
            jsonLd: [{ "@type": "ProfilePage", url, name: title, mainEntity: entity }, crumbs([[inst ? "المراكز" : user.isTeacher ? "المعلمون" : "الأعضاء", inst ? "/institutions" : "/teachers"], [user.displayName, `/u/${user.username}`]])],
            extra: [`<meta property="profile:username" content="${esc(user.username)}" />`],
        };
    }
    const o = /^\/opportunities\/([A-Za-z0-9_-]{5,40})$/.exec(p);
    if (o) {
        const op = await prisma.opportunity.findFirst({
            where: { id: o[1], isHidden: false },
            select: { id: true, title: true, description: true, city: true, country: true, isOnline: true, isFree: true, isActive: true, author: { select: { displayName: true } } },
        }).catch(() => null);
        if (!op)
            return null;
        const place = op.isOnline ? "أونلاين" : [op.city, op.country].filter(Boolean).join("، ");
        return {
            title: `${clip(op.title, 60)}${place ? ` — ${place}` : ""} | ${BRAND}`,
            description: clip(`${op.description} — ${op.author.displayName}${op.isFree ? " · مجانية" : ""}`),
            path: `/opportunities/${op.id}`, type: "article", noindex: !op.isActive,
            jsonLd: [crumbs([["الفرص", "/opportunities"], [clip(op.title, 60), `/opportunities/${op.id}`]])],
        };
    }
    return null;
}
/** The <head> tags for a page. */
export function renderMeta(m) {
    const url = `${site()}${m.path === "/" ? "/" : m.path}`;
    const image = m.image ?? `${site()}${COVER}`;
    const card = m.imageIsCard ?? !m.image;
    const ld = m.jsonLd?.length ? `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": m.jsonLd }).replace(/</g, "\\u003c")}</script>` : "";
    return [
        `<title>${esc(m.title)}</title>`,
        m.description ? `<meta name="description" content="${esc(m.description)}" />` : "",
        `<meta name="robots" content="${m.noindex ? "noindex, follow" : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"}" />`,
        m.noindex ? "" : `<link rel="canonical" href="${esc(url)}" />`,
        `<meta property="og:type" content="${m.type ?? "website"}" />`,
        `<meta property="og:url" content="${esc(url)}" />`,
        `<meta property="og:site_name" content="مجتمع تلاوة · TilawaSpace" />`,
        `<meta property="og:locale" content="ar_AR" />`,
        `<meta property="og:title" content="${esc(m.title)}" />`,
        m.description ? `<meta property="og:description" content="${esc(m.description)}" />` : "",
        `<meta property="og:image" content="${esc(image)}" />`,
        ...(card ? [`<meta property="og:image:width" content="1200" />`, `<meta property="og:image:height" content="630" />`] : []),
        `<meta property="og:image:alt" content="${esc(m.title)}" />`,
        `<meta name="twitter:card" content="${card ? "summary_large_image" : "summary"}" />`,
        `<meta name="twitter:title" content="${esc(m.title)}" />`,
        m.description ? `<meta name="twitter:description" content="${esc(m.description)}" />` : "",
        `<meta name="twitter:image" content="${esc(image)}" />`,
        ...(m.extra ?? []),
        ld,
    ].filter(Boolean).join("\n    ");
}
//# sourceMappingURL=seo.js.map