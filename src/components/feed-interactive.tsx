"use client";

import { useRef, useState, useTransition } from "react";
import { motion, AnimatePresence } from "motion/react";
import type { Member, Poll, Post, ReactionKind } from "@/lib/types";
import { addComment, createPost, toggleReaction, votePoll } from "@/lib/actions";
import { PixarAvatar } from "./PixarAvatar";
import { btn } from "./ui";
import { timeAgo, TODAY } from "@/lib/format";

const EMOJI: Record<ReactionKind, string> = { like: "👍", love: "❤️", laugh: "😂" };

export function ReactionBar({ post, meId }: { post: Post; meId: string }) {
  const [pending, start] = useTransition();
  return (
    <div className="flex items-center gap-1.5">
      {(Object.keys(EMOJI) as ReactionKind[]).map((k) => {
        const ids = post.reactions[k];
        const mine = ids.includes(meId);
        return (
          <motion.button
            key={k}
            whileTap={{ scale: 0.85 }}
            disabled={pending}
            onClick={() => start(() => toggleReaction(post.id, k))}
            className={`flex cursor-pointer items-center gap-1 rounded-full border-2 px-2.5 py-1 text-[13px] font-extrabold transition ${
              mine
                ? "border-coral bg-coral-soft text-coral-deep"
                : "border-transparent bg-cream-deep text-ink-soft hover:border-coral/40"
            }`}
            aria-pressed={mine}
            aria-label={`${k} (${ids.length})`}
          >
            <span aria-hidden>{EMOJI[k]}</span>
            {ids.length > 0 && <span className="tabular-nums">{ids.length}</span>}
          </motion.button>
        );
      })}
    </div>
  );
}

export function CommentSection({ post, me, membersById }: { post: Post; me: Member; membersById: Record<string, Member> }) {
  const [open, setOpen] = useState(post.comments.length > 0 && post.comments.length <= 2);
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, start] = useTransition();

  return (
    <div>
      <button onClick={() => setOpen(!open)} className={btn.ghost} aria-expanded={open}>
        💬 {post.comments.length} {post.comments.length === 1 ? "comment" : "comments"}
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="mt-2 space-y-2 border-t-2 border-cream-deep pt-3">
              {post.comments.map((c) => {
                const author = membersById[c.author];
                return (
                  <div key={c.id} className="flex items-start gap-2.5">
                    {author && <PixarAvatar member={author} size={30} />}
                    <div className="min-w-0 flex-1 rounded-2xl rounded-tl-md bg-cream-deep/70 px-3 py-2">
                      <span className="text-[13px] font-extrabold">{author ? author.nickname ?? author.fullName.split(" ")[0] : c.author}</span>
                      <span className="ml-2 text-[11px] font-bold text-ink-faint">{timeAgo(c.createdAt)}</span>
                      <p className="text-[14px] font-semibold leading-snug text-ink-soft">{c.text}</p>
                    </div>
                  </div>
                );
              })}
              <form
                ref={formRef}
                action={(fd) => start(async () => { await addComment(post.id, fd); formRef.current?.reset(); })}
                className="flex items-center gap-2.5"
              >
                <PixarAvatar member={me} size={30} />
                <input
                  name="text"
                  required
                  disabled={pending}
                  placeholder="Write a comment…"
                  aria-label="Write a comment"
                  className="min-w-0 flex-1 rounded-full border-2 border-cream-deep bg-card px-4 py-2 text-sm font-semibold outline-none transition placeholder:text-ink-faint focus:border-teal"
                />
                <button className={btn.teal + " !px-4 !py-2 !text-sm"} disabled={pending}>Post</button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Composer({ me, pages, defaultPageId }: { me: Member; pages: Array<{ id: string; name: string }>; defaultPageId?: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, start] = useTransition();
  if (me.role === "viewer") return null;
  return (
    <form
      ref={formRef}
      action={(fd) => start(async () => { await createPost(fd); formRef.current?.reset(); })}
      className="rounded-blob border-2 border-cream-deep bg-card p-4 shadow-puff"
    >
      <div className="flex items-start gap-3">
        <PixarAvatar member={me} size={44} />
        <textarea
          name="text"
          required
          rows={2}
          disabled={pending}
          placeholder={`What's happening, ${me.nickname ?? me.fullName.split(" ")[0]}?`}
          aria-label="Write a post"
          className="min-h-16 flex-1 resize-none rounded-2xl border-2 border-cream-deep bg-cream/60 px-4 py-3 text-[15px] font-semibold outline-none transition placeholder:text-ink-faint focus:border-teal"
        />
      </div>
      <div className="mt-3 flex items-center justify-between gap-3 pl-14">
        <select
          name="pageId"
          aria-label="Share to"
          defaultValue={defaultPageId ?? ""}
          className="cursor-pointer rounded-xl border-2 border-cream-deep bg-card px-3 py-1.5 text-[13px] font-extrabold text-ink-soft outline-none focus:border-teal"
        >
          <option value="">🌏 Whole family</option>
          {pages.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
        <button className={btn.primary + " !py-2 !text-sm"} disabled={pending}>
          {pending ? "Sharing…" : "Share"}
        </button>
      </div>
    </form>
  );
}

export function PollWidget({ poll, me, membersById }: { poll: Poll; me: Member; membersById: Record<string, Member> }) {
  const closed = new Date(poll.deadline) < TODAY;
  const myVotes = poll.votes[me.id] ?? [];
  const [selected, setSelected] = useState<string[]>(myVotes);
  const [pending, start] = useTransition();
  const canVote = !closed && me.status === "active";

  const counts = new Map<string, number>();
  let totalVoters = 0;
  for (const v of Object.values(poll.votes)) {
    totalVoters++;
    for (const o of v) counts.set(o, (counts.get(o) ?? 0) + 1);
  }
  const maxCount = Math.max(1, ...counts.values());
  const dirty = JSON.stringify([...selected].sort()) !== JSON.stringify([...myVotes].sort());

  function toggle(id: string) {
    if (!canVote) return;
    setSelected((cur) =>
      poll.multi
        ? cur.includes(id) ? cur.filter((x) => x !== id) : cur.length >= 2 ? cur : [...cur, id]
        : [id],
    );
  }

  const deadline = new Date(poll.deadline);
  const daysLeft = Math.ceil((deadline.getTime() - TODAY.getTime()) / 86400000);

  return (
    <div className="rounded-blob border-2 border-sky-deep/50 bg-sky/50 p-5 shadow-puff">
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-display text-lg font-bold leading-snug">{poll.question}</h3>
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-black uppercase tracking-wide ${closed ? "bg-cream-deep text-ink-faint" : "bg-amber-soft text-amber-deep"}`}>
          {closed ? "Closed" : daysLeft <= 1 ? "Closes today!" : `${daysLeft}d left`}
        </span>
      </div>

      <div className="mt-4 space-y-2.5">
        {poll.options.map((o) => {
          const n = counts.get(o.id) ?? 0;
          const pct = totalVoters ? Math.round((n / totalVoters) * 100) : 0;
          const isSel = selected.includes(o.id);
          const leading = n === maxCount && n > 0;
          return (
            <button
              key={o.id}
              onClick={() => toggle(o.id)}
              disabled={!canVote || pending}
              aria-pressed={isSel}
              className={`relative block w-full overflow-hidden rounded-2xl border-2 px-4 py-2.5 text-left transition ${
                canVote ? "cursor-pointer" : "cursor-default"
              } ${isSel ? "border-teal bg-card" : "border-transparent bg-card/80 hover:border-teal/40"}`}
            >
              <motion.span
                className={`absolute inset-y-0 left-0 ${leading ? "bg-teal-soft" : "bg-cream-deep/80"}`}
                initial={{ width: 0 }}
                animate={{ width: `${pct}%` }}
                transition={{ type: "spring", stiffness: 120, damping: 22 }}
              />
              <span className="relative flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-[14.5px] font-extrabold">
                  <span
                    className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 text-[10px] text-white ${isSel ? "border-teal bg-teal" : "border-ink-faint/40 bg-card"}`}
                    aria-hidden
                  >
                    {isSel ? "✓" : ""}
                  </span>
                  {o.label}
                </span>
                <span className="shrink-0 text-[13px] font-black tabular-nums text-ink-soft">{pct}%</span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex items-center justify-between gap-3">
        <div className="flex items-center">
          {Object.keys(poll.votes).slice(0, 6).map((id, i) => {
            const m = membersById[id];
            return m ? (
              <span key={id} className="-ml-1.5 first:ml-0" style={{ zIndex: 6 - i }}>
                <PixarAvatar member={m} size={24} title={m.fullName} />
              </span>
            ) : null;
          })}
          <span className="ml-2 text-[12.5px] font-bold text-ink-faint">{totalVoters} voted</span>
        </div>
        {canVote && dirty && selected.length > 0 && (
          <button
            className={btn.teal + " !px-4 !py-1.5 !text-sm"}
            disabled={pending}
            onClick={() => start(() => votePoll(poll.id, selected))}
          >
            {pending ? "Saving…" : myVotes.length ? "Change vote" : "Vote"}
          </button>
        )}
      </div>
    </div>
  );
}
