import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, mediaUrl } from "../lib/api";
import { useI18n, useTimeAgo } from "../lib/i18n";
import { isTeacherish, useAuth } from "../lib/auth";
import type { Post, Profile, Review } from "../lib/types";
import { PostCard } from "../components/PostCard";
import { useCountryName } from "../lib/geo";
import { PaymentDisclaimer } from "../components/PaymentDisclaimer";
import { ChatCircleText } from "@phosphor-icons/react";
import { useStartConversation } from "./Messages";
import { ReportButton } from "../components/ReportButton";
import { Avatar, Badges, Chips, ErrorBox, InfiniteList, ScoreBar, Spinner, StarInput, Stars, Tabs, UserLink } from "../components/ui";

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
  const { t, fmtNum } = useI18n();
  const countryName = useCountryName();
  const { user } = useAuth();
  const qc = useQueryClient();
  const [tab, setTab] = useState<"posts" | "reviews" | "about">("posts");
  const q = useQuery({ queryKey: ["profile", username], queryFn: () => api<{ user: Profile }>(`/users/${username}`) });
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
  if (q.isLoading) return <Spinner />;
  if (q.isError) return <ErrorBox error={q.error} />;
  const p = q.data!.user;
  const isMe = user?.id === p.id;
  const reviewable = p.isTeacher || p.accountType === "INSTITUTION";

  return (
    <div className="profile">
      <div className="profile-cover" style={p.coverUrl ? { backgroundImage: `url(${mediaUrl(p.coverUrl)})` } : undefined} />
      <div className="card profile-head">
        <Avatar user={p} size={96} />
        <div className="grow">
          <h1>{p.displayName} <Badges user={p} /></h1>
          <div className="muted">@{p.username}{p.city || p.country ? ` · ${[p.city, countryName(p.country)].filter(Boolean).join("، ")}` : ""}</div>
          {p.isTeacher && p.teacherProfile?.headline && <div className="mt-sm"><strong>{p.teacherProfile.headline}</strong></div>}
          {p.bio && <p className="pre">{p.bio}</p>}
          <div className="row gap stats">
            <span><strong>{fmtNum(p.stats.posts)}</strong> {t("profile.posts")}</span>
            <span><strong>{fmtNum(p.stats.followers)}</strong> {t("profile.followers")}</span>
            <span><strong>{fmtNum(p.stats.following)}</strong> {t("profile.following")}</span>
            {reviewable && <Stars value={p.reputation.reviews.average} count={p.reputation.reviews.count} />}
          </div>
        </div>
        <div className="profile-actions">
          {isMe ? (
            <Link to="/settings" className="btn btn-ghost">{t("common.edit")}</Link>
          ) : user ? (
            <>
              <button className={`btn ${p.isFollowing ? "btn-ghost" : "btn-primary"}`} onClick={() => follow.mutate(!p.isFollowing)} disabled={follow.isPending}>
                {p.isFollowing ? t("profile.unfollow") : t("profile.follow")}
              </button>
              {p.canMessage && (
                <button className="btn btn-ghost" onClick={() => startChat.mutate(p.id)} disabled={startChat.isPending}>
                  <ChatCircleText size={18} /> {t("chat.message")}
                </button>
              )}
              {isTeacherish(user) && (
                <button className="btn btn-ghost" onClick={() => invite.mutate()} disabled={invite.isPending || invite.isSuccess}>
                  {invite.isSuccess ? "✓" : t("profile.inviteStudent")}
                </button>
              )}
              <div className="row gap-sm">
                <ReportButton targetType="USER" targetId={p.id} />
                <button className="btn-link small" onClick={() => confirm(`${t("profile.block")}?`) && block.mutate()}>{t("profile.block")}</button>
              </div>
            </>
          ) : (
            <Link to="/login" className="btn btn-primary">{t("profile.follow")}</Link>
          )}
          <ErrorBox error={invite.error || startChat.error} />
        </div>
      </div>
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
          {tab === "posts" && <InfiniteList<Post> queryKey={["posts", "user", p.username]} path={`/posts?author=${p.username}`} render={(x) => <PostCard post={x} />} />}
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
