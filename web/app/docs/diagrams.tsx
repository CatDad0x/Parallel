/** System-map diagrams for the docs: boxes with icons, right-angle wires and small arrows that travel along them. */

type Tone = "money" | "shares" | "data" | "link";
type Point = [number, number];
/** Official partner logos in public/logos. Each sits on a small tile so it reads on the white boxes. */
type Logo = "morpho" | "pyth";
const LOGOS: Record<Logo, { src: string; tile: string }> = {
  morpho: { src: "/logos/Morpho-logo-symbol-lightmode.svg", tile: "#ffffff" },
  pyth: { src: "/logos/pyth-logomark.svg", tile: "#5b2fb8" },
};

type Icon = "person" | "chart" | "shield" | "signal" | "globe";

type Node = { x: number; y: number; w: number; h: number; title: string; sub?: string; kind?: "main" | "muted"; icon?: Icon; logo?: Logo };
/** `inside` writes the title within the panel, for panels that have wires entering from the top. */
type Group = { x: number; y: number; w: number; h: number; title: string; inside?: boolean };
type Wire = { points: Point[]; tone: Tone; tag?: string; at?: Point; step?: number; still?: boolean };
type Hub = { x: number; y: number; r: number; title: string };

type Spec = { width: number; height: number; label: string; groups?: Group[]; wires: Wire[]; nodes: Node[]; hub?: Hub };

const LEGEND: Partial<Record<Tone, string>> = {
  money: "Stablecoin",
  shares: "Vault Shares And Hedges",
  data: "Prices",
};

const ICONS: Record<Icon, string> = {
  person: "M11 3a4 4 0 1 1 0 8a4 4 0 0 1 0-8M3 20c0-4.5 3.6-6.5 8-6.5s8 2 8 6.5",
  chart: "M2 20h18M5 17v-5M11 17V5M17 17V9",
  shield: "M11 2l8 3v6c0 5-3.4 8-8 10c-4.6-2-8-5-8-10V5zM7.5 11l2.5 2.5l4.5-4.5",
  signal: "M11 9.500a1.500 1.500 0 1 1 0 3a1.500 1.500 0 0 1 0-3M6.500 6.500a6.400 6.400 0 0 0 0 9M15.500 6.500a6.400 6.400 0 0 1 0 9M3.500 3.500a10.600 10.600 0 0 0 0 15M18.500 3.500a10.600 10.600 0 0 1 0 15",
  globe: "M11 2a9 9 0 1 1 0 18a9 9 0 0 1 0-18M2 11h18M11 2c5 5 5 13 0 18c-5-5-5-13 0-18",
};

const path = (points: Point[]) => points.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ");
const tagWidth = (w: Wire) => w.tag!.length * 6.3 + 18 + (w.step ? 18 : 0);

function Diagram({ width, height, label, groups = [], wires, nodes, hub }: Spec) {
  const tones = [...new Set(wires.map((w) => w.tone))].filter((t) => LEGEND[t]);
  return (
    <div className="map">
      <div className="map-scroll">
        <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
          {groups.map((g) => {
            const tab = g.title.length * 8 + 30;
            return (
              <g key={g.title} className="map-group">
                <rect x={g.x} y={g.y} width={g.w} height={g.h} rx={10} />
                {!g.inside && <rect className="map-tab" x={g.x + 14} y={g.y - 14} width={tab} height={28} rx={5} />}
                <text x={g.inside ? g.x + g.w / 2 : g.x + 14 + tab / 2} y={g.y + (g.inside ? 22 : 5)} textAnchor="middle">{g.title}</text>
              </g>
            );
          })}

          {wires.map((w, i) => {
            const end = w.points[w.points.length - 1];
            return (
              <g key={i} className={`map-wire ${w.tone}`}>
                <path d={path(w.points)} />
                <circle cx={w.points[0][0]} cy={w.points[0][1]} r={3.5} />
                <circle cx={end[0]} cy={end[1]} r={3.5} />
                {!w.still && (
                  <polygon className="map-mover" points="-5,-4.5 5,0 -5,4.5">
                    <animateMotion dur="3.6s" begin={`${-(i % 5) * 0.7}s`} repeatCount="indefinite" rotate="auto" path={path(w.points)} />
                  </polygon>
                )}
              </g>
            );
          })}

          {wires.map((w, i) => {
            if (!w.tag || !w.at) return null;
            const wide = tagWidth(w);
            const left = w.at[0] - wide / 2;
            return (
              <g key={i} className={`map-tag ${w.tone}`}>
                <rect x={left} y={w.at[1] - 11} width={wide} height={22} rx={5} />
                {w.step && (
                  <>
                    <circle cx={left + 13} cy={w.at[1]} r={7.5} />
                    <text className="map-step" x={left + 13} y={w.at[1] + 3.5} textAnchor="middle">{w.step}</text>
                  </>
                )}
                <text x={w.at[0] + (w.step ? 9 : 0)} y={w.at[1] + 4} textAnchor="middle">{w.tag}</text>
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
                <rect x={n.x} y={n.y} width={n.w} height={n.h} rx={7} />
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
        </svg>
      </div>
      <div className="map-legend">
        {tones.map((t) => (
          <span key={t}><i className={t} />{LEGEND[t]}</span>
        ))}
        <span className="map-swipe">Swipe To See It All</span>
      </div>
    </div>
  );
}

export function SystemMap() {
  return (
    <Diagram
      width={800}
      height={610}
      label="Step 1, an investor deposits stablecoin into a Parallel vault. Step 2, the vault buys shares. Step 3, it hedges the currency. Step 4, the investor gets vault shares. Step 5, those shares can be used as collateral in a lending market. Step 6, the borrower gets a loan. Lenders supply the money and earn interest. A price oracle gives prices to the vault and the lending market."
      groups={[{ x: 20, y: 440, w: 760, h: 150, title: "Lending And Borrowing" }]}
      hub={{ x: 400, y: 252, r: 68, title: "Vault" }}
      wires={[
        { points: [[362, 76], [362, 196]], tone: "money", tag: "Deposits", at: [362, 110], step: 1 },
        { points: [[438, 196], [438, 76]], tone: "shares", tag: "Gets Vault Shares", at: [450, 150], step: 4 },
        { points: [[462, 222], [540, 222], [540, 180], [600, 180]], tone: "money", tag: "Buys Shares", at: [540, 201], step: 2 },
        { points: [[338, 222], [260, 222], [260, 180], [200, 180]], tone: "shares", tag: "Hedges Currency", at: [260, 201], step: 3 },
        { points: [[110, 210], [110, 292]], tone: "shares", tag: "Mirrors Risk", at: [110, 251] },
        { points: [[600, 296], [540, 296], [540, 280], [463, 280]], tone: "data", tag: "Prices", at: [540, 296] },
        { points: [[690, 324], [690, 392], [455, 392], [455, 488]], tone: "data", tag: "Prices", at: [600, 392] },
        { points: [[380, 318], [380, 488]], tone: "shares", tag: "Shares As Collateral", at: [330, 362], step: 5 },
        { points: [[320, 502], [176, 502]], tone: "money", tag: "Gets Loan", at: [248, 502], step: 6 },
        { points: [[176, 538], [320, 538]], tone: "money", tag: "Repays", at: [248, 538] },
        { points: [[624, 502], [480, 502]], tone: "money", tag: "Supplies", at: [552, 502] },
        { points: [[480, 538], [624, 538]], tone: "money", tag: "Earns Interest", at: [552, 538] },
      ]}
      nodes={[
        { x: 320, y: 20, w: 160, h: 56, title: "Investor", sub: "A$, € Or ₹", icon: "person" },
        { x: 600, y: 152, w: 180, h: 56, title: "Stock Exchange", sub: "Simulated", icon: "chart" },
        { x: 20, y: 152, w: 180, h: 56, title: "Hedge Pool", sub: "One Per Currency", icon: "shield" },
        { x: 35, y: 292, w: 150, h: 46, title: "gTrade", sub: "Stand-In", icon: "globe", kind: "muted" },
        { x: 600, y: 272, w: 180, h: 52, title: "Price Oracle", sub: "Fed By The Keeper", icon: "signal" },
        { x: 36, y: 492, w: 140, h: 56, title: "Borrower", icon: "person" },
        { x: 320, y: 488, w: 160, h: 64, title: "Lending Market", sub: "Morpho Blue", logo: "morpho", kind: "main" },
        { x: 624, y: 492, w: 140, h: 56, title: "Lender", icon: "person" },
      ]}
    />
  );
}

export function VaultMap() {
  const clusters = [
    { code: "AUD", title: "Australian Dollar", pay: "A$", x: 290, y: 140, top: true },
    { code: "EUR", title: "Euro", pay: "€", x: 30, y: 414, top: false },
    { code: "INR", title: "Indian Rupee", pay: "₹", x: 550, y: 414, top: false },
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
            { points: [[a, investor], [a, vault]], tone: "money", tag: "Deposits", at: [a, mid - 12] },
            { points: [[b, vault], [b, investor]], tone: "shares", tag: "Gets Shares", at: [b, mid + 12] },
          ];
        }),
      ]}
      nodes={clusters.flatMap((c): Node[] => [
        { x: c.x + 20, y: c.y + 36, w: 180, h: 42, title: `pSPY-${c.code}` },
        { x: c.x + 20, y: c.y + 86, w: 180, h: 42, title: `pUSTech-${c.code}` },
        { x: c.x + 30, y: c.top ? 20 : 626, w: 160, h: 48, title: `${c.pay} Investor`, icon: "person" },
      ])}
    />
  );
}

export function HedgeMap() {
  const rows = [
    { y: 70, vault: "A$ Vaults", pool: "A$ Pool", venue: "EUR/USD + EUR/AUD", note: "2 Trades" },
    { y: 160, vault: "€ Vaults", pool: "€ Pool", venue: "EUR/USD", note: "1 Trade" },
    { y: 250, vault: "₹ Vaults", pool: "₹ Pool", venue: "No Market", note: "None" },
  ];
  return (
    <Diagram
      width={800}
      height={300}
      label="Each currency's vaults hedge against that currency's pool. The Australian dollar exposure is mirrored outside with two trades, the euro with one, and the rupee has no outside market."
      groups={[{ x: 560, y: 24, w: 220, h: 262, title: "Outside Market" }]}
      wires={rows.flatMap((r): Wire[] => [
        { points: [[180, r.y - 10], [290, r.y - 10]], tone: "money" },
        { points: [[290, r.y + 10], [180, r.y + 10]], tone: "money" },
        { points: [[450, r.y], [580, r.y]], tone: "shares", tag: r.note, at: [510, r.y], still: r.note === "None" },
      ])}
      nodes={rows.flatMap((r): Node[] => [
        { x: 20, y: r.y - 26, w: 160, h: 52, title: r.vault, sub: "Gain Or Loss", kind: "main" },
        { x: 290, y: r.y - 26, w: 160, h: 52, title: r.pool, icon: "shield" },
        { x: 580, y: r.y - 26, w: 180, h: 52, title: r.venue, sub: r.note === "None" ? "Pool Only" : "gTrade Stand-In", kind: r.note === "None" ? "muted" : undefined },
      ])}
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
        { points: [[180, 62], [270, 62]], tone: "data", tag: "Publishes", at: [225, 40] },
        { points: [[450, 52], [520, 52], [520, 38], [590, 38]], tone: "data" },
        { points: [[450, 72], [520, 72], [520, 108], [590, 108]], tone: "data" },
        { points: [[360, 88], [360, 196]], tone: "data", tag: "Reference Price", at: [360, 142] },
        { points: [[180, 222], [270, 222]], tone: "data", tag: "Price", at: [225, 222] },
        { points: [[450, 222], [590, 222]], tone: "data", tag: "Big Gap", at: [520, 222] },
      ]}
      nodes={[
        { x: 20, y: 36, w: 160, h: 52, title: "Price Source", sub: "Simulated, Pyth Later", logo: "pyth" },
        { x: 270, y: 36, w: 180, h: 52, title: "Price Oracle", sub: "Rejects Bad Prices", icon: "signal", kind: "main" },
        { x: 590, y: 14, w: 190, h: 48, title: "Vault Value" },
        { x: 590, y: 84, w: 190, h: 48, title: "Loan Safety" },
        { x: 20, y: 196, w: 160, h: 52, title: "Exchange", sub: "Trading Price", icon: "chart" },
        { x: 270, y: 196, w: 180, h: 52, title: "Gap Check" },
        { x: 590, y: 196, w: 190, h: 52, title: "Warning Or Pause" },
      ]}
    />
  );
}
