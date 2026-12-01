import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LockKey, House } from "@phosphor-icons/react";
import { api } from "../../lib/api";
import { useI18n, type TKey } from "../../lib/i18n";
import { useSurahs } from "../../lib/quran";
import { ErrorBox, Modal, Spinner } from "../../components/ui";
import { BADGE_ICONS, ChildAvatar, kidsMode, type Child, type Rewards } from "./shared";
import { GAME_LIST, type GameId } from "./Games";
import { track } from "../../lib/firebase";

function ExitDialog({ open, onClose, childId }: { open: boolean; onClose: () => void; childId: string }) {
  const { t } = useI18n();
  const nav = useNavigate();
  const [pin, setPin] = useState("");
  const m = useMutation({
    mutationFn: () => api("/kids/pin/verify", { body: { pin } }),
    onSuccess: () => { kidsMode.exit(); nav(`/kids/${childId}`); },
    onError: () => setPin(""),
  });
  return (
    <Modal open={open} onClose={onClose} title={t("kids.exitTitle")}>
      <form className="stack" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
        <p className="muted small">{t("kids.exitHelp")}</p>
        <input className="code-input" inputMode="numeric" maxLength={6} dir="ltr" autoFocus value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} placeholder="••••" aria-label={t("kids.pin")} />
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
  const [round, setRound] = useState(0);
  const [result, setResult] = useState<{ stars: number; score: number; total: number; newBadges: string[] } | null>(null);
  const [exit, setExit] = useState(false);
  const q = useQuery({ queryKey: ["kids", "child", childId], queryFn: () => api<{ child: Child; rewards: Rewards }>(`/kids/children/${childId}`) });
  const board = useQuery({ queryKey: ["kids", "surahs", childId], queryFn: () => api<{ surahs: Array<{ surahNumber: number; status: string }> }>(`/kids/children/${childId}/surahs`) });
  const save = useMutation({
    mutationFn: ({ score, total }: { score: number; total: number }) => api<{ stars: number; rewards: Rewards; newBadges: string[] }>(`/kids/children/${childId}/games`, { body: { game, score, total } }),
    onSuccess: (r, v) => { track("kids_game_complete", { game: game ?? undefined, stars: r.stars }); setResult({ stars: r.stars, newBadges: r.newBadges, ...v }); qc.invalidateQueries({ queryKey: ["kids"] }); },
  });
  if (q.isLoading || !surahs) return <div className="kids-app"><Spinner /></div>;
  if (q.isError) { kidsMode.exit(); return <div className="kids-app"><ErrorBox error={q.error} /></div>; }
  const { child, rewards } = q.data!;
  const juzAmma = surahs.filter((s) => s.number >= 78);
  const memorized = new Set(board.data?.surahs.filter((s) => s.status === "MEMORIZED").map((s) => s.surahNumber));
  const learning = new Set(board.data?.surahs.filter((s) => s.status === "LEARNING").map((s) => s.surahNumber));
  const active = GAME_LIST.find((g) => g.id === game);

  return (
    <div className="kids-app">
      <header className="kids-top">
        <button className="kids-icon-btn" onClick={() => { setGame(null); setResult(null); }} aria-label={t("nav.home")}><House size={26} weight="fill" /></button>
        <div className="kids-hello">
          <ChildAvatar child={child} size={44} />
          <strong className="hello-full">{t("kids.hello", { name: child.name })}</strong>
          <strong className="hello-short">{child.name}</strong>
        </div>
        <span className="kids-stars">⭐ {fmtNum(rewards.totalStars)}</span>
        <button className="kids-icon-btn small" onClick={() => setLang(lang === "ar" ? "en" : "ar")}>{lang === "ar" ? "EN" : "ع"}</button>
        <button className="kids-icon-btn" onClick={() => setExit(true)} aria-label={t("kids.exitTitle")} title={t("kids.exitTitle")}><LockKey size={24} weight="fill" /></button>
      </header>

      {result ? (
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
          <h2>{active.icon} {tx("game.name", active.id)}</h2>
          {save.isPending ? <Spinner /> : <active.Comp key={`${active.id}-${round}`} surahs={juzAmma} onFinish={(score, total) => save.mutate({ score, total })} />}
          <ErrorBox error={save.error} />
        </section>
      ) : (
        <>
          {(["quran", "fun"] as const).map((group) => (
            <div key={group} className="kids-group">
              <h2 className="kids-group-title">{t(group === "quran" ? "fun.groupQuran" : "fun.groupFun")}</h2>
              <section className="kids-games">
                {GAME_LIST.filter((g) => g.group === group).map((g) => (
                  <button key={g.id} className="kids-tile" style={{ ["--tile" as string]: g.color }} onClick={() => { setGame(g.id); setRound((r) => r + 1); }}>
                    <span className="tile-icon">{g.icon}</span>
                    <strong>{tx("game.name", g.id)}</strong>
                    <small>{tx("game.desc", g.id)}</small>
                  </button>
                ))}
              </section>
            </div>
          ))}
          <section className="kids-panel">
            <h2>⭐ {t("kids.myBoard")}</h2>
            <div className="kids-board">
              {juzAmma.slice().reverse().map((s) => (
                <span key={s.number} className={`board-cell ${memorized.has(s.number) ? "memorized" : learning.has(s.number) ? "learning" : ""}`} title={s.nameAr}>
                  <span className="cell-icon">{memorized.has(s.number) ? "⭐" : learning.has(s.number) ? "🌱" : ""}</span>
                  <span className="arabic">{s.nameAr}</span>
                </span>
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
      <ExitDialog open={exit} onClose={() => setExit(false)} childId={child.id} />
    </div>
  );
}
