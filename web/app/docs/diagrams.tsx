/** System-map diagrams for the docs: boxes, right-angle wires and small arrows that travel along them. */

type Tone = "money" | "shares" | "data";
type Point = [number, number];

type Node = { x: number; y: number; w: number; h: number; title: string; sub?: string; kind?: "hub" | "muted" };
type Group = { x: number; y: number; w: number; h: number; title: string };
type Wire = { points: Point[]; tone: Tone; tag?: string; at?: Point; still?: boolean };

type Spec = { width: number; height: number; label: string; groups?: Group[]; wires: Wire[]; nodes: Node[] };

const LEGEND: Record<Tone, string> = {
  money: "Stablecoin",
  shares: "Vault shares and hedges",
  data: "Prices and instructions",
};

const path = (points: Point[]) => points.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ");

function Diagram({ width, height, label, groups = [], wires, nodes }: Spec) {
  const tones = [...new Set(wires.map((w) => w.tone))];
  return (
    <div className="map">
      <div className="map-scroll">
        <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
          {groups.map((g) => {
            const tab = g.title.length * 8 + 28;
            return (
              <g key={g.title} className="map-group">
                <rect x={g.x} y={g.y} width={g.w} height={g.h} rx={10} />
                <rect className="map-tab" x={g.x} y={g.y - 15} width={tab} height={30} rx={5} />
                <text x={g.x + tab / 2} y={g.y + 5} textAnchor="middle">{g.title}</text>
              </g>
            );
          })}

          {wires.map((w, i) => (
            <g key={i} className={`map-wire ${w.tone}`}>
              <path d={path(w.points)} />
              <circle cx={w.points[0][0]} cy={w.points[0][1]} r={3.5} />
              {!w.still && (
                <polygon className="map-mover" points="-5,-4.5 5,0 -5,4.5">
                  <animateMotion dur="3.6s" begin={`${-(i % 5) * 0.7}s`} repeatCount="indefinite" rotate="auto" path={path(w.points)} />
                </polygon>
              )}
            </g>
          ))}

          {wires.map(
            (w, i) =>
              w.tag &&
              w.at && (
                <g key={i} className={`map-tag ${w.tone}`}>
                  <rect x={w.at[0] - (w.tag.length * 6.4 + 16) / 2} y={w.at[1] - 10} width={w.tag.length * 6.4 + 16} height={20} rx={4} />
                  <text x={w.at[0]} y={w.at[1] + 4} textAnchor="middle">{w.tag}</text>
                </g>
              ),
          )}

          {nodes.map((n) => (
            <g key={`${n.title}-${n.x}-${n.y}`} className={`map-node ${n.kind ?? ""}`}>
              <rect x={n.x} y={n.y} width={n.w} height={n.h} rx={6} />
              <text className="map-title" x={n.x + n.w / 2} y={n.y + n.h / 2 + (n.sub ? -4 : 5)} textAnchor="middle">{n.title}</text>
              {n.sub && <text className="map-sub" x={n.x + n.w / 2} y={n.y + n.h / 2 + 14} textAnchor="middle">{n.sub}</text>}
            </g>
          ))}
        </svg>
      </div>
      <div className="map-legend">
        {tones.map((t) => (
          <span key={t}><i className={t} />{LEGEND[t]}</span>
        ))}
        <span className="map-swipe">Swipe to see it all</span>
      </div>
    </div>
  );
}

export function SystemMap() {
  return (
    <Diagram
      width={800}
      height={580}
      label="Investors pay stablecoin into a vault and receive vault shares. The vault buys shares on an exchange and hedges through a currency pool. Vault shares can be used as collateral in a lending market, where lenders supply stablecoin and borrowers take loans. A keeper updates the price oracle that the vault and lending market read."
      groups={[
        { x: 24, y: 125, w: 436, h: 175, title: "Investing" },
        { x: 510, y: 125, w: 270, h: 175, title: "Markets" },
        { x: 24, y: 405, w: 756, h: 155, title: "Lending and borrowing" },
      ]}
      wires={[
        { points: [[620, 43], [480, 43]], tone: "data", tag: "updates", at: [550, 43] },
        { points: [[365, 66], [365, 174]], tone: "data", tag: "prices", at: [365, 100] },
        { points: [[320, 43], [10, 43], [10, 375], [345, 375], [345, 459]], tone: "data", tag: "prices", at: [178, 375] },
        { points: [[160, 194], [290, 194]], tone: "money", tag: "deposits", at: [225, 194] },
        { points: [[290, 224], [160, 224]], tone: "shares", tag: "vault shares", at: [225, 224] },
        { points: [[440, 190], [485, 190], [485, 164], [590, 164]], tone: "money", tag: "buys shares", at: [540, 164] },
        { points: [[440, 228], [485, 228], [485, 256], [590, 256]], tone: "shares", tag: "hedge", at: [540, 256] },
        { points: [[675, 280], [675, 340]], tone: "shares", tag: "mirrored", at: [675, 314] },
        { points: [[405, 242], [405, 459]], tone: "shares", tag: "shares as collateral", at: [405, 340] },
        { points: [[170, 478], [300, 478]], tone: "money", tag: "supplies", at: [235, 478] },
        { points: [[300, 510], [170, 510]], tone: "money", tag: "interest", at: [235, 510] },
        { points: [[480, 478], [620, 478]], tone: "money", tag: "loan", at: [550, 478] },
        { points: [[620, 510], [480, 510]], tone: "money", tag: "repays", at: [550, 510] },
      ]}
      nodes={[
        { x: 320, y: 20, w: 160, h: 46, title: "Price oracle" },
        { x: 620, y: 20, w: 140, h: 46, title: "Keeper" },
        { x: 40, y: 181, w: 120, h: 56, title: "Investor", sub: "A$, € or ₹" },
        { x: 290, y: 174, w: 150, h: 68, title: "Vault", sub: "shares + 3% cash", kind: "hub" },
        { x: 590, y: 140, w: 170, h: 48, title: "Exchange", sub: "simulated" },
        { x: 590, y: 232, w: 170, h: 48, title: "Hedge pool", sub: "one per currency" },
        { x: 600, y: 340, w: 150, h: 46, title: "gTrade", sub: "stand-in", kind: "muted" },
        { x: 40, y: 466, w: 130, h: 56, title: "Lender" },
        { x: 300, y: 459, w: 180, h: 68, title: "Lending market", sub: "Morpho Blue", kind: "hub" },
        { x: 620, y: 466, w: 140, h: 56, title: "Borrower" },
      ]}
    />
  );
}

export function VaultMap() {
  const currencies = [
    { x: 20, code: "AUD", title: "Australian dollar", pay: "Deposit A$" },
    { x: 285, code: "EUR", title: "Euro", pay: "Deposit €" },
    { x: 550, code: "INR", title: "Rupee", pay: "Deposit ₹" },
  ];
  return (
    <Diagram
      width={800}
      height={400}
      label="Six vaults: an S&P 500 vault and a US tech vault for each of Australian dollars, euros and rupees. Each vault has its own lending market."
      groups={currencies.map((c) => ({ x: c.x, y: 140, w: 230, h: 160, title: c.title }))}
      wires={[
        { points: [[400, 74], [400, 100], [135, 100], [135, 140]], tone: "data" },
        { points: [[400, 74], [400, 140]], tone: "data" },
        { points: [[400, 74], [400, 100], [665, 100], [665, 140]], tone: "data" },
        ...currencies.map((c): Wire => ({ points: [[c.x + 115, 350], [c.x + 115, 300]], tone: "money" })),
      ]}
      nodes={[
        { x: 320, y: 20, w: 160, h: 54, title: "// parallel", sub: "same rules for all six", kind: "hub" },
        ...currencies.flatMap((c): Node[] => [
          { x: c.x + 30, y: 170, w: 170, h: 48, title: `pSPY-${c.code}`, sub: "S&P 500" },
          { x: c.x + 30, y: 232, w: 170, h: 48, title: `pUSTech-${c.code}`, sub: "five tech companies" },
        ]),
        ...currencies.map((c): Node => ({ x: c.x + 45, y: 350, w: 140, h: 40, title: c.pay, kind: "muted" })),
      ]}
    />
  );
}

export function HedgeMap() {
  return (
    <Diagram
      width={800}
      height={300}
      label="Each currency's vaults hedge against that currency's pool. The Australian dollar exposure is mirrored outside with two trades, the euro with one, and the rupee has no outside market."
      groups={[{ x: 560, y: 30, w: 220, h: 250, title: "Outside market" }]}
      wires={[
        ...[70, 160, 250].flatMap((y): Wire[] => [
          { points: [[180, y - 9], [290, y - 9]], tone: "money" },
          { points: [[290, y + 9], [180, y + 9]], tone: "money" },
        ]),
        { points: [[450, 70], [580, 70]], tone: "shares", tag: "2 trades", at: [505, 70] },
        { points: [[450, 160], [580, 160]], tone: "shares", tag: "1 trade", at: [505, 160] },
        { points: [[450, 250], [580, 250]], tone: "shares", tag: "none", at: [505, 250], still: true },
      ]}
      nodes={[
        { x: 20, y: 44, w: 160, h: 52, title: "A$ vaults", sub: "gain or loss", kind: "hub" },
        { x: 20, y: 134, w: 160, h: 52, title: "€ vaults", sub: "gain or loss", kind: "hub" },
        { x: 20, y: 224, w: 160, h: 52, title: "₹ vaults", sub: "gain or loss", kind: "hub" },
        { x: 290, y: 44, w: 160, h: 52, title: "A$ pool" },
        { x: 290, y: 134, w: 160, h: 52, title: "€ pool" },
        { x: 290, y: 224, w: 160, h: 52, title: "₹ pool" },
        { x: 580, y: 44, w: 180, h: 52, title: "EUR/USD + EUR/AUD", sub: "gTrade stand-in" },
        { x: 580, y: 134, w: 180, h: 52, title: "EUR/USD", sub: "gTrade stand-in" },
        { x: 580, y: 224, w: 180, h: 52, title: "No market", sub: "pool only", kind: "muted" },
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
        { points: [[180, 62], [270, 62]], tone: "data", tag: "publishes", at: [225, 40] },
        { points: [[450, 52], [520, 52], [520, 38], [590, 38]], tone: "data" },
        { points: [[450, 72], [520, 72], [520, 108], [590, 108]], tone: "data" },
        { points: [[360, 88], [360, 196]], tone: "data", tag: "reference price", at: [360, 142] },
        { points: [[180, 222], [270, 222]], tone: "data", tag: "price", at: [225, 222] },
        { points: [[450, 222], [590, 222]], tone: "data", tag: "big gap", at: [520, 222] },
      ]}
      nodes={[
        { x: 20, y: 36, w: 160, h: 52, title: "Price source", sub: "simulated today" },
        { x: 270, y: 36, w: 180, h: 52, title: "Oracle", sub: "rejects bad prices", kind: "hub" },
        { x: 590, y: 14, w: 190, h: 48, title: "Vault value" },
        { x: 590, y: 84, w: 190, h: 48, title: "Loan safety" },
        { x: 20, y: 196, w: 160, h: 52, title: "Exchange", sub: "trading price" },
        { x: 270, y: 196, w: 180, h: 52, title: "Gap check" },
        { x: 590, y: 196, w: 190, h: 52, title: "Warning or pause" },
      ]}
    />
  );
}
