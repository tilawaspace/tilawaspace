import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { profileCache } from "../lib/profileCache";
import { api, mediaUrl } from "../lib/api";
import { useI18n, useTimeAgo } from "../lib/i18n";
import { isTeacherish, useAuth } from "../lib/auth";
import type { Post, Profile, Review } from "../lib/types";
import { PostCard } from "../components/PostCard";
import { useCountryName } from "../lib/geo";
import { PaymentDisclaimer } from "../components/PaymentDisclaimer";
import { ChatCircleText, Flag, LinkSimple, Prohibit, UserPlus } from "@phosphor-icons/react";
import { MoreMenu } from "../components/MoreMenu";
import { useStartConversation } from "./Messages";
import { ReportButton, ReportDialog } from "../components/ReportButton";
import { Avatar, Badges, Chips, ErrorBox, InfiniteList, Modal, ScoreBar, Spinner, StarInput, Stars, Tabs, UserLink } from "../components/ui";

function ReputationCard({ p }: { p: Profile }) {
  const { t, fmtNum } = useI18n();
  const r = p.reputation;
  return (
    <div className="card">
      <div className="row between">
        <h3>{t("profile.reputation")}</h3>
        <span className="rep-score">{fmtNum(r.score)}</span>
      </div>
      <p className="muted small">{t("profile.reputationHelp")}</p>
      <div className="stack-sm mt">
        <ScoreBar label={t("profile.completeness")} value={r.completeness} max={100} />
        <ScoreBar label={`${t("profile.teacherRating")} (${fmtNum(r.recitation.teacherCount)})`} value={r.recitation.teacherAverage} />
        <ScoreBar label={`${t("profile.communityRating")} (${fmtNum(r.recitation.communityCount)})`} value={r.recitation.communityAverage} />
        {(p.isTeacher || p.accountType === "INSTITUTION") && (
          <ScoreBar label={`${t("profile.reviewRating")} (${fmtNum(r.reviews.count)})`} value={r.reviews.average} />
        )}
      </div>
    </div>
  );
}

function About({ p }: { p: Profile }) {
  const { t, fmtDate } = useI18n();
  const tp = p.teacherProfile;
  const ip = p.institutionProfile;
  return (
    <div className="stack">
      {p.isTeacher && tp && (
        <div className="card">
          <h3>{t("profile.teaching")}</h3>
          {tp.headline && <p><strong>{tp.headline}</strong></p>}
          <Chips prefix="spec" values={tp.specializations} />
          <Chips prefix="mode" values={tp.teachingModes} />
          <Chips prefix="age" values={tp.ageGroups} />
          <dl className="dl mt">
            {tp.experienceYears != null && <><dt>{t("settings.experience")}</dt><dd>{t("profile.experience", { n: tp.experienceYears })}</dd></>}
            <dt>{t("profile.price")}</dt>
            <dd>{tp.isFree ? t("common.free") : `${tp.priceMin ?? ""}${tp.priceMax ? `–${tp.priceMax}` : ""} ${tp.currency ?? ""}`}</dd>
            {!!tp.teachingLanguages.length && <><dt>{t("profile.languages")}</dt><dd>{tp.teachingLanguages.join("، ")}</dd></>}
            {tp.availability && <><dt>{t("profile.availability")}</dt><dd className="pre">{tp.availability}</dd></>}
            {tp.qualifications && <><dt>{t("profile.qualifications")}</dt><dd className="pre">{tp.qualifications}</dd></>}
          </dl>
          {!tp.isFree && <PaymentDisclaimer />}
        </div>
      )}
      {p.accountType === "INSTITUTION" && ip && (
        <div className="card">
          <dl className="dl">
            {ip.programs && <><dt>{t("profile.programs")}</dt><dd className="pre">{ip.programs}</dd></>}
            {ip.registrationInfo && <><dt>{t("profile.registration")}</dt><dd className="pre">{ip.registrationInfo}</dd></>}
            {ip.address && <><dt>{t("profile.address")}</dt><dd>{ip.address}</dd></>}
            {ip.website && <><dt>{t("profile.website")}</dt><dd><a href={ip.website} target="_blank" rel="noreferrer noopener">{ip.website}</a></dd></>}
            {ip.socialLinks && Object.entries(ip.socialLinks).map(([k, v]) => <><dt key={k}>{k}</dt><dd><a href={v} target="_blank" rel="noreferrer noopener">{v}</a></dd></>)}
          </dl>
        </div>
      )}
      <div className="card">
        <dl className="dl">
          {!!p.languages.length && <><dt>{t("profile.languages")}</dt><dd>{p.languages.join("، ")}</dd></>}
          {(p.contactEmail || p.contactPhone) && (
            <>
              <dt>{t("profile.contact")}</dt>
              <dd dir="ltr">{[p.contactEmail, p.contactPhone].filter(Boolean).join(" · ")}</dd>
            </>
          )}
          <dt>{t("profile.joined")}</dt>
          <dd>{fmtDate(p.createdAt)}</dd>
        </dl>
      </div>
    </div>
  );
}

function Reviews({ p }: { p: Profile }) {
  const { t } = useI18n();
  const timeAgo = useTimeAgo();
  const { user } = useAuth();
  const qc = useQueryClient();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const m = useMutation({
    mutationFn: () => api(`/users/${p.id}/reviews`, { method: "PUT", body: { rating, comment: comment || undefined } }),
    onSuccess: () => {
      setRating(0);
      setComment("");
      qc.invalidateQueries({ queryKey: ["reviews", p.id] });
      qc.invalidateQueries({ queryKey: ["profile", p.username] });
    },
  });
  return (
    <div className="stack">
      {user && user.id !== p.id && (
        <form className="card stack" onSubmit={(e) => { e.preventDefault(); m.mutate(); }}>
          <h3>{t("profile.writeReview")}</h3>
          <div className="row gap-sm">{t("profile.yourRating")} <StarInput value={rating} onChange={setRating} /></div>
          <textarea rows={3} value={comment} onChange={(e) => setComment(e.target.value)} maxLength={2000} />
          <ErrorBox error={m.error} />
          <div><button className="btn btn-primary" disabled={!rating || m.isPending}>{t("common.submit")}</button></div>
        </form>
      )}
      <InfiniteList<Review>
        queryKey={["reviews", p.id]}
        path={`/users/${p.id}/reviews`}
        render={(r) => (
          <div className="card">
            <div className="row between wrap gap-sm">
              <UserLink user={r.author} avatar={32} sub={timeAgo(r.createdAt)} />
              <Stars value={r.rating} />
            </div>
            {r.comment && <p>{r.comment}</p>}
            <ReportButton targetType="REVIEW" targetId={r.id} />
          </div>
        )}
      />
    </div>
  );
}

export function ProfilePage() {
  const { username } = useParams();
  const { t, fmtNum, lang } = useI18n();
  const countryName = useCountryName();
  const { user } = useAuth();
  const qc = useQueryClient();
  const [tab, setTab] = useState<"posts" | "reviews" | "about">("posts");
  const [reporting, setReporting] = useState(false);
  const [blocking, setBlocking] = useState(false);
  // Shown at once from the last visit, then refreshed quietly (never a spinner when it's known).
  const viewer = user?.id ?? "guest";
  const cached = username ? profileCache.get<{ user: Profile }>(viewer, username) : undefined;
  const q = useQuery({
    queryKey: ["profile", username],
    queryFn: () => api<{ user: Profile }>(`/users/${username}`),
    initialData: cached?.data,
    initialDataUpdatedAt: 0,
  });
  useEffect(() => { if (username && q.data && q.isFetched && !q.isError) profileCache.set(viewer, username, q.data); }, [q.data, q.isFetched, q.isError, viewer, username]);
  const pu = q.data?.user;
  useEffect(() => { if (pu) document.title = `${pu.displayName} (@${pu.username}) · ${t("appName")}`; }, [pu, t]);
  const follow = useMutation({
    mutationFn: (on: boolean) => api(`/users/${q.data!.user.id}/follow`, { method: on ? "POST" : "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["profile", username] }),
  });
  const block = useMutation({
    mutationFn: () => api(`/users/${q.data!.user.id}/block`, { method: "POST" }),
    onSuccess: () => qc.invalidateQueries(),
  });
  const startChat = useStartConversation();
  const invite = useMutation({
    mutationFn: () => api("/workspace/students", { body: { username } }),
  });
  if (q.isLoading) return <Spinner kind="profile" />;
  if (q.isError && !q.data) return <ErrorBox error={q.error} />;
  const p = q.data!.user;
  const isMe = user?.id === p.id;
  const reviewable = p.isTeacher || p.accountType === "INSTITUTION";

  return (
    <div className="profile">
      <div className="profile-cover" style={p.coverUrl ? { backgroundImage: `url(${mediaUrl(p.coverUrl)})` } : undefined} />
      <div className="card profile-head">
        <div className="ph-top">
          <Avatar user={p} size={96} />
          <div className="ph-actions">
            {isMe ? (
              <Link to="/settings" className="btn btn-ghost btn-sm">{t("common.edit")}</Link>
            ) : user ? (
              <>
                <button className={`btn btn-sm ${p.isFollowing ? "btn-ghost" : "btn-primary"}`} onClick={() => follow.mutate(!p.isFollowing)} disabled={follow.isPending}>
                  {p.isFollowing ? t("profile.unfollow") : t("profile.follow")}
                </button>
                {p.canMessage && (
                  <button className="btn btn-ghost btn-sm" onClick={() => startChat.mutate(p.id)} disabled={startChat.isPending} aria-label={t("chat.message")}>
                    <ChatCircleText size={18} /> <span className="ph-btn-label">{t("chat.message")}</span>
                  </button>
                )}
                <MoreMenu
                  label={t("post.moreActions")}
                  items={[
                    ...(isTeacherish(user) && !invite.isSuccess ? [{ key: "invite", icon: <UserPlus size={20} />, label: t("profile.inviteStudent"), onSelect: () => invite.mutate() }] : []),
                    { key: "copy", icon: <LinkSimple size={20} />, label: t("post.copyLink"), onSelect: () => navigator.clipboard?.writeText(`${location.origin}/u/${p.username}`).catch(() => {}) },
                    { key: "report", icon: <Flag size={20} />, label: t("profile.reportUser"), onSelect: () => setReporting(true) },
                    { key: "block", icon: <Prohibit size={20} />, label: t("profile.block"), onSelect: () => setBlocking(true), danger: true },
                  ]}
                />
              </>
            ) : (
              <Link to="/login" className="btn btn-primary btn-sm">{t("profile.follow")}</Link>
            )}
          </div>
        </div>
        <div className="ph-info">
          <h1>{p.displayName} <Badges user={p} /></h1>
          <div className="muted ph-meta">
            <span dir="ltr"><bdi dir="ltr">@{p.username}</bdi></span>
            {(p.city || p.country) && <span>{[p.city, countryName(p.country)].filter(Boolean).join("، ")}</span>}
          </div>
          {p.isTeacher && p.teacherProfile?.headline && <div className="mt-sm"><strong>{p.teacherProfile.headline}</strong></div>}
          {p.bio && <p className="pre ph-bio">{p.bio}</p>}
          {invite.isSuccess && <p className="small ok-text">✓ {t("profile.inviteStudent")}</p>}
          <ErrorBox error={invite.error || startChat.error || block.error} />
        </div>
        <div className="ph-stats">
          <div><strong>{fmtNum(p.stats.posts)}</strong><span>{t("profile.posts")}</span></div>
          {/* Who follows whom is private: only your own lists open (others see the counts). */}
          {isMe ? (
            <>
              <Link to="/connections"><strong>{fmtNum(p.stats.followers)}</strong><span>{t("profile.followers")}</span></Link>
              <Link to="/connections?tab=following"><strong>{fmtNum(p.stats.following)}</strong><span>{t("profile.following")}</span></Link>
            </>
          ) : (
            <>
              <div><strong>{fmtNum(p.stats.followers)}</strong><span>{t("profile.followers")}</span></div>
              <div><strong>{fmtNum(p.stats.following)}</strong><span>{t("profile.following")}</span></div>
            </>
          )}
        </div>
        {isMe && (
          <Link to="/my-adhan" className="ph-myadhan">
            <span aria-hidden>🎙️</span>
            <span><strong>{lang === "ar" ? "أذاني بصوتي" : "My adhan"}</strong><small>{lang === "ar" ? "خاص بك 🔒 — سجّل، شارك أو احذف" : "Private to you 🔒 — record, share or delete"}</small></span>
          </Link>
        )}
        {reviewable && <div className="ph-rating"><Stars value={p.reputation.reviews.average} count={p.reputation.reviews.count} /></div>}
      </div>
      {user && !isMe && <ReportDialog open={reporting} onClose={() => setReporting(false)} targetType="USER" targetId={p.id} />}
      <Modal open={blocking} onClose={() => setBlocking(false)} title={t("profile.block")}>
        <div className="stack">
          <p>{t("profile.blockConfirm", { name: p.displayName })}</p>
          <div className="row gap-sm">
            <button className="btn btn-danger" disabled={block.isPending} onClick={() => { setBlocking(false); block.mutate(); }}><Prohibit size={16} /> {t("profile.block")}</button>
            <button className="btn btn-ghost" onClick={() => setBlocking(false)}>{t("common.cancel")}</button>
          </div>
        </div>
      </Modal>
      <div className="twocol">
        <div className="twocol-main">
          <Tabs
            value={tab}
            onChange={setTab}
            items={[
              { value: "posts", label: t("profile.posts") },
              ...(reviewable ? [{ value: "reviews" as const, label: t("profile.reviews") }] : []),
              { value: "about", label: t("profile.about") },
            ]}
          />
          {tab === "posts" && (p.postsLocked ? (
            <div className="card center stack" style={{ padding: "2rem 1rem" }}>
              <div style={{ fontSize: 34 }} aria-hidden>🔒</div>
              <strong>{lang === "ar" ? "هذا الحساب خاص" : "This account is private"}</strong>
              <p className="muted small" style={{ margin: 0 }}>
                {user
                  ? (lang === "ar" ? "تابِع هذا الحساب لرؤية منشوراته." : "Follow this account to see its posts.")
                  : (lang === "ar" ? "سجّل الدخول وتابِع هذا الحساب لرؤية منشوراته." : "Sign in and follow this account to see its posts.")}
              </p>
              {!user && <Link className="btn btn-primary btn-sm" to={`/login?next=${encodeURIComponent(`/u/${p.username}`)}`}>{t("auth.login")}</Link>}
            </div>
          ) : <InfiniteList<Post> queryKey={["posts", "user", p.username]} path={`/posts?author=${p.username}`} render={(x) => <PostCard post={x} />} />)}
          {tab === "reviews" && <Reviews p={p} />}
          {tab === "about" && <About p={p} />}
        </div>
        <aside className="twocol-aside">
          <ReputationCard p={p} />
        </aside>
      </div>
    </div>
  );
}
