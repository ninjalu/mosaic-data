// Questions a standard financial due diligence (FDD / quality of earnings) scope usually leaves
// out, and why. These are where Brightmere's operator diligence earns its fee (Lu, 17 Nov 2026),
// so the page badges them and the results and email list the gaps. One line each: what FDD
// usually does, and what that leaves open.

export const BEYOND_FDD: Record<string, string> = {
  // core
  R4: "FDD bridges revenue by account or product line. Splitting growth into price, volume, new and lost customers needs every invoice line.",
  C1: "FDD lists the top customers by year. It rarely builds retention cohorts for every customer from the invoices.",
  C4: "FDD reports the gross margin. It rarely separates price rises from volume and cost inflation, product by product.",
  M1: "FDD tests gross margin for the business or division. It rarely rebuilds margin order by order.",
  M2: "FDD doesn't allocate delivery, handling and service costs to customers, so loss-making accounts stay hidden in the average.",
  M4: "FDD works with averages. The spread between the best and worst orders only shows at transaction level.",
  O1: "FDD reviews capex and headcount, not how full the machines, vehicles or people actually are.",
  O2: "Headroom before the next big cost is an operating question. It sits outside a financial scope.",
  O3: "Delivery performance lives in the operating systems, not the ledger, so FDD rarely measures it.",
  D3: "FDD works from the trial balance and management accounts. It doesn't test whether the transaction data exists to run the business after you buy it.",
  D4: "On smaller deals there is usually no IT diligence, so nobody checks whether the systems will hold up.",
  G2: "Win rates sit in quotes and CRM data. Commercial diligence would look, but smaller deals often skip it.",
  G3: "Sizing growth inside existing customers needs customer and product data that FDD doesn't analyse.",
  // manufacturing
  MF1: "Quoted against actual hours sits in the job cards and shop-floor data, not the ledger.",
  MF2: "Machine effectiveness is operational data that FDD doesn't touch.",
  MF3: "Scrap and rework are often buried in cost of sales. FDD rarely pulls them out by job or customer.",
  MF5: "Which contracts pass on material costs means reading clauses against invoices, outside a financial scope.",
  // distribution
  DS1: "Retrospective rebates and discounts sit off the invoice. FDD checks the accrual in total, not the net price per account.",
  DS2: "Drop size and delivery cost per order come from the delivery data, not the accounts.",
  DS5: "Complete shipment rates live in the warehouse system, outside FDD.",
  // logistics
  LG1: "FDD reports margin by depot or service line, not load by load.",
  LG2: "Network fill and empty running come from telematics and route plans, not the ledger.",
  LG3: "Whether fuel costs are passed on means matching surcharge terms to invoices, account by account.",
  // business services
  BS1: "Utilisation comes from the timesheets. FDD rarely rebuilds it person by person.",
  BS2: "Overruns on fixed-fee work show at project level, below where FDD looks.",
  BS3: "The gap between rate card and billed rate needs timesheets joined to invoices.",
  // field services and trades
  FS2: "First-time fix rates come from the job management system, outside FDD.",
  FS3: "Chargeable hours need timesheets joined to job records, below where FDD looks.",
  FS5: "Whether every job is costed and every variation billed is a job-level test. FDD works at account level.",
  // healthcare
  HC4: "Occupancy is operating data. FDD sees the revenue it produces, not the capacity left.",
  // software
  SW1: "Gross retention needs subscription data customer by customer, which FDD often samples rather than rebuilds.",
  SW2: "Payback on the cost of winning customers needs sales spend matched to cohorts, outside a standard QoE.",
};
