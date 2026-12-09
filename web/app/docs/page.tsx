import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/Shell";
import { getDeployment } from "@parallel/shared";
import "./docs.css";

export const metadata: Metadata = {
  title: "How Parallel works",
  description: "A plain-English guide to Parallel: what it does, where prices come from, how the vaults, currency protection and loans work, and what is still simulated.",
};

const SECTIONS = [
  ["overview", "What Parallel is"],
  ["currency", "The currency problem"],
  ["invest", "Investing"],
  ["prices", "Prices and oracles"],
  ["vaults", "Vaults and share price"],
  ["protection", "Currency hedging"],
  ["selling", "Selling and pauses"],
  ["borrow", "Borrowing"],
  ["earn", "Lending and earning"],
  ["keeper", "The keeper"],
  ["fees", "Fees and costs"],
  ["risks", "Risks"],
  ["control", "Who controls what"],
  ["issuers", "For stablecoin issuers"],
  ["status", "Real or simulated"],
  ["contracts", "Contract addresses"],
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
            <span>Not hedged</span>
            <div><b style={{ width: width(c.without) }} className="plain" /></div>
            <em>{money(c.without)}</em>
          </div>
          <div className="doc-barrow">
            <span>Perfectly hedged</span>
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

function contractRows(): ReactNode[][] {
  const d = getDeployment(84532);
  const list: [string, string][] = [
    ...d.vaults.map((v): [string, string] => [`${v.symbol} vault`, v.address]),
    ["Oracle", d.oracleHub],
    ["Simulated exchange", d.exchange],
    ["Hedge pools", d.hedgeBook],
    ["Lending (Morpho Blue)", d.morpho],
    ["Interest rate model", d.irm],
    ["Router", d.router],
  ];
  return list.map(([name, address]) => [
    name,
    <a key={address} className="doc-address" href={`https://sepolia.basescan.org/address/${address}`} target="_blank" rel="noreferrer">{address}</a>,
  ]);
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
            Parallel is a decentralised finance (DeFi) project for people who hold Australian dollar, euro or rupee
            stablecoins. They can invest in US shares with most of the exchange rate risk hedged away, borrow against
            what they hold, or lend to others and earn interest, without first swapping into a US dollar coin.
          </p>
          <div className="doc-note">
            <strong>This is a proof of concept on a test network (Base Sepolia).</strong> The contracts are real and
            deployed, but the coins, shares, prices and trading are simulated and no real money is involved. Parallel is
            not affiliated with AUDD or any other stablecoin issuer.
          </div>

          <Section id="overview" title="What Parallel is">
            <p>Three things, all in your own currency:</p>
            <div className="doc-three">
              <Node title="Invest">Get exposure to the S&amp;P 500 or five large US tech companies, with currency hedging built in.</Node>
              <Node title="Borrow">Use your investment as collateral and take out a loan without selling it.</Node>
              <Node title="Earn">Lend your stablecoins to borrowers and collect interest.</Node>
            </div>
            <p>
              A <em>stablecoin</em> is a digital token meant to be worth one unit of a normal currency. AUDD is one for
              Australian dollars. The demo uses mock test coins.
            </p>
            <Figure caption="Investing and lending are separate pots of money. A vault share token is what links them: it can be used as collateral.">
              <div className="doc-flow">
                <Node title="Investor">Pays in A$ stablecoin</Node>
                <Arrow label="deposits" />
                <Node title="Vault" tone="accent">Buys US shares and sets up a currency hedge</Node>
                <Arrow label="issues" />
                <Node title="Vault share token">The investor's slice of the vault, such as pSPY</Node>
              </div>
              <div className="doc-flow">
                <Node title="Lender">Supplies A$ stablecoin</Node>
                <Arrow label="funds" />
                <Node title="Lending market" tone="accent">Holds vault share tokens as collateral</Node>
                <Arrow label="lends A$" />
                <Node title="Borrower">Keeps their investment, receives cash</Node>
              </div>
            </Figure>
          </Section>

          <Section id="currency" title="The currency problem">
            <p>
              US shares are priced in US dollars. If you think in Australian dollars, you are making two bets at once: one
              on the companies and one on the exchange rate. The second bet can cancel out the first.
            </p>
            <Figure caption="A$10,000 in US shares, share prices unchanged, after the Australian dollar moves against the US dollar. Assumes a perfect hedge and no costs.">
              <CurrencyBars />
            </Figure>
            <p>The same thing when the shares themselves rise 10%:</p>
            <Table
              head={["Australian dollar", "Return, not hedged", "Return, perfectly hedged"]}
              rows={[
                ["Rises 10%", "0%", "+10%"],
                ["Unchanged", "+10%", "+10%"],
                ["Falls 10%", "+22.2%", "+10%"],
              ]}
            />
            <p>
              Hedging cuts both ways. You give up the windfall when your currency falls, in return for not losing when it
              rises. No real hedge is perfect or free, and it does nothing to stop the shares themselves falling.
            </p>
          </Section>

          <Section id="invest" title="Investing">
            <p>You pick a product and type an amount. Behind that one button:</p>
            <ol className="doc-steps">
              <li><strong>Your stablecoin goes into a vault.</strong> A vault is a pooled fund whose rules are written into a smart contract. There is one for each product and currency, six in total.</li>
              <li><strong>The vault buys the shares.</strong> It keeps about 3% back in stablecoin.</li>
              <li><strong>It hedges the currency</strong> on the value of the shares it holds.</li>
              <li><strong>You receive vault share tokens.</strong> They are your proportion of the vault. You do not directly own any company's shares.</li>
            </ol>
            <Table
              head={["Product", "What it holds", "Vaults"]}
              rows={[
                ["pSPY", "A test token standing in for SPY, an S&P 500 index fund", "pSPY-AUD, pSPY-EUR, pSPY-INR"],
                ["pUSTech", "Test tokens for Apple, Microsoft, Nvidia, Amazon and Alphabet (class A), 20% each. The list is fixed", "pUSTech-AUD, pUSTech-EUR, pUSTech-INR"],
              ]}
            />
            <p>
              No provider of real tokenised shares has been chosen. Who would hold the underlying shares, what rights a
              holder would have, and how dividends, share splits and mergers would be handled are all still to be designed.
            </p>
            <p>
              US shares only trade part of the week. When the market is shut, a new investment waits in a queue and is
              completed at the next opening price. You can set a minimum and cancel at any time before then. The demo
              keeps the market marked as open so it can be tried at any hour.
            </p>
          </Section>

          <Section id="prices" title="Prices and oracles">
            <p>
              Contracts cannot look anything up on their own. Prices have to be written onto the blockchain by an
              <em> oracle</em>, and everything reads them from one place. There are two prices to keep apart:
            </p>
            <ul className="doc-list">
              <li><strong>The reference price</strong> comes from the oracle. It sets what a vault is worth and whether a loan is safe.</li>
              <li><strong>The trading price</strong> is what the exchange will actually pay when shares are bought or sold. It can differ, especially when the US market is shut.</li>
            </ul>
            <Figure caption="One checked price for valuing things. A separate market price for trading.">
              <div className="doc-flow">
                <Node title="Price source">Share prices and exchange rates</Node>
                <Arrow label="published" />
                <Node title="Oracle checks" tone="accent">Rejects prices that are old, zero or negative, or too uncertain</Node>
                <Arrow label="used for" />
                <Node title="Reference value">What your investment is worth and whether a loan is safe</Node>
              </div>
              <div className="doc-flow">
                <Node title="Exchange" tone="soft">Where shares are actually bought and sold</Node>
                <Arrow label="compared with" />
                <Node title="Price gap check">Warns sellers, or pauses lending actions, if it falls well below the reference</Node>
              </div>
            </Figure>
            <p>
              <strong>In this demo the prices are simulated.</strong> Our own program starts from a fixed level for each
              share and currency and nudges it randomly, currently once every four hours. They are not market prices.
            </p>
            <p>
              A live version would take them from <a href="https://www.pyth.network" target="_blank" rel="noreferrer">Pyth</a>,
              a service that publishes market prices to blockchains. The contracts are written to read it, but that
              connection has not been switched on or tested here. It would also need rules for weekends, holidays and
              outages, because a price that is fine on Tuesday can be badly out of date by Sunday.
            </p>
            <p>
              While the market is open, the demo refuses prices older than nine hours. Investing, selling and new loans
              then stop until a fresh price arrives. Repaying a loan and adding collateral still work. While the market is
              shut, the last published price is used.
            </p>
          </Section>

          <Section id="vaults" title="Vaults and share price">
            <p>The price of one vault share is what the vault owns, divided by the number of shares.</p>
            <Figure caption="What one vault share is worth, in your currency">
              <div className="doc-sum">
                <Node title="US shares" tone="accent">Valued in US$, converted to your currency</Node>
                <b>+</b>
                <Node title="Stablecoin">About 3%</Node>
                <b>+</b>
                <Node title="Hedge result">A gain or a loss, depending on the exchange rate</Node>
                <b>÷</b>
                <Node title="Vault shares">How many exist</Node>
              </div>
            </Figure>
            <p>
              The management fee is not taken out of the vault. It is collected by creating a small number of new shares
              for Parallel, which slightly reduces what each existing share is worth. Money waiting in the queue is not
              counted until it is invested.
            </p>
            <p>
              Someone joining or leaving pays their own trading cost, so that it is not spread across everyone else. The
              vault is also checked every four hours and only trades if something has drifted too far: a tech holding more
              than five percentage points from 20%, the stablecoin reserve well above or below 3%, or the hedge more than
              3% away from the size it should be. The reserve earns nothing, so it holds returns back slightly.
            </p>
          </Section>

          <Section id="protection" title="Currency hedging">
            <p>
              Alongside the shares, the vault holds a position that gains when your currency strengthens against the US
              dollar and loses when it weakens. It is sized to match the value of the shares, so the two largely cancel
              out. The app also calls this currency protection.
            </p>
            <Figure caption="The shares and the hedge pull against each other">
              <div className="doc-seesaw">
                <div />
                <strong>Your shares, in A$</strong>
                <strong>Hedge</strong>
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
              Someone has to pay when the hedge gains. That is a pool of stablecoin for each currency. When the hedge
              loses, the vault pays into the pool, selling a few shares if it needs to. Gains and losses are settled when
              people buy or sell, when the hedge is resized, and on a monthly roll.
            </p>
            <Table
              head={["Pool rule", "In the demo"]}
              rows={[
                ["Who supplies it", "Anyone can. Today it is filled by us with test money"],
                ["What suppliers earn", "The running cost of the hedge, when it is a cost to the vault. They lose when the local currency strengthens"],
                ["How large the hedges can be", "Up to five times the pool. Beyond that, new money is only partly hedged"],
                ["Withdrawals", "Suppliers cannot take the pool below 20% of the hedges outstanding"],
                ["If the pool runs short", "A vault's gain is paid only as far as the pool can cover it"],
              ]}
            />
            <h3>Passing the risk to an outside market</h3>
            <p>
              We have also built a second step that copies the pool's overall exposure to gTrade, an existing on-chain
              trading venue. On the test network this runs against a stand-in. Euros use one trade (EUR/USD) and
              Australian dollars use two (EUR/USD and EUR/AUD). Rupees have no market there. The outside trade is
              backed by US dollar collateral at five times leverage, and moving its gains, losses and top-ups back to the
              pools has not been built.
            </p>
            <p>
              Hedging is not free or perfect. There is a running cost or benefit that depends on interest rates in the two
              countries. The demo uses placeholder figures of 0.5% a year cost for AUD, 1.5% cost for EUR and 2.5%
              benefit for INR, which are not market rates. How much real capital the pools would need, and what would
              persuade people to supply it, are the biggest open questions in the design.
            </p>
          </Section>

          <Section id="selling" title="Selling and pauses">
            <p>
              You can sell at any hour. The vault settles the hedge, sells your proportion of what it holds, and pays you
              in stablecoin. You receive the trading price at that moment, which can be below the reference value. The app
              shows you the gap first, and you can choose to wait for the US market to open instead.
            </p>
            <Table
              head={["Trading price below reference", "What happens"]}
              rows={[
                ["Under 1%", "Normal"],
                ["1% to under 3%", "Warning, with the option to wait"],
                ["3% to under 10%", "Strong warning. You have to confirm"],
                ["10% or more", "New loans, forced sales and taking back collateral from an open loan pause. Selling, repaying and adding collateral still work"],
              ]}
            />
            <p>
              The pause stops borrowers being sold out because of one thin market. The price of that is borne by lenders:
              if the fall turns out to be real, forced sales happen late and a loan may not be fully recovered. It lifts by
              itself once the gap is back under 10%. In the demo the gap is a number we set, to show how it behaves.
            </p>
          </Section>

          <Section id="borrow" title="Borrowing">
            <p>
              You can lock up your vault shares as collateral and borrow stablecoin in the same currency. You still own
              the investment and still gain or lose with it. Lending runs on <a href="https://morpho.org" target="_blank" rel="noreferrer">Morpho Blue</a>,
              an existing lending protocol, using our own deployment on the test network.
            </p>
            <Figure caption="Loan size compared with the value of your collateral (loan-to-value). Assumes the maximum loan and ignores interest, which shrinks the cushion over time.">
              <LoanBar name="pSPY (S&P 500)" open={45} sell={60} fall={25} />
              <LoanBar name="pUSTech (US tech)" open={35} sell={50} fall={30} />
            </Figure>
            <p>
              The 60% and 50% lines are fixed into each lending market. The lower borrowing limits of 45% and 35% are
              applied by Parallel's own app and router contract only. Someone calling Morpho directly could borrow closer
              to the line, putting their own position at more risk and leaving lenders a thinner cushion.
            </p>
            <h3>If your shares fall too far</h3>
            <p>
              Once a loan passes the line, anyone can repay some or all of it and take collateral worth that amount plus a
              reward. This is called liquidation. The demo's keeper repays half at a time, but that is its own choice, not
              a limit: another liquidator could repay the whole loan.
            </p>
            <p>Say you hold A$10,000 of pSPY and borrow A$4,500, and the keeper gets there first.</p>
            <ol className="doc-steps">
              <li>Your shares fall a little more than 25%, to just under A$7,500. The loan is now over 60% of their value.</li>
              <li>Half the loan, A$2,250, is repaid for you.</li>
              <li>About A$2,560 of your shares are taken to cover it. The extra is the liquidator's reward, about 13.6% (15% for pUSTech).</li>
              <li>You keep about A$4,940 of shares and owe A$2,250, which is a safer position.</li>
            </ol>
            <p>You can lower the risk at any time by repaying some of the loan or adding collateral.</p>
            <h3>How the limits were tested</h3>
            <p>
              We ran them against daily closing prices from January 2000 to November 2026, opening a maximum loan on every
              possible day, charging 8% interest and holding for a year.
            </p>
            <ul className="doc-list">
              <li>The worst falls in that period were 55% for the S&amp;P 500 fund and 64% for the tech basket.</li>
              <li>A maximum pSPY loan would have been liquidated for about 16% of start dates.</li>
              <li>No loan was left unpaid when sales happened within three days and no more than 10% below the reference price.</li>
            </ul>
            <p>
              Treat this as a guide only. Closing prices hide overnight and weekend gaps, the tech companies were picked
              knowing they did well (and before 2004 only those then listed are included), and currency moves and hedge
              costs were left out.
            </p>
          </Section>

          <Section id="earn" title="Lending and earning">
            <p>
              Lenders put stablecoin into a pool and earn what borrowers pay. Nothing is earned just by holding the coin.
              You choose which collateral your money is lent against: pSPY (steadier) or pUSTech (more volatile), and each
              is a separate market.
            </p>
            <Figure caption="Annual interest rates, not compounded. The steep rise above 80% lent out is there to encourage repayments and new lenders.">
              <RateChart />
            </Figure>
            <p>
              Lenders receive roughly the borrowing rate, multiplied by the share of the pool lent out, less Parallel's
              10%. With 80% lent out, borrowers pay 8% and lenders earn about 5.8%. This rate curve is our own, not
              Morpho's standard one.
            </p>
            <p>
              You can withdraw any money that is not currently lent out. If nearly all of it is out, you may have to wait
              for borrowers to repay, and a higher rate does not guarantee they will.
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
                ["Check the vaults and rebalance if needed", "Every 4 hours"],
                ["Complete orders that were waiting for the market", "Checked every minute"],
                ["Liquidate loans that have passed the line", "Checked every 20 seconds"],
                ["Keep the outside currency trade in line", "Checked every hour"],
              ]}
            />
            <p>
              It is a single point of failure today. If it stops, prices go stale, most actions pause and queued orders
              wait (they can be cancelled). Anyone else can still liquidate loans. A live version would need backups and
              monitoring.
            </p>
          </Section>

          <Section id="fees" title="Fees and costs">
            <Table
              head={["Fee or cost", "In the demo", "Who pays, and who gets it"]}
              rows={[
                ["Management", "0.50% a year", "Investors pay Parallel"],
                ["Share of loan interest", "10% of interest paid", "Comes out of what lenders would earn, to Parallel"],
                ["Trading spread", "About 0.10% each time shares are traded", "Whoever is trading. It is a cost of the exchange, not Parallel income"],
                ["Hedge running cost", "Varies by currency", "Vault investors and the hedge pool, either way round"],
                ["Liquidation reward", "13.6% to 15% of the amount repaid", "The borrower pays the liquidator"],
                ["Network fees", "Test ETH", "Whoever sends the transaction"],
              ]}
            />
            <p>
              These are starting figures, not a final price list. A live product would also carry the share provider's and
              fund's own fees, the outside hedge venue's charges and price slippage, none of which are modelled. The total
              would need to compare well with ordinary currency-hedged index funds.
            </p>
          </Section>

          <Section id="risks" title="Risks">
            <p>Nothing here is guaranteed. In bad conditions people could lose a lot, wait to get money out, or both.</p>
            <h3>Markets</h3>
            <ul className="doc-list">
              <li><strong>Share prices fall.</strong> Hedging does nothing about this, and five tech companies are a concentrated bet.</li>
              <li><strong>The hedge falls short.</strong> It is approximate and costs money. If the pool ran short, a gain could be paid only in part, even though the share price showed it in full until then.</li>
              <li><strong>Weekend and overnight gaps.</strong> Prices can jump while the market is shut.</li>
              <li><strong>The stablecoin loses its value.</strong> Everything assumes it stays worth one dollar, euro or rupee.</li>
            </ul>
            <h3>Borrowing, lending and getting money out</h3>
            <ul className="doc-list">
              <li><strong>Loans get liquidated.</strong> A sharp fall can cost a borrower some or all of their collateral.</li>
              <li><strong>Lenders lose money.</strong> If collateral cannot be sold for enough to cover a loan, lenders absorb the shortfall.</li>
              <li><strong>Delays.</strong> Lenders may not be able to withdraw while money is lent out.</li>
            </ul>
            <h3>Technology and operations</h3>
            <ul className="doc-list">
              <li><strong>Software goes wrong.</strong> The contracts have tests but no independent audit, and they depend on outside code and services.</li>
              <li><strong>Wrong or stale prices.</strong> A faulty or manipulated price feed would feed straight into valuations and loans.</li>
              <li><strong>Outside parties fail.</strong> A keeper, hedge venue or share provider could stop working.</li>
            </ul>
            <h3>Legal</h3>
            <ul className="doc-list">
              <li><strong>Rules and rights.</strong> No licence or legal structure exists yet, and what a holder of a tokenised share could claim is not settled.</li>
            </ul>
          </Section>

          <Section id="control" title="Who controls what">
            <p>One test wallet currently runs both the system and the keeper.</p>
            <Table
              head={["That wallet can", "It cannot"]}
              rows={[
                ["Publish or override prices (this is how the demo stages a crash)", "Rewrite a vault's code. The vaults are not upgradeable"],
                ["Mark the market open or closed, and set the trading price gap", "Change a lending market's liquidation line or rate curve"],
                ["Change hedge running costs and the app's borrowing limits", "Change which companies a vault holds"],
                ["Create new test coins", ""],
              ]}
            />
            <p>
              Because it controls prices, whoever holds that wallet can affect every valuation and loan. There is no
              separate emergency pause. A live version would need that control split between several people, with limits
              and delays on changes.
            </p>
          </Section>

          <Section id="issuers" title="For stablecoin issuers">
            <p>
              US dollar stablecoins have plenty of places to invest, trade and borrow. Most others can be sent and held,
              with much less to do beyond that. Parallel is a case for what a local-currency coin could be used for:
            </p>
            <div className="doc-three">
              <Node title="Investing">Get US market exposure by paying in, and being paid out in, the local coin.</Node>
              <Node title="Borrowing">Loans against investments are paid out and repaid in the local coin.</Node>
              <Node title="Lending">Holders can supply it and earn the interest borrowers pay.</Node>
            </div>
            <p>
              One point to be clear about: buying real US shares would mean converting the invested money into US dollar
              assets. The local coin is how people get in and out and how they borrow and lend, but not all of it would
              stay sitting in the system.
            </p>
            <p>Taking it beyond a demo would need partners for:</p>
            <ul className="doc-list">
              <li>issuing, redeeming and settling the real stablecoin</li>
              <li>capital to start the lending markets and the hedge pools</li>
              <li>real tokenised shares and somewhere to trade them</li>
              <li>distribution through wallets, exchanges or finance apps</li>
              <li>licensing and compliance</li>
            </ul>
            <p>We would like to talk through any of these.</p>
          </Section>

          <Section id="status" title="Real or simulated">
            <Table
              head={["Part", "In the demo today", "Needed for real money"]}
              rows={[
                ["Contracts", "Live on Base Sepolia, a test network", "Independent audit"],
                ["Stablecoins", "Mock coins", "The issuer's real coin"],
                ["US shares", "Test tokens", "A properly backed tokenised share with enough trading on it"],
                ["Prices", "Randomly generated", "Pyth or another market feed"],
                ["Exchange", "Simulated", "A real market with enough buyers and sellers"],
                ["Currency hedge", "Test-money pool and a stand-in for gTrade", "Real capital and a live outside hedge, with top-ups and settlement built"],
                ["Lending", "Our own deployment of Morpho Blue", "On the main Morpho: our 60% and 50% lines and rate curve approved, or approved ones used instead"],
                ["Legal", "None", "Licensing, customer checks and disclosure documents"],
              ]}
            />
          </Section>

          <Section id="contracts" title="Contract addresses">
            <p>
              All on Base Sepolia. The source code is on <a href="https://github.com/CatDad0x/Parallel" target="_blank" rel="noreferrer">GitHub</a>;
              it has not yet been verified on the block explorer.
            </p>
            <Table head={["Contract", "Address"]} rows={contractRows()} />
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
