import type { Member, Relationship } from "./types";
import { parentsOf, spouseOf } from "./family";

/**
 * "How is X related to me?" — path-finding between any two members.
 * Blood paths go through nearest common ancestors; marriage paths go
 * through one spouse hop. Terms are gendered, sibling terms use relative
 * age, and the classics get their Malayalam names.
 */

export interface KinshipResult {
  term: string; // "your first cousin"
  malayalam?: string; // "Chettan"
  path: string[]; // member ids from A to B inclusive
  viaMarriage: boolean;
}

/** ancestor id -> chain [start, …, ancestor] with minimal depth */
function ancestorChains(id: string, rels: Relationship[]): Map<string, string[]> {
  const chains = new Map<string, string[]>();
  const queue: string[][] = [[id]];
  while (queue.length) {
    const chain = queue.shift()!;
    const cur = chain[chain.length - 1];
    for (const p of parentsOf(cur, rels)) {
      if (chains.has(p)) continue;
      const next = [...chain, p];
      chains.set(p, next);
      queue.push(next);
    }
  }
  return chains;
}

const GREATS = ["", "great-", "great-great-", "great-great-great-"];

function ancestorTerm(depth: number, b: Member): { term: string; malayalam?: string } {
  if (depth === 1) {
    return b.gender === "male" ? { term: "father", malayalam: "Achan" } : { term: "mother", malayalam: "Amma" };
  }
  const g = GREATS[Math.min(depth - 2, 3)] ?? "distant ";
  return b.gender === "male"
    ? { term: `${g}grandfather`, malayalam: "Muthashan" }
    : { term: `${g}grandmother`, malayalam: "Muthashi" };
}

function descendantTerm(depth: number, b: Member): { term: string; malayalam?: string } {
  const g = GREATS[Math.min(depth - 2, 3)] ?? "distant ";
  if (depth === 1) {
    return b.gender === "male" ? { term: "son", malayalam: "Mon" } : { term: "daughter", malayalam: "Mol" };
  }
  return { term: `${g}grand${b.gender === "male" ? "son" : "daughter"}` };
}

function siblingTerm(a: Member, b: Member): { term: string; malayalam?: string } {
  const bOlder = new Date(b.birthDate) < new Date(a.birthDate);
  if (b.gender === "male") {
    return bOlder ? { term: "elder brother", malayalam: "Chettan" } : { term: "younger brother", malayalam: "Aniyan" };
  }
  return bOlder ? { term: "elder sister", malayalam: "Chechi" } : { term: "younger sister", malayalam: "Aniyathi" };
}

const ORDINALS = ["", "first", "second", "third", "fourth", "fifth"];

/** term for B relative to A along a blood path, or null if unrelated by blood */
function bloodKinship(a: Member, b: Member, members: Map<string, Member>, rels: Relationship[]): KinshipResult | null {
  if (a.id === b.id) return { term: "yourself", path: [a.id], viaMarriage: false };
  const upA = ancestorChains(a.id, rels);
  const upB = ancestorChains(b.id, rels);

  // direct line
  if (upA.has(b.id)) {
    const chain = upA.get(b.id)!;
    const t = ancestorTerm(chain.length - 1, b);
    return { ...t, term: `your ${t.term}`, path: chain, viaMarriage: false };
  }
  if (upB.has(a.id)) {
    const chain = upB.get(a.id)!;
    const t = descendantTerm(chain.length - 1, b);
    return { ...t, term: `your ${t.term}`, path: [...chain].reverse(), viaMarriage: false };
  }

  // nearest common ancestor
  let best: { ca: string; da: number; db: number } | null = null;
  for (const [ca, chainA] of upA) {
    const chainB = upB.get(ca);
    if (!chainB) continue;
    const da = chainA.length - 1, db = chainB.length - 1;
    if (!best || da + db < best.da + best.db) best = { ca, da, db };
  }
  if (!best) return null;

  const chainA = upA.get(best.ca)!;
  const chainB = upB.get(best.ca)!;
  const path = [...chainA, ...[...chainB].reverse().slice(1)];
  const { da, db } = best;

  if (da === 1 && db === 1) {
    const t = siblingTerm(a, b);
    return { ...t, term: `your ${t.term}`, path, viaMarriage: false };
  }
  if (db === 1) {
    // B is a sibling of A's ancestor: uncle (da=2), granduncle (3), great-granduncle (4)…
    const g = da <= 2 ? "" : GREATS[Math.min(da - 3, 3)] + "grand";
    const t = b.gender === "male" ? `${g}uncle` : `${g}aunt`;
    return { term: `your ${t}`, path, viaMarriage: false };
  }
  if (da === 1) {
    const g = db <= 2 ? "" : GREATS[Math.min(db - 3, 3)] + "grand";
    const t = b.gender === "male" ? `${g}nephew` : `${g}niece`;
    return { term: `your ${t}`, path, viaMarriage: false };
  }
  const degree = Math.min(da, db) - 1;
  const removed = Math.abs(da - db);
  const deg = ORDINALS[degree] ?? `${degree}th`;
  const rem = removed === 0 ? "" : removed === 1 ? ", once removed" : `, ${removed}× removed`;
  return { term: `your ${deg} cousin${rem}`, path, viaMarriage: false };
}

const INLAW_BY_SPOUSE_BLOOD: Record<string, (b: Member) => string> = {
  father: (b) => (b.gender === "male" ? "father-in-law" : "mother-in-law"),
  mother: (b) => (b.gender === "male" ? "father-in-law" : "mother-in-law"),
};

export function kinship(aId: string, bId: string, membersList: Member[], rels: Relationship[]): KinshipResult | null {
  const members = new Map(membersList.map((m) => [m.id, m]));
  const a = members.get(aId), b = members.get(bId);
  if (!a || !b) return null;

  const blood = bloodKinship(a, b, members, rels);
  if (blood) return blood;

  // partner
  const sA = spouseOf(a.id, rels);
  if (sA === b.id) {
    return {
      term: b.gender === "male" ? "your husband" : "your wife",
      malayalam: b.gender === "male" ? "Bharthavu" : "Bharya",
      path: [a.id, b.id],
      viaMarriage: true,
    };
  }

  // through my partner: B is my partner's <term>
  if (sA && members.has(sA)) {
    const viaSpouse = bloodKinship(members.get(sA)!, b, members, rels);
    if (viaSpouse) {
      const base = viaSpouse.term.replace(/^your /, "");
      const mapped =
        base === "father" || base === "mother"
          ? INLAW_BY_SPOUSE_BLOOD[base](b)
          : /brother/.test(base) ? "brother-in-law"
          : /sister/.test(base) ? "sister-in-law"
          : null;
      return {
        term: mapped ? `your ${mapped}` : `your partner's ${base}`,
        path: [a.id, ...viaSpouse.path],
        viaMarriage: true,
      };
    }
  }

  // B married into the family: B is the partner of my <term>
  const sB = spouseOf(b.id, rels);
  if (sB && members.has(sB)) {
    const toSpouse = bloodKinship(a, members.get(sB)!, members, rels);
    if (toSpouse) {
      const base = toSpouse.term.replace(/^your /, "");
      const mapped =
        base === "son" ? "son-in-law" : base === "daughter" ? "daughter-in-law"
        : /brother|sister/.test(base) ? (b.gender === "male" ? "brother-in-law" : "sister-in-law")
        : null;
      return {
        term: mapped ? `your ${mapped}` : `the partner of your ${base}`,
        path: [...toSpouse.path, b.id],
        viaMarriage: true,
      };
    }
    // both sides married in (e.g. two in-law spouses)
    if (sA && members.has(sA)) {
      const bridge = bloodKinship(members.get(sA)!, members.get(sB)!, members, rels);
      if (bridge) {
        return {
          term: `the partner of your partner's ${bridge.term.replace(/^your /, "")}`,
          path: [a.id, ...bridge.path, b.id],
          viaMarriage: true,
        };
      }
    }
  }

  return null;
}
