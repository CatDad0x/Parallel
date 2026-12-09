"use client";

import { useCallback, useEffect, useState } from "react";
import { useAccount, usePublicClient } from "wagmi";
import { deployment } from "./config";
import { protocolEvents, same } from "./events";

export interface Liquidation {
  block: bigint;
  repaid: number; // loan currency repaid
  marketId: string;
}

const key = (a: string) => `pm-liq-seen-${a.toLowerCase()}`;

/** The user's most recent liquidation (in the history window) that they have not dismissed yet. */
export function useLiquidation() {
  const { address } = useAccount();
  const client = usePublicClient();
  const [last, setLast] = useState<Liquidation>();
  const [seen, setSeen] = useState<bigint>(0n);

  useEffect(() => {
    if (!address) return;
    try {
      setSeen(BigInt(localStorage.getItem(key(address)) ?? "0"));
    } catch {}
  }, [address]);

  useEffect(() => {
    if (!client || !address) return;
    let dead = false;
    (async () => {
      const l = (await protocolEvents(client))
        .filter((e) => e.eventName === "Liquidate" && same(e.address, deployment.morpho) && same(e.args.borrower, address))
        .pop();
      if (!dead) setLast(l ? { block: l.blockNumber, repaid: Number(l.args.repaidAssets) / 1e6, marketId: l.args.id as string } : undefined);
    })().catch(() => {});
    return () => { dead = true; };
  }, [client, address]);

  const dismiss = useCallback(() => {
    if (!address || !last) return;
    setSeen(last.block);
    try { localStorage.setItem(key(address), last.block.toString()); } catch {}
  }, [address, last]);

  return { liquidation: last && last.block > seen ? last : undefined, dismiss };
}
