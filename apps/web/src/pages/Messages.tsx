import { askConfirm } from "../components/ConfirmDialog";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft, ArrowRight, ChatsCircle, Check, Checks, DotsThreeVertical, Image as ImageIcon, Microphone, PaperPlaneRight, Prohibit, Trash, Flag,
} from "@phosphor-icons/react";
import { api, ApiError, kindOf, mediaUrl, uploadWithProgress } from "../lib/api";
import { useI18n, useTimeAgo, type TKey } from "../lib/i18n";
import { useAuth } from "../lib/auth";
import type { UserSummary } from "../lib/types";
import { Avatar, Badges, Empty, ErrorBox, Spinner, useToast } from "../components/ui";
import { Recorder } from "../components/Recorder";
import { ReportButton } from "../components/ReportButton";
import { track } from "../lib/firebase";
import { AudioPlayer } from "../components/AudioPlayer";

interface Msg { id: string; senderId: string; body: string | null; mediaUrl: string | null; mediaKind: "AUDIO" | "IMAGE" | "VIDEO" | null; deleted: boolean; createdAt: string }
interface ConvItem { id: string; other: UserSummary & { lastSeenAt: string | null }; lastMessage: Msg | null; lastMessageAt: string; unread: number }
interface ConvMeta {
  id: string; other: UserSummary & { lastSeenAt: string | null }; accepted: boolean; otherAccepted: boolean; otherLastReadAt: string | null;
  canSend: boolean; reason: string | null;
}

export function useMessageCounts(enabled: boolean) {
  return useQuery({
    queryKey: ["messages", "unread"],
    queryFn: () => api<{ inbox: number; requests: number }>("/conversations/unread-count"),
    enabled,
    refetchInterval: 10_000,
  });
}

/** Open (or create) a conversation with a member and navigate to it. */
export function useStartConversation() {
  const nav = useNavigate();
  return useMutation({
    mutationFn: (userId: string) => api<{ id: string }>("/conversations", { body: { userId } }),
    onSuccess: (r) => nav(`/messages/${r.id}`),
  });
}

function preview(m: Msg | null, t: (k: TKey) => string, mine: boolean) {
  if (!m) return "";
  const prefix = mine ? `${t("chat.you")}: ` : "";
  if (m.deleted) return prefix + t("chat.deleted");
  if (m.mediaKind === "AUDIO") return prefix + "🎤 " + t("chat.voice");
  if (m.mediaKind === "IMAGE") return prefix + "📷 " + t("chat.photo");
  if (m.mediaKind === "VIDEO") return prefix + "🎬 " + t("chat.video");
  return prefix + (m.body ?? "");
}

const isOnline = (lastSeenAt?: string | null) => !!lastSeenAt && Date.now() - new Date(lastSeenAt).getTime() < 65 * 60_000;

function ConversationList({ activeId }: { activeId?: string }) {
  const { t, fmtNum } = useI18n();
  const timeAgo = useTimeAgo();
  const { user } = useAuth();
  const [folder, setFolder] = useState<"inbox" | "requests">("inbox");
  const counts = useMessageCounts(!!user);
  const q = useQuery({
    queryKey: ["messages", "list", folder],
    queryFn: () => api<{ data: ConvItem[] }>(`/conversations?folder=${folder}`),
    refetchInterval: 8_000,
  });
  return (
    <aside className="chat-list">
      <div className="chat-list-head">
        <h2>{t("chat.title")}</h2>
        <div className="row gap-sm">
          <button className={`pill ${folder === "inbox" ? "active" : ""}`} onClick={() => setFolder("inbox")}>
            {t("chat.inbox")} {!!counts.data?.inbox && <span className="pill-count">{fmtNum(counts.data.inbox)}</span>}
          </button>
          <button className={`pill ${folder === "requests" ? "active" : ""}`} onClick={() => setFolder("requests")}>
            {t("chat.requests")} {!!counts.data?.requests && <span className="pill-count">{fmtNum(counts.data.requests)}</span>}
          </button>
        </div>
      </div>
      {q.isLoading ? <Spinner kind="row" /> : !q.data?.data.length ? (
        <div className="chat-empty-list muted small">{folder === "inbox" ? t("chat.emptyInbox") : t("chat.emptyRequests")}</div>
      ) : (
        <div className="chat-items">
          {q.data.data.map((c) => (
            <Link key={c.id} to={`/messages/${c.id}`} className={`chat-item ${c.id === activeId ? "active" : ""} ${c.unread ? "unread" : ""}`}>
              <span className="chat-avatar">
                <Avatar user={c.other} size={46} />
                {isOnline(c.other.lastSeenAt) && <span className="online-dot" />}
              </span>
              <span className="grow chat-item-text">
                <span className="row between gap-sm">
                  <strong className="ellipsis">{c.other.displayName}</strong>
                  <span className="muted small nowrap">{timeAgo(c.lastMessageAt)}</span>
                </span>
                <span className="row between gap-sm">
                  <span className={`ellipsis small ${c.unread ? "" : "muted"}`} dir="auto">{preview(c.lastMessage, t, c.lastMessage?.senderId === user?.id)}</span>
                  {c.unread > 0 && <span className="unread-badge">{fmtNum(c.unread)}</span>}
                </span>
              </span>
            </Link>
          ))}
        </div>
      )}
    </aside>
  );
}

function dayLabel(iso: string, lang: string) {
  const d = new Date(iso);
  const today = new Date();
  const y = new Date(Date.now() - 86_400_000);
  const same = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  if (same(d, today)) return lang === "ar" ? "اليوم" : "Today";
  if (same(d, y)) return lang === "ar" ? "أمس" : "Yesterday";
  return new Intl.DateTimeFormat(lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", { weekday: "long", day: "numeric", month: "long" }).format(d);
}

function Thread({ id }: { id: string }) {
  const { t, lang, fmtDate, dir } = useI18n();
  const { user } = useAuth();
  const qc = useQueryClient();
  const nav = useNavigate();
  const toast = useToast();
  const scroller = useRef<HTMLDivElement>(null);
  const [text, setText] = useState("");
  const [recording, setRecording] = useState(false);
  const [uploadPct, setUploadPct] = useState<number | null>(null);
  const [live, setLive] = useState<Msg[]>([]);
  const [menu, setMenu] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const stick = useRef(true);

  const meta = useQuery({
    queryKey: ["messages", "conv", id],
    queryFn: () => api<{ conversation: ConvMeta }>(`/conversations/${id}`),
    refetchInterval: 10_000,
  });
  const history = useInfiniteQuery({
    queryKey: ["messages", "thread", id],
    queryFn: ({ pageParam }) => api<{ data: Msg[]; nextCursor: string | null }>(`/conversations/${id}/messages?limit=40${pageParam ? `&before=${pageParam}` : ""}`),
    initialPageParam: "",
    getNextPageParam: (p) => p.nextCursor ?? undefined,
  });

  // Merge history (newest-first pages) with live messages, oldest first, de-duplicated.
  const messages = useMemo(() => {
    const map = new Map<string, Msg>();
    for (const p of history.data?.pages ?? []) for (const m of p.data) map.set(m.id, m);
    for (const m of live) map.set(m.id, m);
    return [...map.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
  }, [history.data, live]);
  const newest = messages[messages.length - 1]?.createdAt;

  useEffect(() => { setLive([]); stick.current = true; }, [id]);

  // Poll for new messages every few seconds while the conversation is open.
  useEffect(() => {
    if (!history.isSuccess) return;
    const tick = async () => {
      if (document.hidden) return;
      const since = newest ?? new Date(0).toISOString();
      const r = await api<{ data: Msg[] }>(`/conversations/${id}/messages?after=${encodeURIComponent(since)}`).catch(() => null);
      if (r?.data.length) setLive((l) => [...l, ...r.data]);
    };
    const h = setInterval(tick, 4000);
    return () => clearInterval(h);
  }, [id, newest, history.isSuccess]);

  // Mark as read whenever new messages from the other side arrive.
  const lastOther = [...messages].reverse().find((m) => m.senderId !== user?.id)?.id;
  useEffect(() => {
    if (!lastOther) return;
    api(`/conversations/${id}/read`, { body: {} }).then(() => {
      qc.invalidateQueries({ queryKey: ["messages", "unread"] });
      qc.invalidateQueries({ queryKey: ["messages", "list"] });
    }).catch(() => {});
  }, [id, lastOther, qc]);

  useLayoutEffect(() => {
    const el = scroller.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  const send = useMutation({
    mutationFn: (payload: { body?: string; mediaUrl?: string; mediaKind?: string }) => api<{ message: Msg }>(`/conversations/${id}/messages`, { body: payload }),
    onSuccess: ({ message }) => {
      track("message_send", { media: message.mediaKind ?? "none" });
      stick.current = true;
      setLive((l) => [...l, message]);
      setText("");
      qc.invalidateQueries({ queryKey: ["messages", "list"] });
      qc.invalidateQueries({ queryKey: ["messages", "conv", id] });
    },
  });
  const sendFile = async (blob: Blob, name: string) => {
    const kind = kindOf(blob.type);
    if (!kind) return toast.show(t("upload.badType"));
    setRecording(false);
    setUploadPct(0);
    try {
      const r = await uploadWithProgress(blob, name, (l, tot) => setUploadPct(Math.round((l / tot) * 100))).promise;
      send.mutate({ mediaUrl: r.url, mediaKind: r.kind });
    } catch (e) {
      toast.show(e instanceof Error ? e.message : t("upload.failed"));
    } finally {
      setUploadPct(null);
    }
  };
  const accept = useMutation({
    mutationFn: () => api(`/conversations/${id}/accept`, { body: {} }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["messages"] }); },
  });
  const removeConv = useMutation({
    mutationFn: () => api(`/conversations/${id}`, { method: "DELETE" }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["messages"] }); nav("/messages"); },
  });
  const block = useMutation({
    mutationFn: () => api(`/users/${meta.data!.conversation.other.id}/block`, { body: {} }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["messages"] }); nav("/messages"); },
  });
  const unsend = useMutation({
    mutationFn: (mid: string) => api(`/conversations/messages/${mid}`, { method: "DELETE" }),
    onSuccess: (_r, mid) => {
      setLive((l) => l.map((m) => (m.id === mid ? { ...m, deleted: true, body: null, mediaUrl: null } : m)));
      qc.invalidateQueries({ queryKey: ["messages", "thread", id] });
    },
  });

  if (meta.isLoading || history.isLoading) return <div className="chat-thread"><Spinner kind="row" count={4} /></div>;
  if (meta.isError) return <div className="chat-thread"><ErrorBox error={meta.error} /></div>;
  const c = meta.data!.conversation;
  const Back = dir === "rtl" ? ArrowRight : ArrowLeft;
  const reasonText: Record<string, TKey> = {
    AWAITING_ACCEPTANCE: "chat.awaiting", BLOCKED: "chat.blocked", UNAVAILABLE: "chat.unavailable",
    PRIVACY_NOBODY: "chat.privacyNobody", PRIVACY_FOLLOWING: "chat.privacyFollowing",
  };

  let lastDay = "";
  return (
    <section className="chat-thread">
      <header className="chat-head">
        <Link to="/messages" className="btn-icon chat-back" aria-label={t("common.back")}><Back size={22} /></Link>
        <Link to={`/u/${c.other.username}`} className="row gap-sm grow chat-peer">
          <span className="chat-avatar"><Avatar user={c.other} size={40} />{isOnline(c.other.lastSeenAt) && <span className="online-dot" />}</span>
          <span className="chat-item-text">
            <strong>{c.other.displayName} <Badges user={c.other} /></strong>
            <span className="muted small">{isOnline(c.other.lastSeenAt) ? t("chat.activeRecently") : `@${c.other.username}`}</span>
          </span>
        </Link>
        <div className="menu-wrap">
          <button className="btn-icon" onClick={() => setMenu(menu === "head" ? null : "head")} aria-label={t("common.actions")}><DotsThreeVertical size={22} weight="bold" /></button>
          {menu === "head" && (
            <div className="menu" role="menu" onClick={() => setMenu(null)}>
              <button onClick={() => void askConfirm({ message: t("chat.confirmDelete"), danger: true }).then((ok) => ok && removeConv.mutate())}><Trash size={16} /> {t("chat.deleteConversation")}</button>
              <button onClick={() => void askConfirm({ message: t("chat.confirmBlock"), danger: true }).then((ok) => ok && block.mutate())}><Prohibit size={16} /> {t("profile.block")}</button>
            </div>
          )}
        </div>
      </header>

      <div className="chat-scroll" ref={scroller} onScroll={(e) => {
        const el = e.currentTarget;
        stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
      }}>
        {history.hasNextPage && (
          <div className="center"><button className="btn btn-ghost btn-sm" onClick={() => { stick.current = false; history.fetchNextPage(); }} disabled={history.isFetchingNextPage}>{t("chat.earlier")}</button></div>
        )}
        {!messages.length && (
          <div className="chat-intro">
            <Avatar user={c.other} size={72} />
            <strong>{c.other.displayName}</strong>
            <p className="muted small">{t("chat.intro")}</p>
          </div>
        )}
        {messages.map((m) => {
          const mine = m.senderId === user?.id;
          const day = dayLabel(m.createdAt, lang);
          const showDay = day !== lastDay;
          lastDay = day;
          const seen = mine && c.otherLastReadAt && c.otherLastReadAt >= m.createdAt;
          return (
            <div key={m.id}>
              {showDay && <div className="chat-day"><span>{day}</span></div>}
              <div className={`bubble-row ${mine ? "mine" : "theirs"}`}>
                <div className={`bubble ${m.deleted ? "deleted" : ""} ${m.mediaKind ? "has-media" : ""}`}>
                  {m.deleted ? (
                    <em>{t("chat.deleted")}</em>
                  ) : (
                    <>
                      {m.mediaKind === "IMAGE" && m.mediaUrl && <a href={mediaUrl(m.mediaUrl)} target="_blank" rel="noreferrer"><img src={mediaUrl(m.mediaUrl)} alt="" loading="lazy" /></a>}
                      {m.mediaKind === "AUDIO" && m.mediaUrl && <AudioPlayer src={mediaUrl(m.mediaUrl)} className="aplayer-compact" />}
                      {m.mediaKind === "VIDEO" && m.mediaUrl && <video controls preload="metadata" src={mediaUrl(m.mediaUrl)} />}
                      {m.body && <p dir="auto">{m.body}</p>}
                    </>
                  )}
                  <span className="bubble-meta">
                    {fmtDate(m.createdAt, { hour: "2-digit", minute: "2-digit" })}
                    {mine && !m.deleted && (seen ? <Checks size={14} weight="bold" className="seen" aria-label={t("chat.seen")} /> : <Check size={14} weight="bold" aria-label={t("chat.sent")} />)}
                  </span>
                </div>
                {!m.deleted && (
                  <div className="bubble-actions">
                    {mine ? (
                      <button className="btn-icon" title={t("chat.unsend")} aria-label={t("chat.unsend")} onClick={() => void askConfirm({ message: t("chat.confirmUnsend"), danger: true }).then((ok) => ok && unsend.mutate(m.id))}><Trash size={15} /></button>
                    ) : (
                      <ReportButton targetType="MESSAGE" targetId={m.id} className="btn-icon report-icon" label={<Flag size={15} />} />
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {!c.accepted && (
        <div className="chat-request">
          <p><strong>{c.other.displayName}</strong> {t("chat.wantsToMessage")}</p>
          <p className="muted small">{t("chat.requestHint")}</p>
          <div className="row wrap gap-sm">
            <button className="btn btn-primary btn-sm" onClick={() => accept.mutate()}>{t("learn.accept")}</button>
            <button className="btn btn-ghost btn-sm" onClick={() => removeConv.mutate()}>{t("common.delete")}</button>
            <button className="btn btn-danger btn-sm" onClick={() => void askConfirm({ message: t("chat.confirmBlock"), danger: true }).then((ok) => ok && block.mutate())}><Prohibit size={14} /> {t("profile.block")}</button>
          </div>
        </div>
      )}
      {c.accepted && !c.otherAccepted && c.canSend && <p className="chat-note muted small">{t("chat.pendingNote")}</p>}

      {recording && (
        <div className="chat-recorder"><Recorder onUse={(b, n) => sendFile(b, n)} onCancel={() => setRecording(false)} /></div>
      )}
      {uploadPct != null && (
        <div className="chat-uploading"><div className="progress-track"><div className="progress-fill uploading" style={{ width: `${uploadPct}%` }} /></div><span className="small muted" dir="ltr">{uploadPct}%</span></div>
      )}
      {c.canSend ? (
        <form className="chat-composer" onSubmit={(e) => { e.preventDefault(); if (text.trim()) send.mutate({ body: text.trim() }); }}>
          <input ref={fileRef} type="file" hidden accept="image/jpeg,image/png,image/webp,image/gif" onChange={(e) => { const f = e.target.files?.[0]; if (f) sendFile(f, f.name); e.target.value = ""; }} />
          <button type="button" className="btn-icon" onClick={() => fileRef.current?.click()} aria-label={t("chat.photo")} title={t("chat.photo")} disabled={uploadPct != null}><ImageIcon size={22} /></button>
          <button type="button" className="btn-icon" onClick={() => setRecording(!recording)} aria-label={t("chat.voice")} title={t("chat.voice")} disabled={uploadPct != null}><Microphone size={22} weight={recording ? "fill" : "regular"} /></button>
          <textarea
            rows={1}
            value={text}
            dir="auto"
            maxLength={4000}
            placeholder={t("chat.placeholder")}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); if (text.trim()) send.mutate({ body: text.trim() }); }
            }}
          />
          <button className="btn-send" disabled={!text.trim() || send.isPending} aria-label={t("chat.send")}><PaperPlaneRight size={20} weight="fill" className="flip-rtl" /></button>
        </form>
      ) : (
        <p className="chat-note muted small">{t(reasonText[c.reason ?? ""] ?? "chat.cannotSend")}</p>
      )}
      {send.error && <div className="chat-error"><ErrorBox error={send.error instanceof ApiError ? send.error : send.error} /></div>}
      {toast.node}
    </section>
  );
}

export function MessagesPage() {
  const { id } = useParams();
  const { t } = useI18n();
  return (
    <div className={`chat ${id ? "has-thread" : ""}`}>
      <ConversationList activeId={id} />
      {id ? <Thread key={id} id={id} /> : (
        <div className="chat-thread chat-placeholder">
          <Empty><ChatsCircle size={56} weight="duotone" /><br />{t("chat.pick")}</Empty>
        </div>
      )}
    </div>
  );
}
