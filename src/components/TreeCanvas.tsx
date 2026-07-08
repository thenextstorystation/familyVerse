"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Member, Relationship } from "@/lib/types";
import { layoutTree, focusSet, spouseOf, parentsOf, childrenOf } from "@/lib/family";
import { PixarAvatar } from "./PixarAvatar";
import { ageOf, daysUntilAnnual, GEN_COLORS, GEN_NAMES } from "@/lib/format";
import { btn } from "./ui";

interface Props {
  members: Member[];
  relationships: Relationship[];
}

const ZOOM_BTN =
  "grid h-11 w-11 cursor-pointer place-items-center rounded-2xl border-2 border-cream-deep bg-card font-display text-lg font-bold text-ink-soft shadow-puff transition hover:border-teal hover:text-teal-deep";

interface ViewState {
  x: number;
  y: number;
  scale: number;
}

export function TreeCanvas({ members, relationships }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<ViewState>({ x: 0, y: 0, scale: 0.8 });
  const [smooth, setSmooth] = useState(true);
  const [selected, setSelected] = useState<string | null>(null);
  const [focus, setFocus] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const dragging = useRef<{ startX: number; startY: number; viewX: number; viewY: number; moved: boolean } | null>(null);
  const pinch = useRef<{ dist: number; scale: number } | null>(null);
  const fittedOnce = useRef(false);

  const visibleMembers = useMemo(() => {
    if (!focus) return members;
    const keep = focusSet(focus, relationships);
    return members.filter((m) => keep.has(m.id));
  }, [members, relationships, focus]);

  const layout = useMemo(() => layoutTree(visibleMembers, relationships), [visibleMembers, relationships]);
  const byId = useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);

  const fitView = useCallback(() => {
    const el = wrapRef.current;
    if (!el) return;
    const { width: cw, height: ch } = el.getBoundingClientRect();
    if (cw < 50 || ch < 50) return; // not laid out yet — ResizeObserver will call again
    const scale = Math.max(0.2, Math.min(cw / layout.width, ch / layout.height, 1.1) * 0.94);
    const x = (cw - layout.width * scale) / 2;
    const y = (ch - layout.height * scale) / 2;
    setSmooth(fittedOnce.current); // first fit lands instantly, later ones glide
    fittedOnce.current = true;
    setView({ x, y, scale });
  }, [layout.width, layout.height]);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    // fit on mount and whenever the container's size settles/changes
    const ro = new ResizeObserver(() => fitView());
    ro.observe(el);
    fitView();
    return () => ro.disconnect();
  }, [fitView]);

  // search
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return members
      .filter((m) => m.fullName.toLowerCase().includes(q) || m.nickname?.toLowerCase().includes(q))
      .slice(0, 6);
  }, [query, members]);

  function centerOn(id: string) {
    const node = layout.nodes.find((n) => n.member.id === id);
    const el = wrapRef.current;
    if (!node || !el) return;
    const { width: cw, height: ch } = el.getBoundingClientRect();
    const scale = Math.max(view.scale, 0.9);
    setSmooth(true);
    setView({ x: cw / 2 - node.x * scale, y: ch / 2 - node.y * scale, scale });
    setSelected(id);
  }

  // pointer pan
  function onPointerDown(e: React.PointerEvent) {
    if ((e.target as HTMLElement).closest("[data-node]")) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setSmooth(false);
    dragging.current = { startX: e.clientX, startY: e.clientY, viewX: view.x, viewY: view.y, moved: false };
  }
  function onPointerMove(e: React.PointerEvent) {
    const d = dragging.current;
    if (!d) return;
    const dx = e.clientX - d.startX, dy = e.clientY - d.startY;
    if (Math.abs(dx) + Math.abs(dy) > 4) d.moved = true;
    setView((v) => ({ ...v, x: d.viewX + dx, y: d.viewY + dy }));
  }
  function onPointerUp() {
    if (dragging.current && !dragging.current.moved) setSelected(null);
    dragging.current = null;
  }

  // wheel zoom (toward cursor) — native listener because React's onWheel is passive
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      setSmooth(false);
      const rect = el.getBoundingClientRect();
      const mx = e.clientX - rect.left, my = e.clientY - rect.top;
      setView((v) => {
        const factor = Math.exp(-e.deltaY * 0.0015);
        const scale = Math.min(2, Math.max(0.25, v.scale * factor));
        const k = scale / v.scale;
        return { scale, x: mx - (mx - v.x) * k, y: my - (my - v.y) * k };
      });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  // touch pinch
  function onTouchMove(e: React.TouchEvent) {
    if (e.touches.length !== 2) return;
    const [a, b] = [e.touches[0], e.touches[1]];
    const dist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    if (!pinch.current) {
      pinch.current = { dist, scale: view.scale };
      return;
    }
    const scale = Math.min(2, Math.max(0.25, pinch.current.scale * (dist / pinch.current.dist)));
    setView((v) => ({ ...v, scale }));
  }

  const selectedMember = selected ? byId.get(selected) : null;
  const selectedNode = selected ? layout.nodes.find((n) => n.member.id === selected) : null;

  return (
    <div className="relative h-[calc(100dvh-190px)] min-h-105 overflow-hidden rounded-blob border-2 border-sky-deep/70 bg-gradient-to-b from-sky/70 via-cream to-amber-soft/60 shadow-puff-lg lg:h-[calc(100dvh-150px)]">
      {/* Controls */}
      <div className="absolute left-3 top-3 z-20 flex w-[calc(100%-24px)] flex-wrap items-center gap-2 sm:w-auto">
        <div className="relative">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="🔍 Find someone…"
            aria-label="Search family members"
            className="w-56 rounded-2xl border-2 border-cream-deep bg-card px-4 py-2.5 text-sm font-bold shadow-puff outline-none transition placeholder:text-ink-faint focus:border-teal"
          />
          {results.length > 0 && (
            <div className="animate-pop absolute left-0 top-12 z-30 w-64 overflow-hidden rounded-2xl border-2 border-cream-deep bg-card shadow-puff-lg">
              {results.map((m) => (
                <button
                  key={m.id}
                  onClick={() => { setQuery(""); setFocus(null); setTimeout(() => centerOn(m.id), 0); }}
                  className="flex w-full cursor-pointer items-center gap-2.5 px-3 py-2 text-left transition hover:bg-teal-soft"
                >
                  <PixarAvatar member={m} size={34} />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-extrabold">{m.fullName}</span>
                    <span className="block text-[11px] font-bold text-ink-faint">{m.nickname ?? m.hometown ?? ""}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {focus && (
          <button onClick={() => { setFocus(null); setSelected(null); setTimeout(fitView, 0); }} className={btn.soft + " !py-2"}>
            ✕ Show whole family
          </button>
        )}
      </div>

      {/* zoom buttons */}
      <div className="absolute bottom-3 right-3 z-20 flex flex-col gap-1.5">
        <button
          onClick={() => { setSmooth(true); setView((v) => ({ ...v, scale: Math.min(2, v.scale * 1.25) })); }}
          aria-label="Zoom in"
          className={ZOOM_BTN}
        >
          +
        </button>
        <button
          onClick={() => { setSmooth(true); setView((v) => ({ ...v, scale: Math.max(0.25, v.scale / 1.25) })); }}
          aria-label="Zoom out"
          className={ZOOM_BTN}
        >
          −
        </button>
        <button onClick={fitView} aria-label="Fit to screen" className={ZOOM_BTN}>
          ⤢
        </button>
      </div>

      {/* generation legend */}
      <div className="absolute bottom-3 left-3 z-20 hidden gap-2 rounded-2xl border-2 border-cream-deep bg-card/85 px-3 py-2 shadow-puff backdrop-blur sm:flex">
        {GEN_NAMES.map((g, i) => (
          <span key={g} className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wide text-ink-soft">
            <span className="h-3 w-3 rounded-full" style={{ background: GEN_COLORS[i] }} aria-hidden />
            {g}
          </span>
        ))}
      </div>

      {/* Canvas */}
      <div
        ref={wrapRef}
        className="h-full w-full cursor-grab touch-none select-none active:cursor-grabbing"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onTouchMove={onTouchMove}
        onTouchEnd={() => (pinch.current = null)}
        role="application"
        aria-label="Family tree canvas — drag to pan, scroll to zoom"
      >
        <div
          className="origin-top-left will-change-transform"
          style={{
            width: layout.width,
            height: layout.height,
            transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
            // camera-style ease for programmatic moves; instant while dragging/zooming
            transition: smooth ? "transform 0.6s cubic-bezier(0.22, 1, 0.36, 1)" : "none",
          }}
        >
          {/* edges */}
          <svg width={layout.width} height={layout.height} className="absolute inset-0" aria-hidden>
            {layout.edges.map((e, i) =>
              e.kind === "couple" ? (
                <g key={i}>
                  <path
                    d={`M ${e.x1} ${e.y1} L ${e.x2} ${e.y2}`}
                    stroke="#e8a5b8"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeDasharray="1 9"
                  />
                  <text x={(e.x1 + e.x2) / 2} y={(e.y1 + e.y2) / 2 + 5} textAnchor="middle" fontSize="13" aria-hidden>❤️</text>
                </g>
              ) : (
                <path
                  key={i}
                  d={`M ${e.x1} ${e.y1} C ${e.x1} ${e.midY} ${e.x2} ${e.midY} ${e.x2} ${e.y2}`}
                  stroke="#8fc7bb"
                  strokeWidth="3"
                  fill="none"
                  strokeLinecap="round"
                />
              ),
            )}
          </svg>

          {/* nodes */}
          {layout.nodes.map((n, i) => {
            const m = n.member;
            const isSel = selected === m.id;
            const bday = !m.deathDate && daysUntilAnnual(m.birthDate) !== null;
            return (
              <button
                key={m.id}
                data-node
                onClick={() => setSelected(isSel ? null : m.id)}
                className="group absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer"
                style={{ left: n.x, top: n.y, width: 150 }}
                aria-label={`${m.fullName}${m.deathDate ? " (late)" : ""}`}
              >
                <div
                  className="animate-pop flex flex-col items-center gap-1.5 transition-transform duration-200 group-hover:-translate-y-1.5"
                  style={{ animationDelay: `${Math.min(i * 40, 900)}ms` }}
                >
                  <span
                    className={`animate-bob rounded-full transition ${isSel ? "ring-4 ring-coral ring-offset-2 ring-offset-cream" : ""}`}
                    style={{ animationDelay: `${(i % 7) * 0.45}s` }}
                  >
                    <PixarAvatar member={m} size={n.gen >= 3 ? 74 : 84} ring={GEN_COLORS[n.gen % GEN_COLORS.length]} celebrating={bday} />
                  </span>
                  <span className="max-w-full truncate rounded-full border-2 border-cream-deep bg-card px-3 py-0.5 text-[12.5px] font-extrabold shadow-puff">
                    {m.nickname ?? m.fullName.split(" ")[0]}
                  </span>
                  {m.deathDate && (
                    <span className="text-[10px] font-black uppercase tracking-widest text-amber-deep">
                      {new Date(m.birthDate).getFullYear()}–{new Date(m.deathDate).getFullYear()}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* profile card */}
      {selectedMember && selectedNode && (
          <div
            key={selectedMember.id}
            className="animate-pop absolute inset-x-3 bottom-3 z-30 mx-auto max-w-md rounded-blob border-2 border-cream-deep bg-card p-4 shadow-puff-lg sm:inset-x-auto sm:right-3 sm:w-96"
          >
            <div className="flex items-start gap-3.5">
              <PixarAvatar member={selectedMember} size={72} ring={GEN_COLORS[selectedNode.gen % GEN_COLORS.length]} />
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-display text-lg font-bold leading-tight">{selectedMember.fullName}</div>
                    <div className="text-[12px] font-bold text-ink-faint">
                      {selectedMember.deathDate
                        ? `${new Date(selectedMember.birthDate).getFullYear()} – ${new Date(selectedMember.deathDate).getFullYear()} · remembered with love`
                        : `${ageOf(selectedMember)} yrs · ${selectedMember.hometown ?? ""}`}
                    </div>
                  </div>
                  <button onClick={() => setSelected(null)} className="cursor-pointer rounded-lg p-1 text-ink-faint hover:bg-cream-deep" aria-label="Close">✕</button>
                </div>
                {selectedMember.bio && (
                  <p className="mt-1.5 line-clamp-2 text-[13px] font-semibold leading-snug text-ink-soft">{selectedMember.bio}</p>
                )}
                <RelationSummary member={selectedMember} byId={byId} relationships={relationships} />
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link href={`/members/${selectedMember.id}`} className={btn.teal + " !px-4 !py-1.5 !text-[13px]"}>
                    Full profile
                  </Link>
                  <button
                    onClick={() => { setFocus(selectedMember.id); setSelected(null); setTimeout(fitView, 30); }}
                    className={btn.soft + " !px-4 !py-1.5 !text-[13px]"}
                  >
                    🌳 Their tree
                  </button>
                  <Link href={`/relation?b=${selectedMember.id}`} className={btn.soft + " !px-4 !py-1.5 !text-[13px]"}>
                    🧭 Related how?
                  </Link>
                </div>
              </div>
            </div>
          </div>
      )}
    </div>
  );
}

function RelationSummary({ member, byId, relationships }: { member: Member; byId: Map<string, Member>; relationships: Relationship[] }) {
  const s = spouseOf(member.id, relationships);
  const ps = parentsOf(member.id, relationships);
  const cs = childrenOf(member.id, relationships);
  const name = (id: string) => {
    const m = byId.get(id);
    return m ? m.nickname ?? m.fullName.split(" ")[0] : id;
  };
  const bits: string[] = [];
  if (s) bits.push(`💑 ${name(s)}`);
  if (ps.length) bits.push(`👪 ${ps.map(name).join(" & ")}`);
  if (cs.length) bits.push(`🧒 ${cs.map(name).join(", ")}`);
  if (!bits.length) return null;
  return <p className="mt-1.5 truncate text-[12px] font-bold text-ink-faint">{bits.join("   ·   ")}</p>;
}
