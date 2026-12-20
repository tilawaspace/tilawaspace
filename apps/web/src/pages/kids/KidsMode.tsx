import { isTvDevice } from "../../lib/tv";
import { KidIcon } from "./KidIcon";
import { PinBoxes } from "../../components/PinBoxes";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LockKey, House } from "@phosphor-icons/react";
import { api } from "../../lib/api";
import { useI18n, type TKey } from "../../lib/i18n";
import { useSurahs } from "../../lib/quran";
import { ErrorBox, Modal, Spinner } from "../../components/ui";
import { BADGE_ICONS, ChildAvatar, inRange, kidsMode, orderForBoard, RangePicker, SURAH_RANGES, type Child, type RangeId, type Rewards } from "./shared";
import { GAME_LIST, type GameId } from "./Games";
import { KidsListen } from "./KidsListen";
import { KidsStories } from "./KidsStories";
import { track } from "../../lib/firebase";
import { useBackClose } from "../../lib/useBackClose";

function ExitDialog({ open, onClose, childId }: { open: boolean; onClose: () => void; childId: string }) {
  const { t } = useI18n();
  const nav = useNavigate();
  const [pin, setPin] = useState("");
  const m = useMutation({
    mutationFn: () => api("/kids/pin/verify", { body: { pin } }),
    // Replace the kids-mode entry so the browser's Back button can't return into it.
    // On a TV, back to "Who's using?"; elsewhere to the child's page.
    onSuccess: () => { const tv = kidsMode.fromTv() || isTvDevice(); kidsMode.exit(); nav(tv ? "/tv-app" : `/kids/${childId}`, { replace: true }); },
    onError: () => setPin(""),
  });
  return (
    <Modal open={open} onClose={onClose} title={t("kids.exitTitle")}>
      <form className="stack" autoComplete="off" data-lpignore="true" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
        <p className="muted small">{t("kids.exitHelp")}</p>
        <PinBoxes value={pin} onChange={setPin} maxLength={6} label={t("kids.pin")} />
        <ErrorBox error={m.error} />
        <button className="btn btn-primary" disabled={pin.length < 4 || m.isPending}>{t("kids.unlock")}</button>
      </form>
    </Modal>
  );
}

const CHEERS: TKey[] = ["game.cheer0", "game.cheer1", "game.cheer2", "game.cheer3"];

export function KidsModePage() {
  const { childId } = useParams();
  const { t, tx, fmtNum, lang, setLang } = useI18n();
  const qc = useQueryClient();
  const { data: surahs } = useSurahs();
  const [game, setGame] = useState<GameId | null>(null);
  const [listen, setListen] = useState(false);
  const [stories, setStories] = useState(false);
  const [listenSurah, setListenSurah] = useState<number | null>(null);
  const [round, setRound] = useState(0);
  const [result, setResult] = useState<{ stars: number; score: number; total: number; newBadges: string[] } | null>(null);
  const [exit, setExit] = useState(false);
  // Which part of the Quran the Quran games use, and which part the board shows (remembered per child).
  const scopeKey = `tilawa.kidsScope.${childId}`;
  const [scopeChoice, setScopeChoice] = useState<RangeId | null>(() => { try { return localStorage.getItem(scopeKey) as RangeId | null; } catch { return null; } });
  const [boardRange, setBoardRange] = useState<RangeId | null>(null);
  const nav = useNavigate();
  // Reached by a link too: kids mode stays on until the parent's PIN.
  // But after exiting (PIN unlock), Back must not re-enter kids mode.
  useEffect(() => {
    if (!childId) return;
    if (kidsMode.justExited()) { kidsMode.clearExited(); nav(isTvDevice() ? "/tv-app" : `/kids/${childId}`, { replace: true }); return; }
    kidsMode.enter(childId);
  }, [childId, nav]);
  const q = useQuery({ queryKey: ["kids", "child", childId], queryFn: () => api<{ child: Child; rewards: Rewards }>(`/kids/children/${childId}`) });
  const board = useQuery({ queryKey: ["kids", "surahs", childId], queryFn: () => api<{ surahs: Array<{ surahNumber: number; status: string }> }>(`/kids/children/${childId}/surahs`) });
  const save = useMutation({
    mutationFn: ({ score, total }: { score: number; total: number }) => api<{ stars: number; rewards: Rewards; newBadges: string[] }>(`/kids/children/${childId}/games`, { body: { game, score, total } }),
    onSuccess: (r, v) => { track("kids_game_complete", { game: game ?? undefined, stars: r.stars }); setResult({ stars: r.stars, newBadges: r.newBadges, ...v }); qc.invalidateQueries({ queryKey: ["kids"] }); },
  });
  // Back (browser, phone or TV remote) closes what is open here — the teaching mushaf, the stories, a game — and
  // returns to the kids home, instead of leaving the site.
  useBackClose(listen, () => { setListen(false); setListenSurah(null); });
  useBackClose(stories, () => setStories(false));
  useBackClose(game != null, () => { setGame(null); setResult(null); });
  if (q.isLoading || !surahs) return <div className="kids-app"><Spinner kind="kids" /></div>;
  // Only a child that no longer exists (or isn't yours) releases the lock; a network error keeps kids mode on.
  if (q.isError) {
    const st = (q.error as { status?: number })?.status;
    if (st === 404 || st === 403) kidsMode.exit();
    return <div className="kids-app"><ErrorBox error={q.error} /><button className="btn" onClick={() => q.refetch()}>{t("upload.retry")}</button></div>;
  }
  const { child, rewards } = q.data!;
  const memorized = new Set(board.data?.surahs.filter((s) => s.status === "MEMORIZED").map((s) => s.surahNumber));
  const learning = new Set(board.data?.surahs.filter((s) => s.status === "LEARNING").map((s) => s.surahNumber));
  const mine = new Set([...memorized, ...learning]);
  const name = (r: (typeof SURAH_RANGES)[number]) => (lang === "ar" ? r.ar : r.en);
  // Games need at least 6 surahs; "My surahs" appears once the child has that many.
  const scopeOptions: Array<{ id: RangeId; label: string; sub?: string }> = [
    ...(mine.size >= 6 ? [{ id: "mine" as RangeId, label: t("kids.rangeMine"), sub: fmtNum(mine.size) }] : []),
    ...SURAH_RANGES.map((r) => ({ id: r.id as RangeId, label: name(r), sub: t("kids.juzN", { n: r.juz }) })),
    { id: "all", label: t("kids.rangeAll"), sub: fmtNum(114) },
  ];
  const scope: RangeId = scopeChoice && scopeOptions.some((o) => o.id === scopeChoice) ? scopeChoice : mine.size >= 6 ? "mine" : "j30";
  const setScope = (v: RangeId) => { setScopeChoice(v); try { localStorage.setItem(scopeKey, v); } catch { /* ignore */ } };
  const gameSurahs = inRange(surahs, scope, mine);
  // Board: start on the part where the child is working, else Juz ʿAmma.
  const working = SURAH_RANGES.find((r) => [...mine].some((n) => n >= r.from && n <= r.to))?.id ?? "j30";
  const shownRange: RangeId = boardRange ?? working;
  const boardSurahs = orderForBoard(inRange(surahs, shownRange), shownRange);
  const doneIn = (r: (typeof SURAH_RANGES)[number]) => [...memorized].filter((n) => n >= r.from && n <= r.to).length;
  const boardOptions = [
    ...SURAH_RANGES.map((r) => ({ id: r.id as RangeId, label: name(r), sub: `${fmtNum(doneIn(r))}/${fmtNum(r.to - r.from + 1)} ⭐` })),
    { id: "all" as RangeId, label: t("kids.rangeAll"), sub: `${fmtNum(memorized.size)}/${fmtNum(114)} ⭐` },
  ];
  const active = GAME_LIST.find((g) => g.id === game);

  return (
    <div className="kids-app">
      <header className="kids-top">
        <button className="kids-icon-btn" onClick={() => { setGame(null); setResult(null); setListen(false); setStories(false); setListenSurah(null); }} aria-label={t("nav.home")}><House size={26} weight="fill" /></button>
        <div className="kids-hello">
          <ChildAvatar child={child} size={44} />
          <strong className="hello-full">{t("kids.hello", { name: child.name })}</strong>
          <strong className="hello-short">{child.name}</strong>
        </div>
        <span className="kids-stars">⭐ {fmtNum(rewards.totalStars)}</span>
        <button className="kids-icon-btn" onClick={() => setExit(true)} aria-label={t("kids.exitTitle")} title={t("kids.exitTitle")}><LockKey size={24} weight="fill" /></button>
      </header>

      {stories ? (
        <KidsStories childId={child.id} />
      ) : listen ? (
        <KidsListen key={listenSurah ?? 0} surahs={surahs} mine={mine} childId={child.id} initialSurah={listenSurah} />
      ) : result ? (
        <section className="kids-result">
          <div className="result-stars">{[1, 2, 3].map((n) => <span key={n} className={n <= result.stars ? "on" : ""} style={{ animationDelay: `${n * 0.2}s` }}>★</span>)}</div>
          <h1>{t(CHEERS[result.stars])}</h1>
          <p>{t("game.score", { score: result.score, total: result.total })}</p>
          {result.newBadges.map((b) => <div key={b} className="new-badge">{BADGE_ICONS[b]} {t("game.newBadge")}: <strong>{tx("kids.badge", b)}</strong></div>)}
          <div className="row wrap gap-sm" style={{ justifyContent: "center" }}>
            <button className="kids-btn" onClick={() => { setResult(null); setRound((r) => r + 1); }}>{t("game.again")}</button>
            <button className="kids-btn secondary" onClick={() => { setResult(null); setGame(null); }}>{t("game.otherGames")}</button>
          </div>
        </section>
      ) : active ? (
        <section className="kids-game" style={{ ["--game" as string]: active.color }}>
          <h2 className="kids-game-title"><KidIcon name={active.id} size={40} /> {tx("game.name", active.id)}</h2>
          {save.isPending ? <Spinner /> : <active.Comp key={`${active.id}-${round}-${scope}`} surahs={gameSurahs} all={surahs} onFinish={(score, total) => save.mutate({ score, total })} />}
          <ErrorBox error={save.error} />
        </section>
      ) : (
        <>
          <div className="kids-feature-tiles">
            <button className="kids-listen-tile" onClick={() => { setListenSurah(null); setListen(true); }}>
              <KidIcon name="mushaf" size={60} className="kl-tile-ico" />
              <span>
                <strong>{t("listen.title")}</strong>
                <small>{t("listen.tileText")}</small>
              </span>
            </button>
            <button className="kids-listen-tile kids-stories-tile" onClick={() => setStories(true)}>
              <KidIcon name="stories" size={60} className="kl-tile-ico" />
              <span>
                <strong>{lang === "ar" ? "قصص وعِبَر" : "Stories & lessons"}</strong>
                <small>{lang === "ar" ? "قصص الأنبياء والسيرة وأخلاق المسلم" : "Prophets, the Prophet's life ﷺ and manners"}</small>
              </span>
            </button>
          </div>
          {(["quran", "fun"] as const).map((group) => (
            <div key={group} className="kids-group">
              <h2 className="kids-group-title">{t(group === "quran" ? "fun.groupQuran" : "fun.groupFun")}</h2>
              {group === "quran" && (
                <div className="kids-scope">
                  <span className="kids-scope-label">{t("kids.playFrom")}</span>
                  <RangePicker value={scope} onChange={setScope} options={scopeOptions} />
                </div>
              )}
              <section className="kids-games">
                {GAME_LIST.filter((g) => g.group === group).map((g) => (
                  <button key={g.id} className="kids-tile" style={{ ["--tile" as string]: g.color }} onClick={() => { setGame(g.id); setRound((r) => r + 1); }}>
                    <KidIcon name={g.id} size={64} className="tile-icon" />
                    <strong>{tx("game.name", g.id)}</strong>
                    <small>{tx("game.desc", g.id)}</small>
                  </button>
                ))}
              </section>
            </div>
          ))}
          <section className="kids-panel">
            <h2 className="kids-h-ico"><KidIcon name="star" size={30} /> {t("kids.myBoard")} <small className="kids-board-count">{t("kids.memorizedOf", { n: fmtNum(memorized.size), total: fmtNum(114) })}</small></h2>
            <RangePicker value={shownRange} onChange={setBoardRange} options={boardOptions} />
            <p className="kids-board-help">{t("kids.boardHelp")}</p>
            <div className="kids-board">
              {boardSurahs.map((s) => (
                <button key={s.number} className={`board-cell ${memorized.has(s.number) ? "memorized" : learning.has(s.number) ? "learning" : ""}`} onClick={() => { setListenSurah(s.number); setListen(true); }} aria-label={`${s.nameAr} — ${t("kids.boardListen")}`}>
                  <KidIcon name={memorized.has(s.number) ? "star" : learning.has(s.number) ? "sprout" : "listen"} size={26} className="cell-icon" />
                  <span className="arabic">{s.nameAr}</span>
                </button>
              ))}
            </div>
          </section>
          <section className="kids-panel">
            <h2>🏅 {t("kids.myBadges")}</h2>
            <div className="kids-badges">
              {rewards.badges.map((b) => (
                <span key={b.id} className={`kids-badge ${b.earned ? "earned" : ""}`} title={tx("kids.badgeHint", b.id)}>
                  <span>{BADGE_ICONS[b.id]}</span><small>{tx("kids.badge", b.id)}</small>
                </span>
              ))}
            </div>
            {rewards.streak > 0 && <p className="kids-streak">🔥 {t("kids.streakMsg", { n: rewards.streak })}</p>}
          </section>
        </>
      )}
      <div className="kids-foot">
        <button className="kids-lang" onClick={() => setLang(lang === "ar" ? "en" : "ar")}>🌐 {lang === "ar" ? "English" : "العربية"}</button>
      </div>
      <ExitDialog open={exit} onClose={() => setExit(false)} childId={child.id} />
    </div>
  );
}
