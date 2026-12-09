"use client";

import { useEffect, useState } from "react";
import { usePublicClient } from "wagmi";
import type { Address } from "viem";
import { deployment } from "./config";
import { protocolEvents, same } from "./events";
import type { Pt } from "@/components/Charts";

export interface NavPoint {
  t: number;
  navPerShare: number;
}

/** Share-price history per vault (lower-case address) from NavSnapshot events. */
export function useNavHistories(vaults: Address[]) {
  const client = usePublicClient();
  const key = vaults.map((v) => v.toLowerCase()).sort().join(",");
  const [out, setOut] = useState<Record<string, NavPoint[]>>({});
  useEffect(() => {
    if (!client || !key) return;
    const list = key.split(",") as Address[];
    let dead = false;
    (async () => {
      const acc: Record<string, NavPoint[]> = {};
      for (const l of await protocolEvents(client)) {
        const vault = l.address.toLowerCase();
        if (l.eventName !== "NavSnapshot" || !list.includes(vault as Address)) continue;
        (acc[vault] ??= []).push({ t: Number(l.args.timestamp) * 1000, navPerShare: Number(l.args.navPerShare) / 1e6 });
      }
      for (const k of Object.keys(acc)) acc[k].sort((a, b) => a.t - b.t);
      if (!dead) setOut(acc);
    })().catch(() => {});
    return () => { dead = true; };
  }, [client, key]);
  return out;
}

/**
 * What today's holdings would have been worth over time: today's shares at each past share price.
 * An approximation, labelled as such in the UI. Products are in the user's own currency, so no FX step.
 */
export function holdingsSeries(rows: { address: string; shares: number }[], hist: Record<string, NavPoint[]>): Pt[] {
  const per = rows.map((r) => ({ r, pts: hist[r.address.toLowerCase()] ?? [] })).filter((x) => x.r.shares > 0 && x.pts.length > 0);
  if (!per.length) return [];
  const times = Array.from(new Set(per.flatMap((x) => x.pts.map((p) => p.t)))).sort((a, b) => a - b);
  const idx = per.map(() => 0);
  const out: Pt[] = [];
  for (const t of times) {
    let v = 0;
    let ok = true;
    per.forEach((x, i) => {
      while (idx[i] + 1 < x.pts.length && x.pts[idx[i] + 1].t <= t) idx[i]++;
      const p = x.pts[idx[i]];
      if (p.t > t) { ok = false; return; }
      v += x.r.shares * p.navPerShare;
    });
    if (ok && Number.isFinite(v)) out.push({ t, v });
  }
  return out;
}

export const pctSeries = (pts: NavPoint[]): Pt[] => (pts.length < 2 ? [] : pts.map((p) => ({ t: p.t, v: (p.navPerShare / pts[0].navPerShare - 1) * 100 })));

// ------------------------------------------------------------------ activity log

export type ActivityKind = "Invest" | "Sell" | "Borrow" | "Repay" | "Lend" | "Withdraw";
export interface Activity {
  kind: ActivityKind;
  amount: number; // 6-dp stablecoin units
  block: bigint;
  t?: number;
}

/** The user's latest investing, selling, borrowing and lending actions, read from onchain events. */
export function useActivity(user?: Address, limit = 6) {
  const client = usePublicClient();
  const [items, setItems] = useState<Activity[]>();
  useEffect(() => {
    if (!client || !user) return;
    let dead = false;
    (async () => {
      const out: Activity[] = [];
      for (const l of await protocolEvents(client)) {
        const a = l.args;
        const morpho = same(l.address, deployment.morpho);
        const add = (kind: ActivityKind, amount: bigint) => out.push({ kind, amount: Number(amount) / 1e6, block: l.blockNumber });
        if (l.eventName === "DepositedWith" && same(a.user, user)) add("Invest", a.amount);
        else if (l.eventName === "Withdraw" && !morpho && same(a.owner, user)) add("Sell", a.assets);
        else if (!morpho || !same(a.onBehalf, user)) continue;
        else if (l.eventName === "Borrow") add("Borrow", a.assets);
        else if (l.eventName === "Repay") add("Repay", a.assets);
        else if (l.eventName === "Supply") add("Lend", a.assets);
        else if (l.eventName === "Withdraw") add("Withdraw", a.assets);
      }
      out.sort((a, b) => (a.block === b.block ? 0 : a.block > b.block ? -1 : 1));
      const top = out.slice(0, limit);
      await Promise.all(top.map(async (a) => { a.t = Number((await client.getBlock({ blockNumber: a.block })).timestamp) * 1000; }));
      if (!dead) setItems(top);
    })().catch(() => { if (!dead) setItems([]); });
    return () => { dead = true; };
  }, [client, user, limit]);
  return items;
}
