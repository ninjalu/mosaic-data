// The Brightmere acquisition scorecard (Lu, 16 Nov 2026): a free, open framework for
// people buying a business (ETA / search, independent sponsors, holdcos). Every question
// shows its metric, how to calculate it and where the data lives - nothing is gated.
// Each answer scores 0, 1 or 2; "Don't know yet" scores 0 and goes on the data request list.

export type AngleId = "revenue" | "customers" | "margin" | "cash" | "capacity" | "people" | "records" | "market";

export type Option = { label: string; score: 0 | 1 | 2; flag?: string };

export type Question = {
  id: string;
  angle: AngleId;
  q: string;
  metric: string;
  calc: string;
  source: string;
  why: string;
  options: [Option, Option, Option];
  skip?: IndustryId[]; // industries where the question does not apply
};

export type IndustryId =
  | "general"
  | "manufacturing"
  | "distribution"
  | "logistics"
  | "services"
  | "trades"
  | "healthcare"
  | "software";

export const ANGLES: { id: AngleId; name: string; ask: string }[] = [
  { id: "revenue", name: "Revenue quality", ask: "Is the revenue real, and will it repeat?" },
  { id: "customers", name: "Customers", ask: "Do customers stay, and spend more each year?" },
  { id: "margin", name: "Margin truth", ask: "Does each sale make money once every cost is counted?" },
  { id: "cash", name: "Cash and working capital", ask: "Does the profit turn into cash?" },
  { id: "capacity", name: "Capacity and operations", ask: "Can it deliver more without breaking?" },
  { id: "people", name: "People and owner dependency", ask: "Does it run without the seller?" },
  { id: "records", name: "Records and data trust", ask: "Can you rebuild the numbers from the source?" },
  { id: "market", name: "Market and growth", ask: "Is there room to grow, and is it defensible?" },
];

export const INDUSTRIES: { id: IndustryId; name: string; examples: string; weights: Partial<Record<AngleId, number>>; note: string }[] = [
  { id: "general", name: "Any industry", examples: "Core questions only", weights: {}, note: "Every angle weighted equally." },
  { id: "manufacturing", name: "Manufacturing", examples: "Job shops, contract manufacturers, product makers",
    weights: { margin: 1.3, capacity: 1.3, cash: 1.1 },
    note: "Margin and capacity weigh more: quotes drift from real cost, and the bottleneck caps growth." },
  { id: "distribution", name: "Distribution and wholesale", examples: "Food, industrial, building or consumer goods distributors",
    weights: { margin: 1.3, cash: 1.3, customers: 1.1 },
    note: "Margin and cash weigh more: rebates, delivery cost and stock decide what an account is worth." },
  { id: "logistics", name: "Logistics and freight", examples: "Hauliers, freight brokers, couriers, warehousing",
    weights: { margin: 1.2, people: 1.3, cash: 1.1 },
    note: "People weigh more: agents and key salespeople often own the customer relationship and can leave with it." },
  { id: "services", name: "Business services", examples: "Agencies, IT services, consultancies, outsourcing",
    weights: { people: 1.4, capacity: 1.2, cash: 0.8 },
    note: "People and utilisation weigh more: the product is people's time." },
  { id: "trades", name: "Field services and trades", examples: "HVAC, fire and security, electrical, facilities maintenance",
    weights: { revenue: 1.2, people: 1.3, capacity: 1.1 },
    note: "Recurring contracts and accredited engineers weigh more: they are what you are really buying." },
  { id: "healthcare", name: "Healthcare services", examples: "Clinics, dental, care homes, home care, veterinary",
    weights: { people: 1.3, market: 1.2, revenue: 1.1 },
    note: "People and regulation weigh more: clinicians and the regulator's rating carry the value." },
  { id: "software", name: "Software and SaaS", examples: "Vertical SaaS, B2B software, data products",
    weights: { customers: 1.4, revenue: 1.3, capacity: 0.7, cash: 0.9 },
    note: "Retention and revenue quality weigh more: recurring revenue is the asset." },
];

const NO_STOCK: IndustryId[] = ["services", "software"];

// ------------------------------------------------------------------ core questions
export const CORE: Question[] = [
  // Revenue quality
  {
    id: "R1", angle: "revenue", q: "How much revenue comes from the largest customer?",
    metric: "Largest customer share of revenue, last 12 months (also note the top 5 and top 10 shares).",
    calc: "Revenue invoiced to the largest customer ÷ total revenue, trailing 12 months. Group related entities first: subsidiaries of one parent, or sites of one buyer, count as one customer.",
    source: "Sales ledger 'sales by customer' report (Xero, Sage, QuickBooks), or an invoice-level export summed by customer. Check the group structures on Companies House.",
    why: "A large customer can reprice or leave after the owner does. Lenders often cap or discount revenue above 20% from one customer.",
    options: [
      { label: "Over 25%", score: 0, flag: "One customer is over a quarter of revenue." },
      { label: "10% to 25%", score: 1 },
      { label: "Under 10%", score: 2 },
    ],
  },
  {
    id: "R2", angle: "revenue", q: "How much revenue repeats year after year?",
    metric: "Recurring revenue share.",
    calc: "Revenue from customers who bought in each of the last three years, plus revenue under contract or subscription, ÷ total revenue this year. Count each pound once.",
    source: "Invoice export by customer by month for 36 months; contract register; subscription or billing system.",
    why: "Repeat revenue is what you are paying a multiple for. One-off project revenue has to be won again every year.",
    options: [
      { label: "Under 40%", score: 0 },
      { label: "40% to 70%", score: 1 },
      { label: "Over 70%", score: 2 },
    ],
  },
  {
    id: "R3", angle: "revenue", q: "How much of the top 10 customers' revenue sits under a written contract that survives a change of owner?",
    metric: "Contracted share of top-10 revenue.",
    calc: "Sum the revenue of top-10 customers that have a signed contract with more than 12 months to run and no change-of-control termination right ÷ total top-10 revenue.",
    source: "Customer contracts and framework agreements in the data room; legal due diligence report; purchase orders where no contract exists.",
    why: "Without contracts, revenue rests on relationships, and relationships often leave with the seller.",
    options: [
      { label: "Under 30%, or the largest customer can walk on a change of control", score: 0, flag: "The largest customer can terminate on a change of owner." },
      { label: "30% to 70%", score: 1 },
      { label: "Over 70%", score: 2 },
    ],
  },
  {
    id: "R4", angle: "revenue", q: "Where has the revenue growth come from?",
    metric: "Revenue bridge: price, volume from existing customers, new customers, lost customers.",
    calc: "Three-year growth = (revenue year 3 ÷ revenue year 1)^(1/2) − 1. Then split the change: price effect = Σ(this year's quantity × (this year's price − last year's price)) on like-for-like items; new = revenue from customers with no sales last year; lost = last year's revenue from customers with none this year; the rest is volume.",
    source: "Invoice lines with quantity and unit price for 36 months; filed accounts on Companies House to confirm the annual totals.",
    why: "Growth from one customer, one contract or one price rise is fragile. Growth from many customers is not.",
    options: [
      { label: "Revenue is falling, or growth comes from one-offs", score: 0 },
      { label: "Flat, or most growth comes from one customer", score: 1 },
      { label: "Steady growth spread across many customers", score: 2 },
    ],
  },
  {
    id: "R5", angle: "revenue", q: "How many months of revenue does the order book already cover?",
    metric: "Order book cover in months.",
    calc: "Value of confirmed orders, contracts and scheduled work not yet invoiced ÷ average monthly revenue over the last 12 months.",
    source: "ERP open orders report, CRM closed-won not yet billed, contract schedules, maintenance visit calendar.",
    why: "Forward cover tells you how much of next year is already won, and lets you test the seller's forecast.",
    options: [
      { label: "Under 1 month", score: 0 },
      { label: "1 to 3 months", score: 1 },
      { label: "Over 3 months", score: 2 },
    ],
  },
  // Customers
  {
    id: "C1", angle: "customers", q: "What is net revenue retention?",
    metric: "Net revenue retention (NRR).",
    calc: "Revenue this year from customers who bought last year ÷ last year's revenue from those same customers. Over 100% means existing customers grew.",
    source: "Invoice export by customer for at least 24 months, ideally 36.",
    why: "It shows whether the customer base grows by itself, before any new sales effort.",
    options: [
      { label: "Under 85%", score: 0 },
      { label: "85% to 100%", score: 1 },
      { label: "Over 100%", score: 2 },
    ],
  },
  {
    id: "C2", angle: "customers", q: "How much revenue was lost from customers who stopped buying?",
    metric: "Revenue churn.",
    calc: "Last year's revenue from customers with no revenue this year ÷ last year's total revenue. Repeat for each of the last three years and look at the trend.",
    source: "Invoice export by customer; ask for the reason behind each of the five largest losses.",
    why: "Churn hidden by new wins becomes visible the moment new wins slow down, often just after the sale.",
    options: [
      { label: "Over 10%", score: 0 },
      { label: "5% to 10%", score: 1 },
      { label: "Under 5%", score: 2 },
    ],
  },
  {
    id: "C3", angle: "customers", q: "Who wins new customers?",
    metric: "New customer revenue by source.",
    calc: "Customers whose first invoice falls in each year; their revenue ÷ total revenue; split by who or what won them (owner, named salesperson or agent, marketing, tender, referral).",
    source: "Invoice export (first invoice date per customer); CRM opportunity source or lead source fields; interviews with the sales team.",
    why: "If the owner wins most new business, growth stops when they leave.",
    options: [
      { label: "The owner wins nearly all of it", score: 0, flag: "New business depends on the owner." },
      { label: "One or two people or agents", score: 1 },
      { label: "Several people and channels, with records", score: 2 },
    ],
  },
  {
    id: "C4", angle: "customers", q: "Has it raised prices in line with its costs?",
    metric: "Like-for-like price change against cost inflation.",
    calc: "Price change = Σ(this year's quantity × (this year's unit price − last year's unit price)) ÷ Σ(this year's quantity × last year's unit price), on the same items to the same customers. Compare with the change in unit cost of materials and labour.",
    source: "Invoice lines with unit prices; price lists; purchase invoices for main inputs; payroll for wage rates.",
    why: "A business that cannot pass on costs has a margin that erodes every year.",
    options: [
      { label: "No price rises in two years", score: 0 },
      { label: "Rises below cost inflation", score: 1 },
      { label: "Rises at or above cost inflation, with little churn", score: 2 },
    ],
  },
  // Margin truth
  {
    id: "M1", angle: "margin", q: "At what level can gross margin be measured?",
    metric: "Margin resolution.",
    calc: "Check whether each invoice line (or job, or order) can be matched to its direct costs: materials, direct labour, subcontract, freight. The finest level where revenue and cost meet is the resolution.",
    source: "ERP job costing or order costing; invoice lines joined to purchase invoices and timesheets; management accounts by division.",
    why: "Averages hide losers. You cannot fix what you can only see as a company-wide percentage.",
    options: [
      { label: "Only for the company as a whole", score: 0 },
      { label: "By product line or division", score: 1 },
      { label: "By customer and by order or job", score: 2 },
    ],
  },
  {
    id: "M2", angle: "margin", q: "How much revenue comes from customers or jobs that lose money once cost-to-serve is included?",
    metric: "Loss-making revenue share.",
    calc: "Contribution per customer = revenue − direct costs − cost-to-serve (delivery, handling, support time, rebates, credit notes, cost of extra payment days). Sum the revenue of customers with negative contribution ÷ total revenue.",
    source: "Invoice lines; cost of sales detail; delivery or dispatch logs; support tickets or timesheets; rebate agreements; aged debtors.",
    why: "Loss-making accounts often look like the best customers because they are the biggest.",
    options: [
      { label: "Over 15%", score: 0 },
      { label: "5% to 15%", score: 1 },
      { label: "Under 5%", score: 2 },
    ],
  },
  {
    id: "M3", angle: "margin", q: "Which way is gross margin moving?",
    metric: "Gross margin trend.",
    calc: "Gross profit ÷ revenue for each of the last three years, and monthly for the last 24 months. First check that cost of sales is defined the same way in each year.",
    source: "Management accounts; filed accounts on Companies House; the accountant's working papers for reclassifications.",
    why: "A slow slide in margin is often the first sign that quotes lag behind costs.",
    options: [
      { label: "Down more than 2 points", score: 0 },
      { label: "Within 2 points either way", score: 1 },
      { label: "Rising, for a reason you can explain", score: 2 },
    ],
  },
  {
    id: "M4", angle: "margin", q: "How wide is the spread of margin from order to order?",
    metric: "Margin spread (p90 − p10).",
    calc: "Gross margin % for every order or job; sort them; take the 10th and 90th percentiles; the spread is p90 − p10 in percentage points.",
    source: "Invoice lines with cost, or ERP job costing.",
    why: "A wide spread means pricing depends on who quoted and when, not on a rule. It is also the easiest money to recover.",
    options: [
      { label: "Over 40 points", score: 0 },
      { label: "20 to 40 points", score: 1 },
      { label: "Under 20 points", score: 2 },
    ],
  },
  {
    id: "M5", angle: "margin", q: "Are overheads growing faster than revenue?",
    metric: "Overheads as a share of revenue.",
    calc: "Overheads (all costs below gross profit, before interest, tax, depreciation and amortisation) ÷ revenue, for three years.",
    source: "Management accounts; nominal ledger by cost centre.",
    why: "Rising overheads absorb the growth you are paying for.",
    options: [
      { label: "Growing faster than revenue", score: 0 },
      { label: "Flat as a share of revenue", score: 1 },
      { label: "Falling as a share of revenue", score: 2 },
    ],
  },
  // Cash
  {
    id: "W1", angle: "cash", q: "How much of EBITDA turns into cash?",
    metric: "Cash conversion.",
    calc: "(EBITDA − increase in working capital − capital expenditure) ÷ EBITDA, for each of the last three years.",
    source: "Cash flow statement (filed accounts if medium-sized, otherwise build it from two balance sheets); bank statements; fixed asset additions.",
    why: "You pay for EBITDA, but you service debt with cash.",
    options: [
      { label: "Under 60%", score: 0 },
      { label: "60% to 85%", score: 1 },
      { label: "Over 85%", score: 2 },
    ],
  },
  {
    id: "W2", angle: "cash", q: "How quickly do customers pay compared with their terms?",
    metric: "Debtor days against agreed terms; share of debt over 90 days.",
    calc: "Debtor days = trade debtors ÷ revenue × 365 (remove VAT from debtors, or add it to revenue). Compare with the revenue-weighted average of agreed terms. Over-90-day share = debt over 90 days ÷ total trade debtors.",
    source: "Aged debtors report at each month end for 12 to 24 months; customer terms from contracts or the customer master file.",
    why: "Slow payers tie up the cash you need for debt service, and old debt is often bad debt.",
    options: [
      { label: "Over 20 days beyond terms, or over 10% past 90 days", score: 0 },
      { label: "5 to 20 days beyond terms", score: 1 },
      { label: "Within 5 days of terms", score: 2 },
    ],
  },
  {
    id: "W3", angle: "cash", q: "How much stock has not moved in 12 months?",
    metric: "Slow-moving stock share; stock days.",
    calc: "Value of stock lines with no sale or issue in 12 months ÷ total stock value. Stock days = stock ÷ cost of sales × 365.",
    source: "Stock valuation report with last-movement date per item (ERP or stock module); stock count sheets; write-off history.",
    why: "Slow stock is cash you will never see, and it is often still valued at full cost.",
    options: [
      { label: "Over 20%, or nobody can tell", score: 0 },
      { label: "5% to 20%", score: 1 },
      { label: "Under 5%, and provided for", score: 2 },
    ],
    skip: NO_STOCK,
  },
  {
    id: "W4", angle: "cash", q: "Has working capital been dressed up for the sale?",
    metric: "Recent working capital against the 12-month average.",
    calc: "Monthly working capital = trade debtors + stock + prepayments − trade creditors − accruals. Compare the last three months with the 12-month average. Then check creditor days = trade creditors ÷ purchases × 365: rising creditor days or a fall in capex before the sale are warning signs.",
    source: "Monthly balance sheets for 24 months; aged creditors reports; fixed asset additions by month.",
    why: "Stretched suppliers and delayed spending flatter cash at completion, and you pay to reverse them.",
    options: [
      { label: "Clear signs: suppliers stretched or spending cut", score: 0, flag: "Working capital looks dressed up for the sale." },
      { label: "Some movement, partly explained", score: 1 },
      { label: "Stable and in line with the average", score: 2 },
    ],
  },
  {
    id: "W5", angle: "cash", q: "Has the business been reinvesting in its assets?",
    metric: "Capex to depreciation; age of key assets.",
    calc: "Capital expenditure over three years ÷ depreciation over the same three years. Then the average age of the main assets (machines, vehicles, IT) from the fixed asset register.",
    source: "Fixed asset register; filed accounts (additions and depreciation notes); maintenance logs.",
    why: "Under-investment boosts profit before the sale and leaves you a capex bill after it.",
    options: [
      { label: "Under 0.7", score: 0 },
      { label: "0.7 to 1.0", score: 1 },
      { label: "1.0 or more, with an up-to-date asset register", score: 2 },
    ],
  },
  // Capacity
  {
    id: "O1", angle: "capacity", q: "How busy is its scarcest resource?",
    metric: "Utilisation of the constraint (people, machines, vehicles, rooms or beds).",
    calc: "Hours used ÷ hours available for the resource that limits output. Measure available hours from the shift pattern or rota, not 24/7.",
    source: "Timesheets, machine monitoring, rotas, telematics, booking system.",
    why: "Over 90% means growth needs investment first. Under 60% means fixed costs are carrying idle capacity.",
    options: [
      { label: "Over 90%, with no plan to add capacity", score: 0 },
      { label: "Under 60%", score: 1 },
      { label: "60% to 90%, or a costed plan to add capacity", score: 2 },
    ],
  },
  {
    id: "O2", angle: "capacity", q: "How much more revenue could it take on before it needs a big new cost?",
    metric: "Growth headroom.",
    calc: "Spare hours at the constraint × revenue per hour at the constraint ÷ current revenue. The next big cost is the next hire, machine, vehicle or site.",
    source: "The O1 figures; revenue by resource; quotes for the next step of capacity.",
    why: "Headroom tells you how much of your growth plan is cheap and how much needs funding.",
    options: [
      { label: "Under 10%", score: 0 },
      { label: "10% to 25%", score: 1 },
      { label: "Over 25%", score: 2 },
    ],
  },
  {
    id: "O3", angle: "capacity", q: "How reliably does it deliver?",
    metric: "On-time in-full (OTIF) or first-time-right rate.",
    calc: "Orders (or jobs, or visits) delivered on the promised date and complete ÷ all orders, last 12 months. For services, use deliverables on time and in budget.",
    source: "ERP dispatch records, proof of delivery, job management system, customer scorecards, complaints log.",
    why: "Poor delivery shows up later as lost customers and discounts.",
    options: [
      { label: "Under 85%, or not measured", score: 0 },
      { label: "85% to 95%", score: 1 },
      { label: "Over 95%", score: 2 },
    ],
  },
  {
    id: "O4", angle: "capacity", q: "How dependent is it on one supplier?",
    metric: "Largest supplier share of purchases.",
    calc: "Purchases from the largest supplier ÷ total purchases, last 12 months. Note whether a second source is approved.",
    source: "Purchase ledger 'purchases by supplier' report; supplier agreements; approved supplier list.",
    why: "A single critical supplier can raise prices or cut supply at the worst moment.",
    options: [
      { label: "Over 40% with no alternative", score: 0, flag: "One supplier is critical and has no alternative." },
      { label: "20% to 40%", score: 1 },
      { label: "Under 20%, or second sources approved", score: 2 },
    ],
  },
  // People
  {
    id: "P1", angle: "people", q: "How many critical tasks does only the owner do?",
    metric: "Owner-only critical activities.",
    calc: "List the critical activities (pricing and quoting, key sales, supplier negotiation, hiring, approvals, technical sign-off, banking) and count those only the owner performs.",
    source: "Management interviews; organisation chart; approval limits in the bank mandate and the ERP; a week of shadowing, or email and approval logs.",
    why: "Each owner-only task is a gap you fill on day one, often at a cost.",
    options: [
      { label: "Three or more", score: 0, flag: "The owner does three or more critical tasks alone." },
      { label: "One or two", score: 1 },
      { label: "None", score: 2 },
    ],
  },
  {
    id: "P2", angle: "people", q: "How much revenue is managed by one person?",
    metric: "Revenue by account owner.",
    calc: "Revenue grouped by the named account manager, salesperson or agent ÷ total revenue. Take the largest share.",
    source: "CRM account owner field; salesperson field on invoices; commission or agent statements.",
    why: "Customers follow the person they trust. If that person leaves, so can the revenue.",
    options: [
      { label: "Over 50%", score: 0, flag: "One person manages over half the revenue." },
      { label: "25% to 50%", score: 1 },
      { label: "Under 25%", score: 2 },
    ],
  },
  {
    id: "P3", angle: "people", q: "Is there a management layer that will stay?",
    metric: "Key roles covered by managers who are staying.",
    calc: "Of the key roles (finance, operations, sales, technical), count those held by someone other than the owner who has agreed to stay, with a contract and notice period.",
    source: "Organisation chart; employment contracts; retention agreements in the deal documents; interviews.",
    why: "You cannot run it alone from day one. The second layer is what makes it buyable.",
    options: [
      { label: "None", score: 0 },
      { label: "Some", score: 1 },
      { label: "All", score: 2 },
    ],
  },
  {
    id: "P4", angle: "people", q: "How many staff leave each year?",
    metric: "Staff turnover; pay against market.",
    calc: "Leavers in the last 12 months ÷ average headcount. Compare pay for the main roles with market benchmarks (ONS ASHE in the UK, BLS in the US, or recruiter data).",
    source: "Payroll reports; HR records; exit reasons; ONS Annual Survey of Hours and Earnings.",
    why: "High turnover is a hidden cost. Below-market pay is a cost you inherit when you fix it.",
    options: [
      { label: "Over 25%", score: 0 },
      { label: "12% to 25%", score: 1 },
      { label: "Under 12%", score: 2 },
    ],
  },
  // Records
  {
    id: "D1", angle: "records", q: "Does the revenue agree with the cash in the bank?",
    metric: "Proof of cash gap.",
    calc: "Expected receipts = revenue (with VAT added back) − increase in trade debtors. Compare with actual customer receipts in the bank statements for the same period. Gap % = (expected − actual) ÷ expected. Also tie revenue to VAT returns and filed accounts.",
    source: "Bank statements for 24 months; VAT returns; aged debtors at each year end; filed accounts.",
    why: "If the revenue is not in the bank, nothing else in the pack can be trusted.",
    options: [
      { label: "Over 2% unexplained, or not checked", score: 0, flag: "Revenue does not tie to cash in the bank." },
      { label: "0.5% to 2%", score: 1 },
      { label: "Under 0.5%", score: 2 },
    ],
  },
  {
    id: "D2", angle: "records", q: "How large are the seller's add-backs?",
    metric: "Adjustments as a share of reported EBITDA.",
    calc: "Sum of the seller's normalisations (owner costs, one-offs, pro-forma savings) ÷ reported EBITDA. Mark each one as evidenced (invoice or contract) or asserted.",
    source: "The seller's adjusted EBITDA bridge; supporting invoices; the financial due diligence report.",
    why: "Every pound of add-back is paid for at the full multiple. Pro-forma savings that never happen are the most expensive.",
    options: [
      { label: "Over 20%, or not evidenced", score: 0, flag: "Add-backs are over 20% of EBITDA or not evidenced." },
      { label: "10% to 20%", score: 1 },
      { label: "Under 10%, all evidenced", score: 2 },
    ],
  },
  {
    id: "D3", angle: "records", q: "How much transaction-level data can the seller export?",
    metric: "Months of line-level data available.",
    calc: "Ask for invoice lines, orders or jobs with date, customer, product, quantity, price and cost. Count the months you receive complete, and check that they sum to the management accounts.",
    source: "Accounting system exports; ERP reports; billing system; job management system.",
    why: "Without line-level data, every answer above rests on the seller's summaries.",
    options: [
      { label: "None, only summaries", score: 0 },
      { label: "Under 24 months, or partial", score: 1 },
      { label: "36 months, complete", score: 2 },
    ],
  },
  {
    id: "D4", angle: "records", q: "Where does the business keep its records?",
    metric: "Manual steps between order and invoice.",
    calc: "Trace one order from receipt to cash. Count the times data is typed again by hand or moved through a spreadsheet.",
    source: "A walkthrough with the person who raises invoices; a system map; a sample of 10 orders.",
    why: "Each manual step is a place where revenue leaks and where the numbers can be wrong.",
    options: [
      { label: "Mostly spreadsheets", score: 0 },
      { label: "Systems, with manual re-keying", score: 1 },
      { label: "One system of record, used consistently", score: 2 },
    ],
  },
  {
    id: "D5", angle: "records", q: "Is it up to date with tax?",
    metric: "Tax arrears and payment arrangements.",
    calc: "Compare VAT, payroll tax and corporation tax due with what was paid, and check for any payment plan (a Time to Pay arrangement with HMRC in the UK, or an IRS installment agreement in the US).",
    source: "VAT returns; payroll tax statements; the tax authority account; filed accounts (tax creditor); the lender's searches.",
    why: "Tax arrears follow the company, and they usually rank ahead of you.",
    options: [
      { label: "Arrears or a payment plan in place", score: 0, flag: "There are tax arrears or a payment plan." },
      { label: "Minor late filings, now settled", score: 1 },
      { label: "Clean", score: 2 },
    ],
  },
  // Market
  {
    id: "G1", angle: "market", q: "Is its market growing?",
    metric: "Market growth rate.",
    calc: "Annual growth of the market it sells into, over 3 to 5 years, in real terms. Cross-check with the revenue trend of three or more competitors.",
    source: "ONS industry data or the US Census Economic Census; trade association reports; competitors' accounts on Companies House.",
    why: "A shrinking market makes every customer a fight for share.",
    options: [
      { label: "Shrinking", score: 0 },
      { label: "Flat", score: 1 },
      { label: "Growing", score: 2 },
    ],
  },
  {
    id: "G2", angle: "market", q: "How often does it win when it quotes?",
    metric: "Quote win rate by value, and its trend.",
    calc: "Value of quotes won ÷ value of quotes issued, by quarter for two years. A very high rate can mean it is under-pricing; read it with M4.",
    source: "Quote log, CRM pipeline, ERP quotations module.",
    why: "A falling win rate is an early sign of losing ground to competitors.",
    options: [
      { label: "Under 20%, or falling", score: 0 },
      { label: "20% to 40%", score: 1 },
      { label: "Over 40% and stable", score: 2 },
    ],
  },
  {
    id: "G3", angle: "market", q: "Is there sized growth within reach?",
    metric: "White space within existing customers and nearby markets.",
    calc: "For each existing customer, the products or services it does not buy that similar customers do, valued at the median spend of those similar customers. Add nearby markets (regions or segments next to where it already works) that are less served by competitors.",
    source: "Invoice lines by customer and product; a customer segment field; competitor lists; public market data.",
    why: "Growth you can reach with the customers and capabilities you buy is the cheapest growth there is.",
    options: [
      { label: "None identified", score: 0 },
      { label: "Ideas, not sized", score: 1 },
      { label: "A sized list backed by the data", score: 2 },
    ],
  },
  {
    id: "G4", angle: "market", q: "How exposed is it to regulation or technology change?",
    metric: "Known change in the next five years.",
    calc: "List the rules, technology shifts and customer changes coming in the next five years. Estimate the revenue or cost affected by each.",
    source: "Regulator consultations; trade press; customer interviews; the management team's own risk register.",
    why: "A rule change can wipe out a product line, or create demand overnight.",
    options: [
      { label: "High, with no plan", score: 0 },
      { label: "Medium, or high with a plan", score: 1 },
      { label: "Low", score: 2 },
    ],
  },
];

// ------------------------------------------------------------------ industry packs
export const PACKS: Record<Exclude<IndustryId, "general">, Question[]> = {
  manufacturing: [
    {
      id: "MF1", angle: "margin", q: "How far do actual hours run over the quoted hours?",
      metric: "Hours overrun against quote.",
      calc: "Σ actual hours ÷ Σ quoted hours − 1, across all jobs in the last 12 months. Then repeat by estimator, machine centre and customer.",
      source: "ERP job cards (Epicor, Sage 200, JobBOSS, ProShop); machine monitoring (spindle hours); shop-floor clocking.",
      why: "Quotes that assume fewer hours than the work takes are the most common hidden loss in a job shop.",
      options: [
        { label: "Over 15%", score: 0 },
        { label: "5% to 15%", score: 1 },
        { label: "Under 5%", score: 2 },
      ],
    },
    {
      id: "MF2", angle: "capacity", q: "What is the overall equipment effectiveness (OEE) of the bottleneck?",
      metric: "OEE at the bottleneck machine or line.",
      calc: "OEE = availability × performance × quality. Availability = run time ÷ planned time; performance = (ideal cycle time × parts made) ÷ run time; quality = good parts ÷ parts made.",
      source: "Machine monitoring or MES (MachineMetrics, FourJaw, Amper); production logs; quality records.",
      why: "Low OEE at the bottleneck is lost capacity you can win back without buying a machine.",
      options: [
        { label: "Under 50%, or not measured", score: 0 },
        { label: "50% to 70%", score: 1 },
        { label: "Over 70%", score: 2 },
      ],
    },
    {
      id: "MF3", angle: "margin", q: "How much do scrap and rework cost?",
      metric: "Cost of poor quality.",
      calc: "(Scrapped material at cost + rework hours × hourly cost rate + warranty and returns) ÷ revenue.",
      source: "Quality log and non-conformance reports (Q-Pulse, Qualio, spreadsheets); stock write-offs; credit notes coded to quality.",
      why: "Scrap and rework rarely show as a line in the accounts, so they are easy to miss and costly.",
      options: [
        { label: "Over 3%", score: 0 },
        { label: "1% to 3%", score: 1 },
        { label: "Under 1%", score: 2 },
      ],
    },
    {
      id: "MF4", angle: "revenue", q: "Are the certifications and customer approvals held by the company and current?",
      metric: "Status of quality approvals.",
      calc: "List each certificate (ISO 9001, AS9100, IATF 16949, ISO 13485 and so on) and each approved-supplier status at the top 10 customers. Note the expiry date, the latest audit findings, and whether each depends on a named person.",
      source: "Certificates and audit reports; customer supplier portals and scorecards; the quality manager.",
      why: "Losing an approval can stop the revenue from a customer overnight.",
      options: [
        { label: "Lapsing, under major findings, or tied to the owner", score: 0, flag: "Key approvals are at risk or tied to one person." },
        { label: "Current, with open minor findings", score: 1 },
        { label: "All current and clean", score: 2 },
      ],
    },
    {
      id: "MF5", angle: "margin", q: "How much revenue has a material price clause?",
      metric: "Revenue with material price pass-through.",
      calc: "Revenue under contracts or price agreements that adjust for material costs (index-linked or surcharge) ÷ total revenue.",
      source: "Customer contracts; price agreements; the quoting template.",
      why: "Without pass-through, a rise in steel, aluminium or resin comes straight out of margin.",
      options: [
        { label: "Under 25%", score: 0 },
        { label: "25% to 60%", score: 1 },
        { label: "Over 60%", score: 2 },
      ],
    },
  ],
  distribution: [
    {
      id: "DS1", angle: "margin", q: "Does it know the net price per account after rebates?",
      metric: "Net price after rebates and retrospective discounts, by account.",
      calc: "Net revenue per account = invoiced revenue − rebates − retrospective discounts − promotional funding − credit notes. Compare the rebates paid with the rates agreed in each rebate contract.",
      source: "Rebate agreements; credit note listing by reason; year-end rebate calculations; the pricing tool if there is one.",
      why: "Year-end rebates can turn the best-looking account into a loss-maker.",
      options: [
        { label: "Not tracked by account, or paid above agreed rates", score: 0 },
        { label: "Calculated once a year", score: 1 },
        { label: "Tracked by account each month", score: 2 },
      ],
    },
    {
      id: "DS2", angle: "margin", q: "What share of deliveries are below the break-even drop size?",
      metric: "Drops below break-even order value.",
      calc: "Cost per drop = vehicle, driver and fuel cost ÷ number of drops. Break-even order value = cost per drop ÷ gross margin %. Count the drops whose value is below it ÷ all drops.",
      source: "Route planning and telematics (Paragon, Descartes, Microlise, Webfleet); proof of delivery; fleet costs from the nominal ledger.",
      why: "Small drops cost the same to deliver as large ones, and they often decide whether an account makes money.",
      options: [
        { label: "Over 30%", score: 0 },
        { label: "15% to 30%", score: 1 },
        { label: "Under 15%", score: 2 },
      ],
    },
    {
      id: "DS3", angle: "revenue", q: "How much revenue relies on supplier or brand agreements that could end?",
      metric: "Revenue under exposed distribution agreements.",
      calc: "Revenue from brands or suppliers whose distribution agreement has under two years to run, or can end on a change of control ÷ total revenue.",
      source: "Distribution and franchise agreements; supplier correspondence; sales by brand.",
      why: "Losing an exclusive brand can remove both the revenue and the reason customers come.",
      options: [
        { label: "Over 30%", score: 0, flag: "Over 30% of revenue rests on agreements that could end." },
        { label: "10% to 30%", score: 1 },
        { label: "Under 10%", score: 2 },
      ],
    },
    {
      id: "DS4", angle: "margin", q: "How much stock is written off?",
      metric: "Wastage and shrink.",
      calc: "Stock write-offs (expired, damaged, lost) ÷ cost of sales, last 12 months; then by product range.",
      source: "Stock adjustment log; wastage records; warehouse system (Mintsoft, Peoplevox, Manhattan); stock count variances.",
      why: "In short-life or high-value ranges, write-offs can wipe out the margin on the line.",
      options: [
        { label: "Over 3%", score: 0 },
        { label: "1% to 3%", score: 1 },
        { label: "Under 1%", score: 2 },
      ],
    },
    {
      id: "DS5", angle: "capacity", q: "How often are orders shipped complete?",
      metric: "Line fill rate.",
      calc: "Order lines shipped in full on the first delivery ÷ order lines ordered, last 12 months.",
      source: "Warehouse system or ERP order and dispatch records; proof of delivery shorts.",
      why: "Low fill rates drive customers to a second supplier and cost extra deliveries.",
      options: [
        { label: "Under 92%", score: 0 },
        { label: "92% to 97%", score: 1 },
        { label: "Over 97%", score: 2 },
      ],
    },
  ],
  logistics: [
    {
      id: "LG1", angle: "margin", q: "What share of loads or jobs lose money once all costs are counted?",
      metric: "Loss-making loads.",
      calc: "Margin per load = revenue − carrier or driver cost − fuel − tolls − accessorials not recharged − a share of overhead per load. Count the loads below zero ÷ all loads; then group by lane and customer.",
      source: "Transport management system (TMS) load records; carrier invoices; fuel cards; the nominal ledger for overheads.",
      why: "A busy network can hide lanes that lose money on every load.",
      options: [
        { label: "Over 20%", score: 0 },
        { label: "10% to 20%", score: 1 },
        { label: "Under 10%", score: 2 },
      ],
    },
    {
      id: "LG2", angle: "capacity", q: "How full is the network? (Own fleet: empty miles. Broker: carrier depth.)",
      metric: "Empty miles share (own fleet), or share of loads on the top 5 carriers (brokers).",
      calc: "Own fleet: empty miles ÷ total miles. Broker: loads moved by the five most-used carriers ÷ all loads.",
      source: "Telematics (Microlise, Samsara, Webfleet); TMS carrier assignment records.",
      why: "Empty miles are pure cost. A broker reliant on a few carriers loses service when they get busy.",
      options: [
        { label: "Over 25% empty, or over 50% on 5 carriers", score: 0 },
        { label: "15% to 25% empty, or 30% to 50% on 5 carriers", score: 1 },
        { label: "Under 15% empty, or under 30% on 5 carriers", score: 2 },
      ],
    },
    {
      id: "LG3", angle: "margin", q: "How much revenue has fuel surcharge or indexation?",
      metric: "Revenue with fuel pass-through.",
      calc: "Revenue under rates with a fuel surcharge or index clause ÷ total revenue. Check that the surcharge is actually invoiced, not just agreed.",
      source: "Rate agreements; invoice lines showing surcharge; customer contracts.",
      why: "Fuel swings without pass-through come straight out of margin.",
      options: [
        { label: "Under 50%", score: 0 },
        { label: "50% to 85%", score: 1 },
        { label: "Over 85%", score: 2 },
      ],
    },
    {
      id: "LG4", angle: "people", q: "How much revenue do the top two agents or salespeople bring in?",
      metric: "Revenue share of the top two agents or account owners.",
      calc: "Revenue booked by the two largest agents or salespeople ÷ total revenue. Check their contracts for notice, non-solicit and who owns the customer.",
      source: "TMS or invoice agent field; agent agreements; commission statements.",
      why: "Independent agents often bring their own book, and can take it with them.",
      options: [
        { label: "Over 50%", score: 0, flag: "Two agents or salespeople carry over half the revenue." },
        { label: "25% to 50%", score: 1 },
        { label: "Under 25%", score: 2 },
      ],
    },
    {
      id: "LG5", angle: "records", q: "What is its safety and compliance standing?",
      metric: "Operator licence and safety record; claims ratio.",
      calc: "Operator licence status and the DVSA OCRS score (UK) or the FMCSA safety rating and inspection record (US). Claims ratio = cargo and damage claims ÷ revenue.",
      source: "Operator licence and OCRS report; FMCSA SAFER and SMS records; insurer claims history.",
      why: "A licence under review or a poor safety record can stop the trucks, or the insurance.",
      options: [
        { label: "Under review, conditional, or a poor record", score: 0, flag: "The safety or licence record is at risk." },
        { label: "Some issues being fixed", score: 1 },
        { label: "Clean", score: 2 },
      ],
    },
  ],
  services: [
    {
      id: "BS1", angle: "capacity", q: "What is the billable utilisation of fee earners?",
      metric: "Billable utilisation.",
      calc: "Billable hours ÷ available hours (contracted hours less holiday and sickness) for fee-earning staff, last 12 months.",
      source: "Timesheets or professional services software (Harvest, Kantata, Accelo); HR holiday records.",
      why: "Utilisation is the main driver of profit in a people business.",
      options: [
        { label: "Under 60%", score: 0 },
        { label: "60% to 75%", score: 1 },
        { label: "Over 75%", score: 2 },
      ],
    },
    {
      id: "BS2", angle: "margin", q: "How many fixed-fee projects run over budget?",
      metric: "Fixed-fee project overrun.",
      calc: "For each fixed-fee project: (actual hours × cost rate − budgeted cost) ÷ budgeted cost. Count projects over budget ÷ all fixed-fee projects.",
      source: "Project budgets; timesheets by project; statements of work.",
      why: "Overruns on fixed fees are a direct loss, and they hide inside a healthy-looking revenue line.",
      options: [
        { label: "Over 30% of projects", score: 0 },
        { label: "15% to 30%", score: 1 },
        { label: "Under 15%", score: 2 },
      ],
    },
    {
      id: "BS3", angle: "margin", q: "How much of the rate card does it actually bill?",
      metric: "Realisation.",
      calc: "Revenue billed ÷ (billable hours × standard rate), last 12 months.",
      source: "Timesheets; rate cards; invoices.",
      why: "Write-offs and discounts below the rate card are margin given away.",
      options: [
        { label: "Under 80%", score: 0 },
        { label: "80% to 95%", score: 1 },
        { label: "Over 95%", score: 2 },
      ],
    },
    {
      id: "BS4", angle: "people", q: "How much revenue do the top two fee earners bill?",
      metric: "Revenue share of the top two fee earners.",
      calc: "Revenue billed on the time or accounts of the two largest fee earners ÷ total revenue.",
      source: "Timesheets by person; client relationship owner in the CRM.",
      why: "Clients often follow the person, not the firm.",
      options: [
        { label: "Over 40%", score: 0, flag: "Two people bill over 40% of revenue." },
        { label: "20% to 40%", score: 1 },
        { label: "Under 20%", score: 2 },
      ],
    },
    {
      id: "BS5", angle: "cash", q: "How much work is done but not yet billed?",
      metric: "Unbilled work in progress (WIP) days.",
      calc: "Unbilled WIP ÷ revenue × 365, at each month end.",
      source: "WIP report from the time or project system; balance sheet accrued income.",
      why: "High WIP is cash you have earned and not collected, and some of it never gets billed.",
      options: [
        { label: "Over 30 days", score: 0 },
        { label: "15 to 30 days", score: 1 },
        { label: "Under 15 days", score: 2 },
      ],
    },
  ],
  trades: [
    {
      id: "FS1", angle: "revenue", q: "How much revenue comes from maintenance contracts?",
      metric: "Contracted maintenance revenue share.",
      calc: "Revenue from planned maintenance and service contracts ÷ total revenue (the rest is reactive and project work).",
      source: "Contract register; job management system (simPRO, Commusoft, BigChange, Joblogic) job types; invoices by job type.",
      why: "Maintenance contracts recur and lead to reactive and project work. They are the core of the value.",
      options: [
        { label: "Under 30%", score: 0 },
        { label: "30% to 60%", score: 1 },
        { label: "Over 60%", score: 2 },
      ],
    },
    {
      id: "FS2", angle: "capacity", q: "What is the first-time fix rate?",
      metric: "First-time fix rate.",
      calc: "Jobs completed on the first visit ÷ all reactive jobs, last 12 months.",
      source: "Job management system visit records.",
      why: "Every return visit is an unpaid engineer hour and a less happy customer.",
      options: [
        { label: "Under 75%", score: 0 },
        { label: "75% to 90%", score: 1 },
        { label: "Over 90%", score: 2 },
      ],
    },
    {
      id: "FS3", angle: "capacity", q: "How many paid engineer hours are chargeable?",
      metric: "Engineer chargeable ratio.",
      calc: "Chargeable hours ÷ paid hours (including travel and overtime), per engineer, last 12 months.",
      source: "Job management system timesheets; payroll; vehicle telematics for travel time.",
      why: "Travel, waiting and admin time are where field-service margin disappears.",
      options: [
        { label: "Under 55%", score: 0 },
        { label: "55% to 70%", score: 1 },
        { label: "Over 70%", score: 2 },
      ],
    },
    {
      id: "FS4", angle: "people", q: "Who holds the accreditations the work needs?",
      metric: "Accredited people besides the owner.",
      calc: "For each required accreditation (Gas Safe, NICEIC, BAFE, F-gas, CHAS or SafeContractor and so on), count the qualified people other than the owner.",
      source: "Accreditation certificates; training records; the accreditation bodies' public registers.",
      why: "If only the owner is qualified, the business cannot legally do the work without them.",
      options: [
        { label: "Only the owner", score: 0, flag: "Only the owner holds a required accreditation." },
        { label: "One other person", score: 1 },
        { label: "Several people", score: 2 },
      ],
    },
    {
      id: "FS5", angle: "margin", q: "Is every job costed, and are variations billed?",
      metric: "Job costing coverage; variations billed.",
      calc: "Jobs with costed labour and materials ÷ all jobs. Variations billed = value of extra work invoiced ÷ value of extra work recorded on job sheets.",
      source: "Job management system; job sheets; purchase orders per job.",
      why: "Unbilled extra work and uncosted jobs are revenue and margin left on site.",
      options: [
        { label: "No job costing", score: 0 },
        { label: "Some jobs costed", score: 1 },
        { label: "Every job costed, variations billed", score: 2 },
      ],
    },
  ],
  healthcare: [
    {
      id: "HC1", angle: "revenue", q: "How much revenue comes from the largest payer?",
      metric: "Largest payer share and its contract term.",
      calc: "Revenue from the largest payer (NHS contract, local authority, insurer, government programme) ÷ total revenue. Note the months left on that contract.",
      source: "Payer contracts; billing system by payer; remittance advices.",
      why: "A single payer sets the price, and a re-tender can change everything.",
      options: [
        { label: "Over 60%, with under 2 years on the contract", score: 0, flag: "One payer dominates and its contract ends soon." },
        { label: "30% to 60%, or longer contracts", score: 1 },
        { label: "Under 30%", score: 2 },
      ],
    },
    {
      id: "HC2", angle: "market", q: "What did the regulator say at the last inspection?",
      metric: "Latest regulator rating.",
      calc: "The latest overall rating and the rating for each key question, with the inspection date and any open actions.",
      source: "CQC (England), Care Inspectorate (Scotland), state health department (US) public reports; the business's action plans.",
      why: "A poor rating limits referrals, raises insurance and can lead to enforcement.",
      options: [
        { label: "Requires improvement or worse", score: 0, flag: "The regulator rates it below good." },
        { label: "Good, with open actions", score: 1 },
        { label: "Good or outstanding, no open actions", score: 2 },
      ],
    },
    {
      id: "HC3", angle: "people", q: "How much revenue depends on the top two clinicians?",
      metric: "Revenue share of the top two clinicians.",
      calc: "Revenue from appointments or treatments by the two highest-billing clinicians ÷ total revenue. Check their contracts for notice and non-solicit terms.",
      source: "Practice management or booking system by clinician; clinician contracts.",
      why: "Patients often follow their clinician.",
      options: [
        { label: "Over 40%", score: 0, flag: "Two clinicians generate over 40% of revenue." },
        { label: "20% to 40%", score: 1 },
        { label: "Under 20%", score: 2 },
      ],
    },
    {
      id: "HC4", angle: "capacity", q: "How full are the rooms, chairs or beds?",
      metric: "Occupancy or utilisation.",
      calc: "Booked hours (or occupied bed nights) ÷ available hours (or available bed nights), last 12 months.",
      source: "Booking or practice management system; occupancy reports.",
      why: "Fixed costs are high in healthcare, so occupancy drives profit.",
      options: [
        { label: "Under 70%", score: 0 },
        { label: "70% to 85%", score: 1 },
        { label: "Over 85%", score: 2 },
      ],
    },
    {
      id: "HC5", angle: "people", q: "How much of staff cost goes to agency workers?",
      metric: "Agency staff share of staff cost.",
      calc: "Agency and locum cost ÷ total staff cost, last 12 months.",
      source: "Nominal ledger staff cost accounts; agency invoices; rotas.",
      why: "Agency staff cost more and signal hard-to-fill roles.",
      options: [
        { label: "Over 15%", score: 0 },
        { label: "5% to 15%", score: 1 },
        { label: "Under 5%", score: 2 },
      ],
    },
  ],
  software: [
    {
      id: "SW1", angle: "customers", q: "What is gross revenue retention?",
      metric: "Gross revenue retention (GRR).",
      calc: "(Annual recurring revenue at the start of the year − churned ARR − downgrades) ÷ ARR at the start. Expansion is excluded, so GRR can never exceed 100%.",
      source: "Billing or subscription system (Stripe, Chargebee, Recurly, Zuora); ARR by customer by month.",
      why: "It shows how much of the base survives before any upsell.",
      options: [
        { label: "Under 80%", score: 0 },
        { label: "80% to 90%", score: 1 },
        { label: "Over 90%", score: 2 },
      ],
    },
    {
      id: "SW2", angle: "customers", q: "How long does it take to earn back the cost of winning a customer?",
      metric: "Customer acquisition cost (CAC) payback in months.",
      calc: "Sales and marketing spend in a period ÷ (new ARR won in that period × gross margin %) × 12.",
      source: "Nominal ledger sales and marketing costs; billing system new ARR; the CRM.",
      why: "Long payback means growth eats cash.",
      options: [
        { label: "Over 24 months", score: 0 },
        { label: "12 to 24 months", score: 1 },
        { label: "Under 12 months", score: 2 },
      ],
    },
    {
      id: "SW3", angle: "margin", q: "What is gross margin after hosting and support?",
      metric: "Software gross margin.",
      calc: "(Revenue − hosting − third-party software in the product − customer support and onboarding staff) ÷ revenue.",
      source: "Cloud bills (AWS, Azure, Google Cloud); nominal ledger; payroll by team.",
      why: "Low software margins usually mean services or manual work hidden in the product.",
      options: [
        { label: "Under 60%", score: 0 },
        { label: "60% to 75%", score: 1 },
        { label: "Over 75%", score: 2 },
      ],
    },
    {
      id: "SW4", angle: "people", q: "How much of the code depends on one engineer, and is the IP owned?",
      metric: "Code concentration and IP assignment.",
      calc: "Share of commits in the last 12 months by the most active engineer. Check that every employee and contractor who wrote code has signed an IP assignment.",
      source: "Git history (GitHub, GitLab, Bitbucket); employment and contractor agreements.",
      why: "One engineer holding the code, or IP that was never assigned, is a risk to the product itself.",
      options: [
        { label: "Over 50% by one engineer, or IP not assigned", score: 0, flag: "The code depends on one engineer or the IP is not assigned." },
        { label: "25% to 50%", score: 1 },
        { label: "Under 25%, IP assigned", score: 2 },
      ],
    },
    {
      id: "SW5", angle: "revenue", q: "What is its Rule of 40 score?",
      metric: "Rule of 40.",
      calc: "Revenue growth % over the last 12 months + EBITDA margin %.",
      source: "Management accounts; billing system.",
      why: "It balances growth against profit: a slow grower needs to be profitable, a loss-maker needs to grow fast.",
      options: [
        { label: "Under 20", score: 0 },
        { label: "20 to 40", score: 1 },
        { label: "Over 40", score: 2 },
      ],
    },
  ],
};

export function questionsFor(ind: IndustryId): Question[] {
  const core = CORE.filter((q) => !q.skip?.includes(ind));
  return ind === "general" ? core : [...core, ...PACKS[ind]];
}

export const BANDS = [
  { min: 75, name: "Strong", text: "The business holds up on the evidence so far. Use diligence to confirm it, not to find it." },
  { min: 55, name: "Workable", text: "The weak angles are where to price the risk or plan the fixes." },
  { min: 0, name: "Caution", text: "Fix-or-walk issues; go deeper before you commit to a price." },
];

import { BEYOND_FDD } from "./beyond";
export { BEYOND_FDD };

// Answers: question id -> score 0/1/2, or "dk" (don't know yet).
export type Answer = 0 | 1 | 2 | "dk";

// Shared by the page and the results email, so both report the same numbers.
export function score(ind: IndustryId, answers: Record<string, Answer>) {
  const qs = questionsFor(ind);
  const weights = INDUSTRIES.find((i) => i.id === ind)!.weights;
  const angles = ANGLES.map((a) => {
    const aq = qs.filter((q) => q.angle === a.id);
    const done = aq.filter((q) => answers[q.id] !== undefined);
    const pts = done.reduce((s, q) => s + (answers[q.id] === "dk" ? 0 : (answers[q.id] as number)), 0);
    return {
      ...a,
      total: aq.length,
      answered: done.length,
      unknown: done.filter((q) => answers[q.id] === "dk").length,
      pct: done.length ? (pts / (2 * done.length)) * 100 : null,
      weight: weights[a.id] ?? 1,
    };
  });
  const scored = angles.filter((a) => a.pct !== null);
  const wsum = scored.reduce((s, a) => s + a.weight, 0);
  const overall = wsum ? scored.reduce((s, a) => s + a.weight * (a.pct as number), 0) / wsum : null;
  const flags = qs.flatMap((q) => {
    const a = answers[q.id];
    const opt = typeof a === "number" ? q.options.find((o) => o.score === a) : undefined;
    return opt?.flag ? [{ q, flag: opt.flag }] : [];
  });
  const asks = qs.filter((q) => answers[q.id] === "dk" || answers[q.id] === 0);
  const answered = qs.filter((q) => answers[q.id] !== undefined).length;
  // Where FDD stops: the questions it usually leaves out that are weak, unknown or not yet answered.
  const beyond = qs.filter((q) => BEYOND_FDD[q.id]);
  const gaps = beyond.filter((q) => answers[q.id] === undefined || answers[q.id] === "dk" || answers[q.id] === 0);
  return { qs, angles, overall, flags, asks, answered, beyond, gaps };
}

export const bandOf = (v: number) => BANDS.find((b) => v >= b.min)!;

// Asked before the results are shown and emailed.
export const ROLES = ["Searcher or ETA buyer", "Independent sponsor", "Private equity or investor", "Business owner", "Adviser or lender", "Other"];
export const STAGES = ["Just browsing", "Looking at a business now", "Under offer or LOI signed", "In diligence", "Already own it"];
