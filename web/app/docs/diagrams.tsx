/** Docs diagrams: boxes with icons, right-angle wires with arrowheads, and plain labels beside each wire. */

type Tone = "money" | "shares" | "fx" | "data" | "proposed" | "link";
type Point = [number, number];
/** Official partner logos in public/logos. Each sits on a small tile so it reads on the white boxes. */
type Logo = "morpho" | "pyth";
const LOGOS: Record<Logo, { src: string; tile: string }> = {
  morpho: { src: "/logos/Morpho-logo-symbol-lightmode.svg", tile: "#ffffff" },
  pyth: { src: "/logos/pyth-logomark.svg", tile: "#5b2fb8" },
};

type Icon = "person" | "chart" | "shield" | "signal" | "globe";

/** `sim` is a dashed outline: simulated in this demo, or not built yet. */
type Node = { x: number; y: number; w: number; h: number; title: string; sub?: string; kind?: "main" | "sim"; icon?: Icon; logo?: Logo };
/** `inside` writes the title within the panel; `dashed` marks a conditional branch. */
type Group = { x: number; y: number; w: number; h: number; title: string; inside?: boolean; dashed?: boolean };
/**
 * A wire runs from the first point to the last. `tag` is a label ("|" starts a new line) placed at `at`:
 * `side` puts it above or below that point (horizontal wires) or centred on it (vertical wires, with `align`).
 * `both` puts an arrowhead at each end. `link` wires have none.
 */
type Wire = { points: Point[]; tone: Tone; tag?: string; at?: Point; side?: "above" | "below" | "mid"; align?: "start" | "middle" | "end"; both?: boolean; still?: boolean };
type Hub = { x: number; y: number; r: number; title: string };
/** Free text: column headings and short explanations. */
type Note = { x: number; y: number; lines: string[]; align?: "start" | "middle" | "end"; head?: boolean };

type Spec = { width: number; height: number; label: string; groups?: Group[]; wires: Wire[]; nodes: Node[]; hub?: Hub; notes?: Note[] };

const LEGEND: Partial<Record<Tone, string>> = {
  money: "Stablecoins",
  shares: "Vault shares and collateral",
  fx: "Currency exposure",
  data: "Prices and valuation",
  proposed: "Proposed, not built",
};

const ICONS: Record<Icon, string> = {
  person: "M11 3a4 4 0 1 1 0 8a4 4 0 0 1 0-8M3 20c0-4.5 3.6-6.5 8-6.5s8 2 8 6.5",
  chart: "M2 20h18M5 17v-5M11 17V5M17 17V9",
  shield: "M11 2l8 3v6c0 5-3.4 8-8 10c-4.6-2-8-5-8-10V5zM7.5 11l2.5 2.5l4.5-4.5",
  signal: "M11 9.500a1.500 1.500 0 1 1 0 3a1.500 1.500 0 0 1 0-3M6.500 6.500a6.400 6.400 0 0 0 0 9M15.500 6.500a6.400 6.400 0 0 1 0 9M3.500 3.500a10.600 10.600 0 0 0 0 15M18.500 3.500a10.600 10.600 0 0 1 0 15",
  globe: "M11 2a9 9 0 1 1 0 18a9 9 0 0 1 0-18M2 11h18M11 2c5 5 5 13 0 18c-5-5-5-13 0-18",
};

const LINE = 14;
const path = (points: Point[]) => points.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ");
/** An arrowhead whose tip is at `to`, pointing away from `from`. */
const head = (from: Point, to: Point) => {
  const deg = (Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI;
  return `translate(${to[0]} ${to[1]}) rotate(${deg})`;
};

function Label({ tag, at, side = "above", align = "middle", tone }: { tag: string; at: Point; side?: "above" | "below" | "mid"; align?: "start" | "middle" | "end"; tone: Tone }) {
  const lines = tag.split("|");
  const first = side === "above" ? at[1] - 7 - (lines.length - 1) * LINE : side === "below" ? at[1] + 17 : at[1] + 4 - ((lines.length - 1) * LINE) / 2;
  return (
    <text className={`map-tag ${tone}`} textAnchor={align}>
      {lines.map((l, i) => (
        <tspan key={i} x={at[0]} y={first + i * LINE}>{l}</tspan>
      ))}
    </text>
  );
}

function Diagram({ width, height, label, groups = [], wires, nodes, hub, notes = [] }: Spec) {
  const tones = (Object.keys(LEGEND) as Tone[]).filter((t) => wires.some((w) => w.tone === t));
  const hasSim = nodes.some((n) => n.kind === "sim");
  return (
    <div className="map">
      <div className="map-scroll">
        <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
          {groups.map((g) => {
            const tab = g.title.length * 8 + 30;
            return (
              <g key={g.title} className={`map-group ${g.dashed ? "dashed" : ""}`}>
                <rect x={g.x} y={g.y} width={g.w} height={g.h} rx={10} />
                {!g.inside && <rect className="map-tab" x={g.x + 14} y={g.y - 14} width={tab} height={28} rx={5} />}
                <text x={g.inside ? g.x + g.w / 2 : g.x + 14 + tab / 2} y={g.y + (g.inside ? 24 : 5)} textAnchor="middle">{g.title}</text>
              </g>
            );
          })}

          {wires.map((w, i) => {
            const n = w.points.length;
            const end = w.points[n - 1];
            const plain = w.tone === "link";
            return (
              <g key={i} className={`map-wire ${w.tone}`}>
                <path d={path(w.points)} />
                {!plain && <circle cx={w.points[0][0]} cy={w.points[0][1]} r={w.both ? 0 : 3} />}
                {!plain && <polygon className="map-head" points="-9,-5.500 0,0 -9,5.500" transform={head(w.points[n - 2], end)} />}
                {w.both && <polygon className="map-head" points="-9,-5.500 0,0 -9,5.500" transform={head(w.points[1], w.points[0])} />}
                {!w.still && !plain && w.tone !== "proposed" && (
                  <polygon className="map-mover" points="-4,-3.500 4,0 -4,3.500">
                    <animateMotion dur="3.6s" begin={`${-(i % 5) * 0.7}s`} repeatCount="indefinite" rotate="auto" path={path(w.points)} />
                  </polygon>
                )}
              </g>
            );
          })}

          {hub && (
            <g className="map-hub">
              <circle cx={hub.x} cy={hub.y} r={hub.r} />
              {/* the two slashes of the Parallel mark */}
              <path d={`M${hub.x - 13} ${hub.y + 4}l11-32M${hub.x + 2} ${hub.y + 4}l11-32`} />
              <text x={hub.x} y={hub.y + 29} textAnchor="middle">{hub.title}</text>
            </g>
          )}

          {nodes.map((n) => {
            const inset = n.icon || n.logo ? 30 : 0;
            const cx = n.x + inset + (n.w - inset) / 2;
            return (
              <g key={`${n.title}-${n.x}-${n.y}`} className={`map-node ${n.kind ?? ""}`}>
                <rect x={n.x} y={n.y} width={n.w} height={n.h} rx={8} />
                {n.icon && <path className="map-icon" d={ICONS[n.icon]} transform={`translate(${n.x + 13} ${n.y + n.h / 2 - 11})`} />}
                {n.logo && (
                  <>
                    <rect className="map-logo-tile" x={n.x + 10} y={n.y + n.h / 2 - 13} width={26} height={26} rx={6} style={{ fill: LOGOS[n.logo].tile }} />
                    <image href={LOGOS[n.logo].src} x={n.x + 14} y={n.y + n.h / 2 - 9} width={18} height={18} preserveAspectRatio="xMidYMid meet" aria-hidden="true" />
                  </>
                )}
                <text className="map-title" x={cx} y={n.y + n.h / 2 + (n.sub ? -3 : 5)} textAnchor="middle">{n.title}</text>
                {n.sub && <text className="map-sub" x={cx} y={n.y + n.h / 2 + 14} textAnchor="middle">{n.sub}</text>}
              </g>
            );
          })}

          {wires.map((w, i) => (w.tag && w.at ? <Label key={i} tag={w.tag} at={w.at} side={w.side} align={w.align} tone={w.tone} /> : null))}

          {notes.map((n, i) => (
            <text key={i} className={n.head ? "map-head-text" : "map-note"} textAnchor={n.align ?? "middle"}>
              {n.lines.map((l, j) => (
                <tspan key={j} x={n.x} y={n.y + j * LINE}>{l}</tspan>
              ))}
            </text>
          ))}
        </svg>
      </div>
      <div className="map-legend">
        {tones.map((t) => (
          <span key={t}><i className={t} />{LEGEND[t]}</span>
        ))}
        {hasSim && <span><b className="sim" />Dashed outline: simulated or not built</span>}
        <span className="map-swipe">Swipe to see it all</span>
      </div>
    </div>
  );
}

/** 01: what Parallel does, with the main parts of each step. */
export function SystemMap() {
  return (
    <Diagram
      width={800}
      height={700}
      label="Invest, borrow and earn. Invest: an investor deposits local-currency stablecoins into the Parallel vault, an S&P 500 or US tech vault, and receives vault shares. Selling reverses this. The vault holds tokenised US equities and a currency hedge. The hedge goes through a hedge pool, and the pool's net exposure is meant to be mirrored with outside trades on gTrade. A price oracle values the vaults and loans. Equities, prices, and the outside hedge are simulated in this demo. Borrow, which is optional: a vault share holder pledges vault shares as collateral in the Morpho lending market, borrows stablecoins and repays with interest. If a loan becomes unsafe, anyone can repay it and take the collateral plus a bonus. Earn: a separate lender supplies stablecoins to the lending market and withdraws them with interest."
      groups={[
        { x: 20, y: 24, w: 760, h: 398, title: "01 Invest" },
        { x: 20, y: 470, w: 180, h: 200, title: "02 Borrow" },
        { x: 300, y: 470, w: 200, h: 200, title: "Separate lending pool", inside: true },
        { x: 600, y: 470, w: 180, h: 200, title: "03 Earn" },
      ]}
      wires={[
        { points: [[355, 106], [355, 170]], tone: "money", tag: "Deposit|stablecoins", at: [345, 138], side: "mid", align: "end" },
        { points: [[445, 170], [445, 106]], tone: "shares", tag: "Receive|vault shares", at: [455, 138], side: "mid", align: "start" },
        { points: [[310, 206], [210, 206]], tone: "money", tag: "Invests in", at: [260, 206] },
        { points: [[490, 206], [580, 206]], tone: "fx", tag: "Hedges with", at: [535, 206] },
        { points: [[670, 234], [670, 262]], tone: "fx", tag: "Net exposure", at: [680, 248], side: "mid", align: "start" },
        { points: [[670, 318], [670, 346]], tone: "fx", tag: "Mirror trades", at: [680, 332], side: "mid", align: "start" },
        { points: [[210, 290], [400, 290], [400, 242]], tone: "data", tag: "Values shares", at: [305, 290] },
        { points: [[300, 78], [10, 78], [10, 560], [30, 560]], tone: "shares", tag: "Optional: a share|holder can borrow", at: [155, 78] },
        { points: [[180, 535], [320, 535]], tone: "shares", tag: "Shares as collateral", at: [250, 535] },
        { points: [[320, 560], [180, 560]], tone: "money", tag: "Borrow stablecoins", at: [250, 560] },
        { points: [[180, 585], [320, 585]], tone: "money", tag: "Repay with interest", at: [250, 585] },
        { points: [[620, 548], [480, 548]], tone: "money", tag: "Supply stablecoins", at: [550, 548] },
        { points: [[480, 572], [620, 572]], tone: "money", tag: "Withdraw + interest", at: [550, 572], side: "below" },
      ]}
      nodes={[
        { x: 300, y: 50, w: 200, h: 56, title: "Investor", sub: "Local-currency stablecoins", icon: "person" },
        { x: 30, y: 178, w: 180, h: 56, title: "US equities", sub: "Tokenised exposure", icon: "chart", kind: "sim" },
        { x: 30, y: 262, w: 180, h: 56, title: "Price oracle", sub: "Prices vaults and loans", icon: "signal", kind: "sim" },
        { x: 310, y: 170, w: 180, h: 72, title: "Parallel vault", sub: "S&P 500 or US tech", kind: "main" },
        { x: 580, y: 178, w: 180, h: 56, title: "Currency hedging", sub: "Reduces currency risk", icon: "shield" },
        { x: 580, y: 262, w: 180, h: 56, title: "Hedge pool", sub: "One per currency", icon: "shield" },
        { x: 580, y: 346, w: 180, h: 56, title: "gTrade", sub: "Simulated stand-in", icon: "globe", kind: "sim" },
        { x: 30, y: 515, w: 150, h: 90, title: "Borrower", sub: "Holds vault shares" },
        { x: 320, y: 515, w: 160, h: 90, title: "Lending market", sub: "Morpho Blue", logo: "morpho", kind: "main" },
        { x: 620, y: 515, w: 150, h: 90, title: "Lender", sub: "Earns variable interest" },
      ]}
      notes={[
        { x: 40, y: 104, lines: ["Selling reverses it: shares", "go back, stablecoins come", "out. Orders wait if US", "markets are closed."], align: "start" },
        { x: 400, y: 634, lines: ["Unsafe loans can be repaid by", "anyone, who takes the collateral", "plus a bonus."], align: "middle" },
      ]}
    />
  );
}

/** Six vaults: two products in three currencies. */
export function VaultMap() {
  const clusters = [
    { code: "AUD", title: "Australian dollar", pay: "A$", x: 290, y: 140, top: true },
    { code: "EUR", title: "Euro", pay: "€", x: 30, y: 414, top: false },
    { code: "INR", title: "Indian rupee", pay: "₹", x: 550, y: 414, top: false },
  ];
  return (
    <Diagram
      width={800}
      height={690}
      label="Parallel in the middle, with three currency groups around it. Australian dollar, euro and rupee investors each deposit into an S&P 500 vault or a US tech vault and get vault shares back."
      hub={{ x: 400, y: 362, r: 62, title: "parallel" }}
      groups={clusters.map((c) => ({ x: c.x, y: c.y, w: 220, h: 142, title: c.title, inside: true }))}
      wires={[
        { points: [[400, 300], [400, 282]], tone: "link", still: true },
        { points: [[338, 362], [140, 362], [140, 414]], tone: "link", still: true },
        { points: [[462, 362], [660, 362], [660, 414]], tone: "link", still: true },
        ...clusters.flatMap((c): Wire[] => {
          const [a, b] = [c.x + 62, c.x + 158];
          const investor = c.top ? 68 : 626;
          const vault = c.top ? c.y : c.y + 142;
          const mid = (investor + vault) / 2;
          return [
            { points: [[a, investor], [a, vault]], tone: "money", tag: "Deposits", at: [a - 9, mid], side: "mid", align: "end" },
            { points: [[b, vault], [b, investor]], tone: "shares", tag: "Gets shares", at: [b + 9, mid], side: "mid", align: "start" },
          ];
        }),
      ]}
      nodes={clusters.flatMap((c): Node[] => [
        { x: c.x + 20, y: c.y + 36, w: 180, h: 42, title: `pSPY-${c.code}` },
        { x: c.x + 20, y: c.y + 86, w: 180, h: 42, title: `pUSTech-${c.code}` },
        { x: c.x + 30, y: c.top ? 20 : 626, w: 160, h: 48, title: `${c.pay} investor`, icon: "person" },
      ])}
    />
  );
}

/** 02: how currency risk is reduced, and where it is not. */
export function HedgeMap() {
  const rows = [
    { c: 110, ccy: "AUD", ext: { title: "gTrade", sub: "Simulated: two trades" } },
    { c: 270, ccy: "EUR", ext: { title: "gTrade", sub: "Simulated: one trade" } },
    { c: 430, ccy: "INR", ext: undefined },
  ];
  return (
    <Diagram
      width={800}
      height={530}
      label="Three currency lanes. In each, the vaults hedge against that currency's hedge pool. Gains and losses settle in cash between the vault and the pool. For Australian dollars and euros, the pool's net currency exposure is meant to be offset with outside trades on gTrade, which is simulated here. Settling outside profit, loss and margin back to the pools is proposed but not built. For rupees there is no outside hedge."
      wires={rows.flatMap((r): Wire[] => [
        { points: [[180, r.c - 14], [320, r.c - 14]], tone: "fx", tag: "Hedge exposure", at: [250, r.c - 14] },
        { points: [[180, r.c + 14], [320, r.c + 14]], tone: "money", tag: "Cash settlement", at: [250, r.c + 14], side: "below", both: true },
        ...(r.ext
          ? ([
              { points: [[480, r.c - 14], [600, r.c - 14]], tone: "fx", tag: "Offsets net|exposure", at: [540, r.c - 14] },
              { points: [[600, r.c + 14], [480, r.c + 14]], tone: "proposed", tag: "Settlement back:|proposed,|not built", at: [540, r.c + 14], side: "below" },
            ] as Wire[])
          : []),
      ])}
      nodes={rows.flatMap((r): Node[] => [
        { x: 20, y: r.c - 38, w: 160, h: 76, title: `${r.ccy} vaults`, sub: "US equity exposure" },
        { x: 320, y: r.c - 38, w: 160, h: 76, title: `${r.ccy} hedge pool`, sub: "Holds the collateral", icon: "shield" },
        r.ext
          ? { x: 600, y: r.c - 38, w: 180, h: 76, title: r.ext.title, sub: r.ext.sub, icon: "globe", kind: "sim" }
          : { x: 600, y: r.c - 38, w: 180, h: 76, title: "No outside hedge", sub: "No market identified", kind: "sim" },
      ])}
      notes={[
        { x: 100, y: 28, lines: ["Vaults"], head: true },
        { x: 400, y: 28, lines: ["Hedge pools"], head: true },
        { x: 690, y: 28, lines: ["Outside venue"], head: true },
        { x: 400, y: 496, lines: ["Cover can be partial: a hedge is capped by what its pool can back."], align: "middle" },
      ]}
    />
  );
}

/** 03: borrowing, lending and what happens when a loan becomes unsafe. */
export function LendMap() {
  return (
    <Diagram
      width={800}
      height={600}
      label="Borrowing and liquidation. A borrower pledges vault shares as collateral to the Morpho lending market and borrows stablecoins, repays debt with interest, and can withdraw collateral while the loan stays safe. A lender supplies stablecoins and withdraws them with accrued interest, subject to available liquidity. A collateral oracle values the vault shares using prices and hedge value. If the loan becomes unsafe, anyone can act as a liquidator: repay some or all of the debt and receive collateral plus an incentive."
      groups={[{ x: 40, y: 398, w: 720, h: 190, title: "If the loan is unsafe", dashed: true }]}
      wires={[
        { points: [[230, 60], [310, 60]], tone: "data", tag: "Inputs", at: [270, 60] },
        { points: [[400, 90], [400, 210]], tone: "data", tag: "Share value", at: [410, 150], side: "mid", align: "start" },
        { points: [[160, 236], [320, 236]], tone: "shares", tag: "Pledge vault shares", at: [240, 236] },
        { points: [[320, 264], [160, 264]], tone: "money", tag: "Borrow stablecoins", at: [240, 264] },
        { points: [[160, 292], [320, 292]], tone: "money", tag: "Repay debt and interest", at: [240, 292] },
        { points: [[320, 320], [160, 320]], tone: "shares", tag: "Withdraw collateral", at: [240, 320] },
        { points: [[640, 262], [480, 262]], tone: "money", tag: "Supply stablecoins", at: [560, 262] },
        { points: [[480, 304], [640, 304]], tone: "money", tag: "Withdraw with interest", at: [560, 304] },
        { points: [[370, 480], [370, 350]], tone: "money", tag: "Repays debt", at: [360, 420], side: "mid", align: "end" },
        { points: [[430, 350], [430, 480]], tone: "shares", tag: "Gets collateral|plus a bonus", at: [440, 420], side: "mid", align: "start" },
      ]}
      nodes={[
        { x: 20, y: 30, w: 210, h: 60, title: "Prices and hedge value", sub: "Simulated today", icon: "chart", kind: "sim" },
        { x: 310, y: 30, w: 180, h: 60, title: "Collateral oracle", sub: "Values vault shares", icon: "signal" },
        { x: 20, y: 210, w: 140, h: 140, title: "Borrower", sub: "Holds vault shares" },
        { x: 320, y: 210, w: 160, h: 140, title: "Lending market", sub: "Morpho Blue", logo: "morpho", kind: "main" },
        { x: 640, y: 210, w: 140, h: 140, title: "Lender", sub: "Interest builds up" },
        { x: 310, y: 478, w: 180, h: 60, title: "Liquidator", sub: "Anyone can do this", icon: "shield" },
      ]}
      notes={[
        { x: 520, y: 44, lines: ["Borrowing, liquidation and", "collateral withdrawal pause if", "the exchange price falls 10%", "below the index. Repaying stays open."], align: "start" },
        { x: 60, y: 450, lines: ["Once a loan passes its limit,", "anyone can repay part or all", "of the debt and take the", "collateral worth that amount."], align: "start" },
        { x: 590, y: 450, lines: ["The demo keeper does this", "too, but it is not the only", "liquidator."], align: "start" },
      ]}
    />
  );
}

export function PriceMap() {
  return (
    <Diagram
      width={800}
      height={270}
      label="Prices are published to the oracle, which checks them and values vaults and loans. The exchange price is compared with the oracle price, and a large gap warns sellers or pauses lending actions."
      wires={[
        { points: [[180, 62], [270, 62]], tone: "data", tag: "Publishes", at: [225, 62] },
        { points: [[450, 52], [520, 52], [520, 38], [590, 38]], tone: "data" },
        { points: [[450, 72], [520, 72], [520, 108], [590, 108]], tone: "data" },
        { points: [[360, 88], [360, 196]], tone: "data", tag: "Reference price", at: [370, 142], side: "mid", align: "start" },
        { points: [[180, 222], [270, 222]], tone: "data", tag: "Price", at: [225, 222] },
        { points: [[450, 222], [590, 222]], tone: "data", tag: "Big gap", at: [520, 222] },
      ]}
      nodes={[
        { x: 20, y: 36, w: 160, h: 52, title: "Price source", sub: "Simulated, Pyth later", logo: "pyth", kind: "sim" },
        { x: 270, y: 36, w: 180, h: 52, title: "Price oracle", sub: "Rejects bad prices", icon: "signal", kind: "main" },
        { x: 590, y: 14, w: 190, h: 48, title: "Vault value" },
        { x: 590, y: 84, w: 190, h: 48, title: "Loan safety" },
        { x: 20, y: 196, w: 160, h: 52, title: "Exchange", sub: "Trading price", icon: "chart" },
        { x: 270, y: 196, w: 180, h: 52, title: "Gap check" },
        { x: 590, y: 196, w: 190, h: 52, title: "Warning or pause" },
      ]}
    />
  );
}
