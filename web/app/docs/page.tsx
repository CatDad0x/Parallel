import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/Shell";
import "./docs.css";

export const metadata: Metadata = {
  title: "How Parallel works",
  description: "A plain-English guide to Parallel: what it does, where prices come from, how the vaults, currency protection and loans work, and what is still simulated.",
};

const SECTIONS = [
  ["overview", "What Parallel is"],
  ["currency", "The currency problem"],
  ["invest", "Investing"],
  ["prices", "Where prices come from"],
  ["vaults", "Inside a vault"],
  ["protection", "Currency protection"],
  ["selling", "Selling"],
  ["borrow", "Borrowing"],
  ["earn", "Lending and earning"],
  ["keeper", "The keeper"],
  ["fees", "Fees"],
  ["risks", "Risks"],
  ["issuers", "For stablecoin issuers"],
  ["status", "Real or simulated"],
] as const;

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="doc-section">
      <h2>
        <span className="doc-slash" aria-hidden="true">//</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function Figure({ caption, children }: { caption: string; children: ReactNode }) {
  return (
    <figure className="doc-fig">
      {children}
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

function Node({ title, children, tone }: { title: string; children?: ReactNode; tone?: "accent" | "soft" }) {
  return (
    <div className={`doc-node ${tone ?? ""}`}>
      <strong>{title}</strong>
      {children && <span>{children}</span>}
    </div>
  );
}

const Arrow = ({ label }: { label?: string }) => (
  <div className="doc-arrow">
    <i aria-hidden="true" />
    {label && <span>{label}</span>}
  </div>
);

function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="doc-table">
      <table>
        <thead>
          <tr>{head.map((h) => <th key={h}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** A$10,000 in US shares, share prices unchanged, after the Australian dollar moves. */
function CurrencyBars() {
  const cases = [
    { move: "A$ rises 10%", without: 9091 },
    { move: "A$ stays put", without: 10000 },
    { move: "A$ falls 10%", without: 11111 },
  ];
  const width = (v: number) => `${(v / 11111) * 100}%`;
  const money = (v: number) => `A$${v.toLocaleString("en-AU")}`;
  return (
    <div className="doc-bars">
      {cases.map((c) => (
        <div key={c.move} className="doc-bargroup">
          <strong>{c.move}</strong>
          <div className="doc-barrow">
            <span>Without protection</span>
            <div><b style={{ width: width(c.without) }} className="plain" /></div>
            <em>{money(c.without)}</em>
          </div>
          <div className="doc-barrow">
            <span>With protection</span>
            <div><b style={{ width: width(10000) }} /></div>
            <em>about {money(10000)}</em>
          </div>
        </div>
      ))}
    </div>
  );
}

function LoanBar({ name, open, sell, fall }: { name: string; open: number; sell: number; fall: number }) {
  return (
    <div className="doc-loan">
      <strong>{name}</strong>
      <div className="doc-track">
        <b className="safe" style={{ width: `${open}%` }} />
        <b className="buffer" style={{ width: `${sell - open}%` }} />
        <b className="danger" style={{ width: `${100 - sell}%` }} />
      </div>
      <div className="doc-loankey">
        <span><i className="safe" /> Can borrow up to {open}%</span>
        <span><i className="buffer" /> Cushion</span>
        <span><i className="danger" /> Shares sold at {sell}%</span>
      </div>
      <p>Borrow the maximum and your shares would need to fall about {fall}% before any are sold.</p>
    </div>
  );
}

/** Borrow and lend rates against how much of the pool is lent out. */
function RateChart() {
  const x = (u: number) => 52 + u * 3.9;
  const y = (r: number) => 214 - r * 3;
  const borrow = (u: number) => (u <= 80 ? 2 + (6 * u) / 80 : 8 + (52 * (u - 80)) / 20);
  const lend = (u: number) => (borrow(u) * u * 0.9) / 100;
  const line = (f: (u: number) => number) => Array.from({ length: 101 }, (_, u) => `${u ? "L" : "M"}${x(u).toFixed(1)} ${y(f(u)).toFixed(1)}`).join("");
  return (
    <svg viewBox="0 0 460 250" className="doc-chart" role="img" aria-label="Interest rates stay low until about 80 percent of the pool is lent out, then rise steeply.">
      {[0, 20, 40, 60].map((r) => (
        <g key={r}>
          <line x1={x(0)} x2={x(100)} y1={y(r)} y2={y(r)} className="grid" />
          <text x={x(0) - 8} y={y(r) + 4} textAnchor="end">{r}%</text>
        </g>
      ))}
      {[0, 50, 80, 100].map((u) => (
        <text key={u} x={x(u)} y={232} textAnchor="middle">{u}%</text>
      ))}
      <line x1={x(80)} x2={x(80)} y1={y(0)} y2={y(60)} className="kink" />
      <path d={line(borrow)} className="borrow" />
      <path d={line(lend)} className="lend" />
      <text x={x(50)} y={y(borrow(50)) - 10} textAnchor="middle" className="lbl borrow-t">Borrowers pay</text>
      <text x={x(60)} y={y(lend(60)) + 16} textAnchor="middle" className="lbl lend-t">Lenders earn</text>
      <text x={x(50)} y={248} textAnchor="middle">Share of the pool lent out</text>
    </svg>
  );
}

export default function Docs() {
  return (
    <div className="doc">
      <header className="doc-top">
        <Link href="/" className="doc-brand">
          <Logo />
          <span>parallel</span>
          <span className="doc-tag">Docs</span>
        </Link>
        <Link href="/home" className="doc-btn">Try the demo</Link>
      </header>

      <div className="doc-body">
        <nav className="doc-nav" aria-label="Contents">
          <span>Contents</span>
          <ol>
            {SECTIONS.map(([id, label]) => (
              <li key={id}><a href={`#${id}`}>{label}</a></li>
            ))}
          </ol>
        </nav>

        <main className="doc-main">
          <h1>How Parallel works</h1>
          <p className="doc-lede">
            Parallel lets someone holding Australian dollars, euros or rupees on a blockchain invest in US shares, without
            their return being pushed around by the exchange rate. They can also borrow against what they hold, or lend
            to others and earn interest.
          </p>
          <div className="doc-note">
            <strong>This is a demo on a test network.</strong> The money, the shares and the prices are all made up, and
            nothing here can be bought with real funds. Parallel is not affiliated with AUDD or any other stablecoin issuer.
          </div>

          <Section id="overview" title="What Parallel is">
            <p>Three things, all in your own currency:</p>
            <div className="doc-three">
              <Node title="Invest">Buy the S&amp;P 500 or a basket of five large US tech companies, with currency protection built in.</Node>
              <Node title="Borrow">Use your investment as security and take out a loan without selling it.</Node>
              <Node title="Earn">Lend your stablecoins to borrowers and collect interest.</Node>
            </div>
            <p>
              A <em>stablecoin</em> is a digital token meant to be worth one unit of a normal currency. AUDD is one for
              Australian dollars. The demo uses stand-in test coins.
            </p>
            <Figure caption="How money moves through Parallel">
              <div className="doc-flow">
                <Node title="Investor">Pays in A$ stablecoin</Node>
                <Arrow label="deposits" />
                <Node title="Vault" tone="accent">Buys US shares and sets up currency protection</Node>
                <Arrow label="issues" />
                <Node title="Share token">The investor's receipt, such as pSPY</Node>
              </div>
              <div className="doc-flow">
                <Node title="Lender">Supplies A$ stablecoin</Node>
                <Arrow label="funds" />
                <Node title="Lending market" tone="accent">Holds share tokens as security</Node>
                <Arrow label="lends A$" />
                <Node title="Borrower">Keeps their investment, receives cash</Node>
              </div>
            </Figure>
          </Section>

          <Section id="currency" title="The currency problem">
            <p>
              US shares are priced in US dollars. If you think in Australian dollars, you are making two bets at once: one
              on the companies and one on the exchange rate. The second bet can wipe out the first.
            </p>
            <Figure caption="A$10,000 in US shares, share prices unchanged, one exchange rate move later. Costs not shown.">
              <CurrencyBars />
            </Figure>
            <p>
              Protection cuts both ways. You give up the windfall when your currency falls, in return for not losing when
              it rises. What is left is mostly the performance of the shares themselves.
            </p>
          </Section>

          <Section id="invest" title="Investing">
            <p>You pick a product and type an amount. Behind that one button:</p>
            <ol className="doc-steps">
              <li><strong>Your stablecoin goes into a vault.</strong> A vault is a pot with fixed rules written into code. There is one for each product and currency, six in total.</li>
              <li><strong>The vault buys the shares.</strong> It keeps about 3% aside as cash.</li>
              <li><strong>It sets up currency protection</strong> for the value of the shares it holds.</li>
              <li><strong>You receive share tokens.</strong> They record how much of the pot is yours.</li>
            </ol>
            <Table
              head={["Product", "What it holds", "Currencies"]}
              rows={[
                ["pSPY", "An S&P 500 index fund", "A$, €, ₹"],
                ["pUSTech", "Apple, Microsoft, Nvidia, Amazon and Alphabet, 20% each", "A$, €, ₹"],
              ]}
            />
          </Section>

          <Section id="prices" title="Where prices come from">
            <p>
              The contracts cannot look anything up on their own. Prices have to be written onto the blockchain, and
              everything reads them from one place.
            </p>
            <Figure caption="One checked price for valuing things. A separate market price for selling.">
              <div className="doc-flow">
                <Node title="Price source">Share prices and exchange rates</Node>
                <Arrow label="published" />
                <Node title="Price checker" tone="accent">Rejects prices that are old, negative or too uncertain</Node>
                <Arrow label="used for" />
                <Node title="Value">What your investment is worth and whether a loan is safe</Node>
              </div>
              <div className="doc-flow">
                <Node title="Exchange" tone="soft">Where shares are actually bought and sold</Node>
                <Arrow label="compared with" />
                <Node title="Gap warning">Warns sellers, or pauses risky actions, if it strays from the checked price</Node>
              </div>
            </Figure>
            <p>
              <strong>In this demo the prices are simulated.</strong> Our own program starts from a fixed level for each
              share and currency and nudges it randomly, currently once every four hours. They are not market prices.
            </p>
            <p>
              A live version would take them from <a href="https://www.pyth.network" target="_blank" rel="noreferrer">Pyth</a>,
              a service that publishes market prices to blockchains. The contracts are written to read it, but that
              connection has not been switched on or tested here.
            </p>
            <p>
              If prices stop arriving, the system stops rather than guessing: investing and anything else that needs a
              value waits until a fresh price is in.
            </p>
          </Section>

          <Section id="vaults" title="Inside a vault">
            <p>The price of one share token is what the vault owns, divided by the number of tokens that exist.</p>
            <Figure caption="What a vault is worth, in your currency">
              <div className="doc-sum">
                <Node title="US shares" tone="accent">Valued in US$, converted to your currency</Node>
                <b>+</b>
                <Node title="Cash">About 3%</Node>
                <b>+</b>
                <Node title="Protection result">A gain or a loss, depending on the exchange rate</Node>
                <b>÷</b>
                <Node title="Share tokens">How many are in circulation</Node>
              </div>
            </Figure>
            <p>
              Someone joining or leaving pays their own trading cost, so they do not water down the people already in. The
              vault also checks itself regularly: it brings the five tech companies back to equal weight if they drift,
              tops up its cash, and resizes the protection.
            </p>
          </Section>

          <Section id="protection" title="Currency protection">
            <p>
              Alongside the shares, the vault holds a position that gains when your currency strengthens against the US
              dollar and loses when it weakens. The two move in opposite directions and largely cancel out.
            </p>
            <Figure caption="The shares and the protection pull against each other">
              <div className="doc-seesaw">
                <div />
                <strong>Your shares, in A$</strong>
                <strong>Protection</strong>
                <span>A$ rises</span>
                <Node title="Worth less" />
                <Node title="Gains" tone="accent" />
                <span>A$ falls</span>
                <Node title="Worth more" />
                <Node title="Loses" tone="soft" />
              </div>
            </Figure>
            <h3>Who is on the other side</h3>
            <p>
              Someone has to pay when the protection gains. In the demo that is a pool of stablecoins for each currency,
              filled by us with test money. When protection loses, the vault pays into the pool, selling a few shares if
              it needs to.
            </p>
            <p>
              We have also built a second step that copies the pool's overall exposure to gTrade, an existing on-chain
              trading venue, so that an outside market carries the currency risk. On the test network this runs against a
              stand-in. It covers euros directly and Australian dollars through two trades. Rupees have no market there,
              so they are simulated only.
            </p>
            <p>
              Protection is not free and not perfect. There is a running cost or benefit that depends on interest rates in
              the two countries, and the position is only resized when it drifts by more than 3%. The demo's running costs
              are placeholder figures, not market rates.
            </p>
          </Section>

          <Section id="selling" title="Selling">
            <p>
              You can sell at any hour. You are paid what the shares fetch on the exchange at that moment, which can be
              below their official value, especially when the US market is shut. The app shows you the gap first.
            </p>
            <Table
              head={["Gap below official value", "What happens"]}
              rows={[
                ["Under 1%", "Normal"],
                ["1% to 3%", "Warning, with the option to wait for the US market to open"],
                ["3% to 10%", "Strong warning. You have to confirm"],
                ["10% or more", "New loans and forced sales pause. Repaying still works"],
              ]}
            />
          </Section>

          <Section id="borrow" title="Borrowing">
            <p>
              You can lock up your share tokens and borrow stablecoin in the same currency. You still own the investment
              and still gain or lose with it. Lending runs on <a href="https://morpho.org" target="_blank" rel="noreferrer">Morpho Blue</a>,
              an existing lending protocol, using our own copy on the test network.
            </p>
            <Figure caption="Loan size compared with the value of your shares">
              <LoanBar name="pSPY (S&P 500)" open={45} sell={60} fall={25} />
              <LoanBar name="pUSTech (US tech)" open={35} sell={50} fall={30} />
            </Figure>
            <p>
              We chose these limits after testing them against daily prices since 2000, including 2008. The test used
              closing prices, so sudden overnight or weekend drops could be worse than it suggests.
            </p>
            <h3>If your shares fall too far</h3>
            <p>Say you hold A$10,000 of pSPY and borrow A$4,500.</p>
            <ol className="doc-steps">
              <li>Your shares fall 25% to A$7,500. The loan is now 60% of their value.</li>
              <li>Half the loan, A$2,250, is repaid for you.</li>
              <li>About A$2,560 of your shares are taken to cover it. The extra is a penalty of roughly 14% (15% for pUSTech).</li>
              <li>You keep about A$4,940 of shares and owe A$2,250, which is a safer position.</li>
            </ol>
          </Section>

          <Section id="earn" title="Lending and earning">
            <p>
              Lenders put stablecoin into a pool and earn what borrowers pay. You choose which collateral your money is
              lent against: pSPY (steadier) or pUSTech (more volatile). The rate moves with demand.
            </p>
            <Figure caption="Yearly interest. The steep rise above 80% is there to attract repayments, so lenders can get out.">
              <RateChart />
            </Figure>
            <p>
              You can withdraw any money that is not currently lent out. If nearly all of it is out, you may have to wait
              for borrowers to repay.
            </p>
          </Section>

          <Section id="keeper" title="The keeper">
            <p>
              Contracts only act when somebody tells them to. The keeper is a small program, running on a server, that
              does the housekeeping.
            </p>
            <Table
              head={["Job", "How often in the demo"]}
              rows={[
                ["Publish new simulated prices", "Every 4 hours"],
                ["Rebalance the vaults", "Every 4 hours"],
                ["Complete orders that were waiting for the market", "Checked every minute"],
                ["Sell shares on loans that have gone too far", "Checked every 20 seconds"],
                ["Keep the outside currency trade in line", "Checked every hour"],
              ]}
            />
            <p>
              It is a single point of failure today. If it stops, prices go stale and most actions pause until it is back.
            </p>
          </Section>

          <Section id="fees" title="Fees">
            <Table
              head={["Fee", "Amount in the demo", "Who pays"]}
              rows={[
                ["Management", "0.50% a year", "Investors"],
                ["Trading", "About 0.10% each time you buy or sell", "Whoever is trading"],
                ["Share of loan interest", "10% of the interest paid", "Taken before lenders are paid"],
                ["Forced sale penalty", "About 14% to 15% of the amount repaid", "Borrowers whose loans go too far"],
              ]}
            />
            <p>These are starting figures for the demo, not a final price list.</p>
          </Section>

          <Section id="risks" title="Risks">
            <ul className="doc-list">
              <li><strong>Share prices fall.</strong> Currency protection does nothing about this.</li>
              <li><strong>Protection falls short.</strong> It is approximate, it costs money, and if the pool behind it ran out, gains could be paid only in part.</li>
              <li><strong>Loans get closed out.</strong> A sharp fall can cost a borrower part of their investment plus the penalty.</li>
              <li><strong>Lenders lose money.</strong> If shares drop so fast that selling them does not cover a loan, lenders absorb the shortfall.</li>
              <li><strong>Software goes wrong.</strong> The contracts are tested but have not been audited.</li>
              <li><strong>Control is concentrated.</strong> One test wallet currently runs the system and can change prices, which is how the demo stages a crash.</li>
              <li><strong>Stablecoin risk.</strong> Everything assumes the stablecoin stays worth one dollar, euro or rupee.</li>
            </ul>
          </Section>

          <Section id="issuers" title="For stablecoin issuers">
            <p>
              Most stablecoins outside the US dollar can be sent and held, but there is not much to do with them. This
              demo is a case for what a local-currency coin could be used for:
            </p>
            <div className="doc-three">
              <Node title="A reason to hold it">Get US market exposure without first swapping into a US dollar coin.</Node>
              <Node title="A reason to borrow it">Loans against investments are paid out in the local coin.</Node>
              <Node title="A reason to supply it">Holders can lend it and earn the interest borrowers pay.</Node>
            </div>
            <p>Taking it beyond a demo would need partners for:</p>
            <ul className="doc-list">
              <li>issuing and redeeming the real stablecoin</li>
              <li>money to start the lending pools and the currency protection</li>
              <li>a licence to offer investment and credit products</li>
            </ul>
            <p>We would like to talk through any of these.</p>
          </Section>

          <Section id="status" title="Real or simulated">
            <Table
              head={["Part", "In the demo today", "Needed for real money"]}
              rows={[
                ["Contracts", "Live on Base Sepolia, a test network", "Independent audit"],
                ["Stablecoins", "Test stand-ins", "The issuer's real coin"],
                ["US shares", "Test tokens", "A properly backed tokenised share with enough trading on it"],
                ["Prices", "Randomly generated", "Pyth or another market feed"],
                ["Exchange", "Simulated", "A real market with depth"],
                ["Currency protection", "Test-money pool and a stand-in for gTrade", "A real hedge, with margin top-ups and settlement built"],
                ["Lending", "Our own copy of Morpho Blue", "Approval of our loan limits on the main Morpho, or different limits"],
                ["Legal", "None", "Licensing, customer checks and disclosure documents"],
              ]}
            />
          </Section>

          <footer className="doc-footer">
            <p>Test network demo. Not an offer of any financial product, and not advice. Not affiliated with any stablecoin issuer.</p>
            <Link href="/home" className="doc-btn">Try the demo</Link>
          </footer>
        </main>
      </div>
    </div>
  );
}
