"use client";

import { useEffect, useState } from "react";
import { usePublicClient } from "wagmi";
import { decodeEventLog, parseAbiItem, type Address, type Hex } from "viem";
import { deployment } from "./config";
import { protocolEvents, same } from "./events";

const navEvent = parseAbiItem(
  "event NavSnapshot(uint256 nav, uint256 navPerShare, uint256 equityValue, int256 hedgeMtm, uint256 cash, uint256 usdPerLocal, uint256 timestamp)",
);

interface Basis {
  net: number; // local currency deposited minus withdrawn
  fx0?: number; // usdPerLocal at first deposit
}

/** Net contributions per vault from onchain events, plus the FX rate at the user's first deposit. */
export function useBasis(user?: Address) {
  const client = usePublicClient();
  const [basis, setBasis] = useState<Record<string, Basis>>({});
  useEffect(() => {
    if (!client || !user) return;
    (async () => {
      const out: Record<string, Basis & { firstTx?: Hex; firstBlock?: bigint }> = {};
      const add = (v: string, amt: number, tx?: Hex, block?: bigint) => {
        const b = (out[v.toLowerCase()] ??= { net: 0 });
        b.net += amt;
        if (amt > 0 && tx && (b.firstBlock === undefined || (block ?? 0n) < b.firstBlock)) {
          b.firstTx = tx;
          b.firstBlock = block;
        }
      };
      const vaults = deployment.vaults.map((v) => v.address.toLowerCase());
      for (const l of await protocolEvents(client)) {
        const a = l.args;
        // Router deposits also emit Deposit; count them once, via DepositedWith.
        if (l.eventName === "DepositedWith") {
          if (same(a.user, user)) add(a.vault, Number(a.amount) / 1e6, l.transactionHash, l.blockNumber);
          continue;
        }
        if (!vaults.includes(l.address.toLowerCase())) continue;
        if (l.eventName === "Deposit" && same(a.owner, user) && !same(a.sender, deployment.router))
          add(l.address, Number(a.assets) / 1e6, l.transactionHash, l.blockNumber);
        else if (l.eventName === "DepositSettled" && same(a.receiver, user))
          add(l.address, Number(a.assets) / 1e6, l.transactionHash, l.blockNumber);
        else if (l.eventName === "Withdraw" && same(a.owner, user)) add(l.address, -Number(a.assets) / 1e6);
        else if (l.eventName === "RedeemSettled" && same(a.receiver, user)) add(l.address, -Number(a.assets) / 1e6);
      }
      // FX at first deposit = the NavSnapshot emitted in that transaction.
      await Promise.all(
        Object.entries(out).map(async ([v, b]) => {
          if (!b.firstTx) return;
          const rc = await client.getTransactionReceipt({ hash: b.firstTx });
          for (const lg of rc.logs) {
            if (lg.address.toLowerCase() !== v) continue;
            try {
              const dec = decodeEventLog({ abi: [navEvent], data: lg.data, topics: lg.topics });
              b.fx0 = Number(dec.args.usdPerLocal) / 1e18;
            } catch {}
          }
        }),
      );
      setBasis(out);
    })().catch(() => {});
  }, [client, user]);
  return basis;
}

