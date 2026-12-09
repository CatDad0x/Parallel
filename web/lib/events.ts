import { parseAbi, type PublicClient, type Address, type Hex } from "viem";
import { CHAIN_ID, deployment, DEPLOY_BLOCK } from "./config";

/**
 * One shared read of the protocol's onchain events, used by the charts, activity log,
 * cost basis and liquidation notice. Fetched once per page load, then only new blocks.
 */

const HISTORY_DAYS = 14n;
const BLOCKS_PER_DAY = CHAIN_ID === 84532 ? 432_000n : 43_200n; // Base Sepolia makes a block every 0.2s
const CHUNK = 45_000n; // publicnode accepts up to 50,000 blocks per request
const PARALLEL = 12;

// Two different "Withdraw" events exist (vault and Morpho); tell them apart by `address`.
const events = parseAbi([
  "event NavSnapshot(uint256 nav, uint256 navPerShare, uint256 equityValue, int256 hedgeMtm, uint256 cash, uint256 usdPerLocal, uint256 timestamp)",
  "event Deposit(address indexed sender, address indexed owner, uint256 assets, uint256 shares)",
  "event Withdraw(address indexed sender, address indexed receiver, address indexed owner, uint256 assets, uint256 shares)",
  "event DepositSettled(uint256 indexed id, address indexed receiver, uint256 assets, uint256 shares)",
  "event RedeemSettled(uint256 indexed id, address indexed receiver, uint256 shares, uint256 assets)",
  "event DepositedWith(address indexed user, address indexed vault, address token, uint256 amount, uint256 shares)",
  "event Borrow(bytes32 indexed id, address caller, address indexed onBehalf, address indexed receiver, uint256 assets, uint256 shares)",
  "event Repay(bytes32 indexed id, address indexed caller, address indexed onBehalf, uint256 assets, uint256 shares)",
  "event Supply(bytes32 indexed id, address indexed caller, address indexed onBehalf, uint256 assets, uint256 shares)",
  "event Withdraw(bytes32 indexed id, address caller, address indexed onBehalf, address indexed receiver, uint256 assets, uint256 shares)",
  "event Liquidate(bytes32 indexed id, address indexed caller, address indexed borrower, uint256 repaidAssets, uint256 repaidShares, uint256 seizedAssets, uint256 badDebtAssets, uint256 badDebtShares)",
]);

export interface ProtocolEvent {
  address: Address;
  eventName: string;
  args: Record<string, any>;
  blockNumber: bigint;
  logIndex: number;
  transactionHash: Hex;
}

export const same = (a?: string, b?: string) => !!a && !!b && a.toLowerCase() === b.toLowerCase();

let cache: ProtocolEvent[] = [];
let scannedTo: bigint | undefined;
let inFlight: Promise<ProtocolEvent[]> | undefined;

/** Reads one range; if refused, splits it. `gaps` records pieces that could not be read. */
async function read(client: PublicClient, from: bigint, to: bigint, gaps: bigint[]): Promise<ProtocolEvent[]> {
  const address = [deployment.router, deployment.morpho, ...deployment.vaults.map((v) => v.address)];
  const get = async () => (await client.getLogs({ address, events, fromBlock: from, toBlock: to })) as unknown as ProtocolEvent[];
  try {
    return await get().catch(get);
  } catch {
    // A local fork refuses ranges that cross its fork point, so small pieces are skipped.
    if (to - from < 1_000n) {
      gaps.push(from);
      return [];
    }
    const mid = (from + to) / 2n;
    return [...(await read(client, from, mid, gaps)), ...(await read(client, mid + 1n, to, gaps))];
  }
}

async function scan(client: PublicClient) {
  const latest = await client.getBlockNumber();
  const window = HISTORY_DAYS * BLOCKS_PER_DAY;
  const oldest = latest > window ? latest - window : 0n;
  const start = scannedTo !== undefined ? scannedTo + 1n : oldest > DEPLOY_BLOCK ? oldest : DEPLOY_BLOCK;

  const ranges: [bigint, bigint][] = [];
  for (let f = start; f <= latest; f += CHUNK) ranges.push([f, f + CHUNK - 1n > latest ? latest : f + CHUNK - 1n]);

  const gaps: bigint[] = [];
  const found: ProtocolEvent[] = [];
  for (let i = 0; i < ranges.length; i += PARALLEL) {
    const batch = await Promise.all(ranges.slice(i, i + PARALLEL).map(([f, t]) => read(client, f, t, gaps)));
    found.push(...batch.flat());
  }

  const all = [...cache, ...found].sort((a, b) =>
    a.blockNumber === b.blockNumber ? a.logIndex - b.logIndex : a.blockNumber < b.blockNumber ? -1 : 1,
  );
  // Only remember the result if it is complete, so missing pieces are retried next time.
  if (!gaps.length) {
    cache = all;
    scannedTo = latest;
  }
  return all;
}

/** All protocol events in the history window, oldest first. */
export function protocolEvents(client: PublicClient) {
  inFlight ??= scan(client).finally(() => {
    inFlight = undefined;
  });
  return inFlight;
}
