import type { Member, Relationship, RelationshipType } from "./types";

/** Derived relationship helpers + the tree layout used by the canvas. */

export function parentsOf(id: string, rels: Relationship[]): string[] {
  return rels.filter((r) => (r.type === "parent" || r.type === "adopted" || r.type === "step") && r.to === id).map((r) => r.from);
}

export function childrenOf(id: string, rels: Relationship[]): string[] {
  return rels.filter((r) => (r.type === "parent" || r.type === "adopted" || r.type === "step") && r.from === id).map((r) => r.to);
}

export function spouseOf(id: string, rels: Relationship[]): string | undefined {
  const r = rels.find((r) => r.type === "spouse" && (r.from === id || r.to === id));
  if (!r) return undefined;
  return r.from === id ? r.to : r.from;
}

export function siblingsOf(id: string, rels: Relationship[]): string[] {
  const ps = parentsOf(id, rels);
  const sibs = new Set<string>();
  for (const p of ps) for (const c of childrenOf(p, rels)) if (c !== id) sibs.add(c);
  return [...sibs];
}

/** Generation index per member (0 = oldest), from parent edges. */
export function generations(members: Member[], rels: Relationship[]): Map<string, number> {
  const gen = new Map<string, number>();
  const related = new Set<string>();
  for (const r of rels) { related.add(r.from); related.add(r.to); }
  // BFS only from connected members; unmapped newcomers fall to the last row below
  const roots = members.filter((m) => related.has(m.id) && parentsOf(m.id, rels).length === 0 && !spouseHasParents(m.id, rels));
  function spouseHasParents(id: string, rels: Relationship[]): boolean {
    const s = spouseOf(id, rels);
    return s ? parentsOf(s, rels).length > 0 : false;
  }
  const queue: Array<[string, number]> = roots.map((m) => [m.id, 0]);
  while (queue.length) {
    const [id, g] = queue.shift()!;
    if (gen.has(id) && gen.get(id)! >= g) continue;
    gen.set(id, g);
    const s = spouseOf(id, rels);
    if (s && (!gen.has(s) || gen.get(s)! < g)) queue.push([s, g]);
    for (const c of childrenOf(id, rels)) queue.push([c, g + 1]);
  }
  // anyone untouched (isolated) goes to the last generation
  const maxG = Math.max(0, ...gen.values());
  for (const m of members) if (!gen.has(m.id)) gen.set(m.id, maxG);
  return gen;
}

export interface TreeNode {
  member: Member;
  x: number;
  y: number;
  gen: number;
}

export interface TreeEdge {
  kind: "couple" | "child";
  from: string; // member id (couple) or couple key (child)
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  midX?: number;
  midY?: number;
}

export interface TreeLayout {
  nodes: TreeNode[];
  edges: TreeEdge[];
  width: number;
  height: number;
}

const NODE_W = 150;
const ROW_H = 235;
const COUPLE_GAP = 12;
const GROUP_GAP = 56;

/**
 * Row-per-generation layout. Couples sit adjacent; children center under
 * their parents where possible via a two-pass average-and-relax pass.
 */
export function layoutTree(members: Member[], rels: Relationship[]): TreeLayout {
  const active = members.filter((m) => m.status === "active");
  const gen = generations(active, rels);
  const byId = new Map(active.map((m) => [m.id, m]));
  const maxGen = Math.max(...gen.values());

  // build "units" per generation: a unit is a couple or single
  interface Unit { ids: string[]; x: number; gen: number }
  const unitOf = new Map<string, Unit>();
  const rows: Unit[][] = Array.from({ length: maxGen + 1 }, () => []);
  const placed = new Set<string>();

  for (let g = 0; g <= maxGen; g++) {
    for (const m of active) {
      if (gen.get(m.id) !== g || placed.has(m.id)) continue;
      const s = spouseOf(m.id, rels);
      const ids = s && byId.has(s) && gen.get(s) === g && !placed.has(s) ? [m.id, s] : [m.id];
      ids.forEach((id) => placed.add(id));
      const unit: Unit = { ids, x: 0, gen: g };
      ids.forEach((id) => unitOf.set(id, unit));
      rows[g].push(unit);
    }
  }

  const unitWidth = (u: Unit) => u.ids.length * NODE_W + (u.ids.length - 1) * COUPLE_GAP;

  // initial packing left→right
  for (const row of rows) {
    let x = 0;
    for (const u of row) {
      u.x = x;
      x += unitWidth(u) + GROUP_GAP;
    }
  }

  // relax: pull parents over children and children under parents (few passes)
  const unitChildren = (u: Unit) => {
    const kids = new Set<string>();
    for (const id of u.ids) for (const c of childrenOf(id, rels)) if (byId.has(c)) kids.add(c);
    return [...kids].map((c) => unitOf.get(c)!).filter(Boolean);
  };
  const unitCenter = (u: Unit) => u.x + unitWidth(u) / 2;

  for (let pass = 0; pass < 6; pass++) {
    // parents toward children centroid (bottom-up)
    for (let g = maxGen - 1; g >= 0; g--) {
      for (const u of rows[g]) {
        const kids = unitChildren(u);
        if (!kids.length) continue;
        const target = kids.reduce((s, k) => s + unitCenter(k), 0) / kids.length;
        u.x += (target - unitCenter(u)) * 0.8;
      }
      resolveOverlaps(rows[g]);
    }
    // children toward parents centroid (top-down)
    for (let g = 1; g <= maxGen; g++) {
      for (const u of rows[g]) {
        const parentUnits = new Set<Unit>();
        for (const id of u.ids) for (const p of parentsOf(id, rels)) {
          const pu = unitOf.get(p);
          if (pu) parentUnits.add(pu);
        }
        if (!parentUnits.size) continue;
        const target = [...parentUnits].reduce((s, p) => s + unitCenter(p), 0) / parentUnits.size;
        u.x += (target - unitCenter(u)) * 0.5;
      }
      resolveOverlaps(rows[g]);
    }
  }

  function resolveOverlaps(row: Unit[]) {
    row.sort((a, b) => a.x - b.x);
    for (let i = 1; i < row.length; i++) {
      const prev = row[i - 1];
      const minX = prev.x + unitWidth(prev) + GROUP_GAP;
      if (row[i].x < minX) row[i].x = minX;
    }
    // recentre drift
  }

  // normalise to positive coords
  let minX = Infinity;
  for (const row of rows) for (const u of row) minX = Math.min(minX, u.x);
  for (const row of rows) for (const u of row) u.x -= minX - 40;

  const nodes: TreeNode[] = [];
  const pos = new Map<string, { x: number; y: number }>();
  for (const row of rows) {
    for (const u of row) {
      u.ids.forEach((id, i) => {
        const x = u.x + i * (NODE_W + COUPLE_GAP) + NODE_W / 2;
        const y = u.gen * ROW_H + 110;
        pos.set(id, { x, y });
        nodes.push({ member: byId.get(id)!, x, y, gen: u.gen });
      });
    }
  }

  const edges: TreeEdge[] = [];
  // couple edges
  for (const r of rels) {
    if (r.type !== "spouse") continue;
    const a = pos.get(r.from), b = pos.get(r.to);
    if (!a || !b) continue;
    edges.push({ kind: "couple", from: `${r.from}|${r.to}`, x1: a.x, y1: a.y, x2: b.x, y2: b.y });
  }
  // child edges: from midpoint of parent couple (or single parent) down to child
  const childRels = rels.filter((r) => r.type === "parent" || r.type === "adopted" || r.type === "step");
  const byChild = new Map<string, string[]>();
  for (const r of childRels) {
    if (!pos.get(r.to) || !pos.get(r.from)) continue;
    byChild.set(r.to, [...(byChild.get(r.to) ?? []), r.from]);
  }
  for (const [child, parents] of byChild) {
    const c = pos.get(child)!;
    const px = parents.reduce((s, p) => s + pos.get(p)!.x, 0) / parents.length;
    const py = parents.reduce((s, p) => s + pos.get(p)!.y, 0) / parents.length;
    edges.push({ kind: "child", from: parents.join("|"), x1: px, y1: py + 62, x2: c.x, y2: c.y - 68, midY: (py + 62 + c.y - 68) / 2 });
  }

  let width = 0, height = 0;
  for (const n of nodes) {
    width = Math.max(width, n.x + NODE_W);
    height = Math.max(height, n.y + 140);
  }
  return { nodes, edges, width: width + 40, height: height + 40 };
}

function isAncestorOf(candidate: string, of: string, rels: Relationship[]): boolean {
  const stack = [of];
  const seen = new Set<string>();
  while (stack.length) {
    const cur = stack.pop()!;
    for (const p of parentsOf(cur, rels)) {
      if (p === candidate) return true;
      if (!seen.has(p)) { seen.add(p); stack.push(p); }
    }
  }
  return false;
}

/**
 * Validate a proposed link (req 16): no self-relations, no duplicate links,
 * max two parents, no circular ancestry, one spouse per person.
 * For parent-ish types, `from` is the parent and `to` the child.
 */
export function validateRelationship(
  from: string,
  to: string,
  type: RelationshipType,
  rels: Relationship[],
): { ok: true } | { ok: false; reason: string } {
  if (from === to) return { ok: false, reason: "Someone can't be related to themselves." };
  const dup = rels.some(
    (r) => (r.from === from && r.to === to) || (r.type === "spouse" && type === "spouse" && r.from === to && r.to === from),
  );
  if (dup) return { ok: false, reason: "These two are already linked." };

  if (type === "spouse") {
    if (spouseOf(from, rels)) return { ok: false, reason: "The first person already has a partner on the tree." };
    if (spouseOf(to, rels)) return { ok: false, reason: "The second person already has a partner on the tree." };
    return { ok: true };
  }

  // parent / adopted / step — from is the parent, to the child
  if (parentsOf(to, rels).length >= 2) return { ok: false, reason: "That person already has two parents mapped." };
  if (isAncestorOf(to, from, rels)) return { ok: false, reason: "That would make someone their own ancestor — impossible loop." };
  return { ok: true };
}

/** ids to keep when focusing the tree on one person */
export function focusSet(id: string, rels: Relationship[]): Set<string> {
  const keep = new Set<string>([id]);
  // ancestors
  const up = [id];
  while (up.length) {
    const cur = up.pop()!;
    for (const p of parentsOf(cur, rels)) if (!keep.has(p)) { keep.add(p); up.push(p); }
  }
  // descendants
  const down = [id];
  while (down.length) {
    const cur = down.pop()!;
    for (const c of childrenOf(cur, rels)) if (!keep.has(c)) { keep.add(c); down.push(c); }
  }
  // spouses + siblings of the focus person
  for (const s of siblingsOf(id, rels)) keep.add(s);
  for (const k of [...keep]) {
    const s = spouseOf(k, rels);
    if (s) keep.add(s);
  }
  return keep;
}
