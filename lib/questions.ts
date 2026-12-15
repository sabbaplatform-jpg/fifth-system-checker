// Question set and scoring inputs for the Fifth System UAE e-invoicing readiness checker.
// Each option carries a score from 0 (not ready) to 1 (ready).
// A question contributes weight × score to its area; area totals are scaled to 100.
// "gap" is the short name shown on the free results page;
// "explain" is the one-line reason shown free; "fix" is the paid / full-report remediation step.

export type AreaId = "provider" | "systems" | "data" | "process" | "timeline";

export interface Option {
  value: string;
  label: string;
  score: number; // 0..1
}

export interface Question {
  id: string;
  area: AreaId | "profile";
  text: string;
  help?: string;
  weight: number; // 0 for profile questions that do not score
  options: Option[];
  gap?: string;
  explain?: string;
  fix?: string[];
}

export const AREAS: Record<AreaId, { name: string; blurb: string }> = {
  provider: { name: "Service provider", blurb: "Appointing an accredited e-invoicing service provider before the deadline" },
  systems: { name: "Systems and connection", blurb: "Whether your accounting system can produce and send e-invoices" },
  data: { name: "Data quality", blurb: "Whether your customer, tax and invoice data meets the UAE data standard" },
  process: { name: "People and process", blurb: "Who owns e-invoicing and how your team will run it day to day" },
  timeline: { name: "Timeline", blurb: "Whether your plan leaves enough time to test before going live" },
};

export const QUESTIONS: Question[] = [
  // ---- Profile (not scored, used for context and deadline logic) ----
  {
    id: "revenue",
    area: "profile",
    text: "What is your business’s annual revenue?",
    weight: 0,
    options: [
      { value: "under50", label: "Under AED 50 million", score: 1 },
      { value: "over50", label: "AED 50 million or more", score: 1 },
      { value: "unsure", label: "Not sure", score: 1 },
    ],
  },
  {
    id: "vat",
    area: "profile",
    text: "Is your business registered for VAT in the UAE?",
    help: "Businesses that are not VAT-registered are also in scope for B2B and B2G invoices.",
    weight: 0,
    options: [
      { value: "yes", label: "Yes", score: 1 },
      { value: "no", label: "No", score: 1 },
      { value: "unsure", label: "Not sure", score: 1 },
    ],
  },
  {
    id: "volume",
    area: "profile",
    text: "Roughly how many sales invoices do you issue each month?",
    weight: 0,
    options: [
      { value: "lt100", label: "Fewer than 100", score: 1 },
      { value: "100to1000", label: "100 to 1,000", score: 1 },
      { value: "gt1000", label: "More than 1,000", score: 1 },
    ],
  },

  // ---- Service provider ----
  {
    id: "asp",
    area: "provider",
    text: "Have you appointed an accredited e-invoicing service provider?",
    weight: 10,
    options: [
      { value: "appointed", label: "Yes, contract signed", score: 1 },
      { value: "shortlist", label: "We have a shortlist", score: 0.5 },
      { value: "not_started", label: "Not yet", score: 0 },
      { value: "unknown", label: "I don’t know what this is", score: 0 },
    ],
    gap: "No accredited service provider appointed",
    explain: "SMEs must appoint an accredited provider by 31 March 2027, and late appointment carries a monthly penalty.",
    fix: [
      "Shortlist two or three providers from the Ministry of Finance’s list of accredited providers.",
      "Ask each one which connector they offer for your accounting system, and how they handle rejected invoices.",
      "Sign with one provider well before 31 March 2027, and keep evidence of the appointment.",
    ],
  },
  {
    id: "asp_fit",
    area: "provider",
    text: "Have you confirmed how your provider connects to your accounting system?",
    weight: 5,
    options: [
      { value: "confirmed", label: "Yes, confirmed in writing", score: 1 },
      { value: "assumed", label: "We assume it will work", score: 0.4 },
      { value: "no", label: "No", score: 0 },
    ],
    gap: "Connection method not confirmed",
    explain: "A provider that cannot connect to your system will mean manual work or a costly custom integration.",
    fix: [
      "Ask your provider for the exact connection method for your system: built-in connector, API, file upload or portal.",
      "Get the answer in writing, including who builds and supports the connection.",
    ],
  },

  // ---- Systems and connection ----
  {
    id: "system",
    area: "systems",
    text: "Which system do you use to create sales invoices?",
    weight: 6,
    options: [
      { value: "cloud", label: "Cloud accounting (Xero, QuickBooks, Zoho Books, Sage)", score: 1 },
      { value: "erp", label: "ERP (NetSuite, SAP, Microsoft Dynamics, Odoo)", score: 1 },
      { value: "tally", label: "Tally or similar desktop software", score: 0.5 },
      { value: "custom", label: "A custom or industry-specific system", score: 0.3 },
      { value: "manual", label: "Word, Excel or manual invoices", score: 0 },
    ],
    gap: "Invoices are not created in an accounting system",
    explain: "E-invoices need structured data, which spreadsheets and documents cannot produce reliably.",
    fix: [
      "Move invoicing into an accounting system that your chosen provider supports.",
      "Migrate customer records and open invoices before you start testing.",
    ],
  },
  {
    id: "sources",
    area: "systems",
    text: "Are all your sales invoices created in that one system?",
    weight: 5,
    options: [
      { value: "one", label: "Yes, all in one system", score: 1 },
      { value: "two", label: "Mostly, with one other source", score: 0.5 },
      { value: "many", label: "No, several systems or channels", score: 0.1 },
    ],
    gap: "Invoices come from several sources",
    explain: "Every system that issues invoices needs its own connection and testing.",
    fix: [
      "List every place an invoice or credit note is created, including point of sale, billing and project tools.",
      "Decide whether to connect each source or route all invoicing through one system.",
    ],
  },
  {
    id: "connector",
    area: "systems",
    text: "Does your system vendor offer a UAE e-invoicing module or connector?",
    weight: 5,
    options: [
      { value: "yes", label: "Yes", score: 1 },
      { value: "unsure", label: "Not sure", score: 0.3 },
      { value: "no", label: "No", score: 0 },
    ],
    gap: "No confirmed e-invoicing connector",
    explain: "Without a connector, invoice data has to be exported and sent another way, which adds cost and risk.",
    fix: [
      "Check your system vendor’s UAE e-invoicing roadmap and release dates.",
      "If there is no connector, agree an alternative with your provider (API, file upload or portal) and test it early.",
    ],
  },
  {
    id: "inbound",
    area: "systems",
    text: "Do you have a plan to receive e-invoices from your suppliers?",
    weight: 4,
    options: [
      { value: "yes", label: "Yes", score: 1 },
      { value: "partial", label: "Partly", score: 0.5 },
      { value: "no", label: "No, we only thought about sending", score: 0 },
    ],
    gap: "No plan for receiving supplier e-invoices",
    explain: "The mandate covers invoices you receive as well as those you send.",
    fix: [
      "Confirm with your provider how inbound e-invoices reach your accounts payable process.",
      "Decide who checks and approves inbound e-invoices, and how they are posted to your system.",
    ],
  },

  // ---- Data quality ----
  {
    id: "own_details",
    area: "data",
    text: "Are your own legal name, TRN and address consistent across your system and trade licence?",
    weight: 4,
    options: [
      { value: "yes", label: "Yes, checked", score: 1 },
      { value: "probably", label: "Probably", score: 0.5 },
      { value: "no", label: "No or not checked", score: 0 },
    ],
    gap: "Your own company details are not verified",
    explain: "Mismatched seller details are a common reason for invoices to be rejected.",
    fix: [
      "Compare your legal name, TRN and address in your system against your trade licence and tax registration.",
      "Correct any differences before testing begins.",
    ],
  },
  {
    id: "customer_trn",
    area: "data",
    text: "How many of your business customers have a TRN recorded in your system?",
    weight: 6,
    options: [
      { value: "all", label: "All or nearly all", score: 1 },
      { value: "most", label: "Most", score: 0.5 },
      { value: "few", label: "Few or none", score: 0 },
      { value: "unsure", label: "Not sure", score: 0.2 },
    ],
    gap: "Customer tax numbers are missing",
    explain: "Business customers are addressed on the network using their tax number, so missing TRNs block delivery.",
    fix: [
      "Export your customer list and flag every business customer without a TRN.",
      "Contact those customers for their TRN and update your records.",
    ],
  },
  {
    id: "endpoints",
    area: "data",
    text: "Have you started collecting customers’ e-invoicing addresses (Peppol IDs)?",
    help: "In the UAE these are based on the customer’s tax identification number.",
    weight: 4,
    options: [
      { value: "yes", label: "Yes", score: 1 },
      { value: "started", label: "We’ve started", score: 0.5 },
      { value: "no", label: "No", score: 0 },
      { value: "unknown", label: "I don’t know what this is", score: 0 },
    ],
    gap: "Customer e-invoicing addresses not collected",
    explain: "Each invoice must be addressed to the customer’s e-invoicing address on the network.",
    fix: [
      "Ask your provider how customer e-invoicing addresses are looked up or recorded in your system.",
      "Add a field for them to your customer records and fill it for your largest customers first.",
    ],
  },
  {
    id: "vat_codes",
    area: "data",
    text: "Are your VAT codes set up for every type of sale (standard, zero-rated, exempt, out of scope, reverse charge)?",
    weight: 5,
    options: [
      { value: "yes", label: "Yes, all set up and used correctly", score: 1 },
      { value: "partly", label: "Partly", score: 0.4 },
      { value: "no", label: "No or not sure", score: 0 },
    ],
    gap: "VAT codes incomplete",
    explain: "Each invoice line needs the correct VAT category under the UAE data standard.",
    fix: [
      "List every VAT treatment your business uses and map each one to a tax code in your system.",
      "Ask your accountant to confirm the mapping before you test.",
    ],
  },
  {
    id: "numbering",
    area: "data",
    text: "Are your invoice numbers unique and in a controlled sequence?",
    weight: 3,
    options: [
      { value: "yes", label: "Yes", score: 1 },
      { value: "mostly", label: "Mostly", score: 0.5 },
      { value: "no", label: "No", score: 0 },
    ],
    gap: "Invoice numbering not controlled",
    explain: "Duplicate or out-of-sequence numbers cause rejections and audit questions.",
    fix: [
      "Set one numbering sequence per invoice source in your system and switch off manual overrides.",
    ],
  },
  {
    id: "credit_notes",
    area: "data",
    text: "Are credit notes linked to the original invoice in your system?",
    weight: 3,
    options: [
      { value: "always", label: "Always", score: 1 },
      { value: "sometimes", label: "Sometimes", score: 0.4 },
      { value: "never", label: "Never or not sure", score: 0 },
    ],
    gap: "Credit notes not linked to invoices",
    explain: "Credit notes must reference the invoice they correct.",
    fix: [
      "Change your process so every credit note is raised against its original invoice in the system.",
    ],
  },
  {
    id: "items",
    area: "data",
    text: "Do your products or services have consistent descriptions, units and prices in your system?",
    weight: 2,
    options: [
      { value: "yes", label: "Yes", score: 1 },
      { value: "partly", label: "Partly", score: 0.5 },
      { value: "no", label: "No, we type them each time", score: 0 },
    ],
    gap: "Item data is inconsistent",
    explain: "Free-typed line items lead to missing units and inconsistent tax treatment.",
    fix: [
      "Create an item list with fixed descriptions, units of measure and tax codes, and use it on every invoice.",
    ],
  },

  // ---- People and process ----
  {
    id: "owner",
    area: "process",
    text: "Is one person responsible for your e-invoicing project?",
    weight: 5,
    options: [
      { value: "yes", label: "Yes, named and has time for it", score: 1 },
      { value: "busy", label: "Yes, but they have little time", score: 0.4 },
      { value: "no", label: "No one yet", score: 0 },
    ],
    gap: "No one owns the project",
    explain: "Projects without an owner tend to slip until the deadline is close.",
    fix: [
      "Name one owner, usually the finance lead, and give them protected time each week until go-live.",
    ],
  },
  {
    id: "training",
    area: "process",
    text: "Does your finance team understand what will change day to day?",
    weight: 3,
    options: [
      { value: "yes", label: "Yes", score: 1 },
      { value: "some", label: "Some of them", score: 0.5 },
      { value: "no", label: "No", score: 0 },
    ],
    gap: "Finance team not prepared",
    explain: "Staff need to know how to issue, check and correct e-invoices before the first live day.",
    fix: [
      "Run a short session covering the new invoice flow, rejections and credit notes, using your provider’s test environment.",
    ],
  },
  {
    id: "rejections",
    area: "process",
    text: "Do you have a process for handling rejected invoices?",
    weight: 4,
    options: [
      { value: "yes", label: "Yes, documented", score: 1 },
      { value: "informal", label: "Informally", score: 0.4 },
      { value: "no", label: "No", score: 0 },
    ],
    gap: "No process for rejected invoices",
    explain: "Rejected invoices have to be corrected and resent quickly, or customers will not pay them.",
    fix: [
      "Agree who monitors rejections, how fast they are fixed and how the customer is told.",
      "Ask your provider which rejection messages you will see and what each one means.",
    ],
  },
  {
    id: "changes",
    area: "process",
    text: "Do you have a way to keep the details registered with your provider up to date?",
    help: "For example, changes to your address, legal name or bank details.",
    weight: 2,
    options: [
      { value: "yes", label: "Yes", score: 1 },
      { value: "no", label: "No", score: 0 },
    ],
    gap: "No process for updating registered details",
    explain: "Failing to tell your provider about changes to registered data carries a daily penalty.",
    fix: [
      "Add a step to your change process: whenever company details change, notify your provider straight away.",
    ],
  },

  // ---- Timeline ----
  {
    id: "golive_plan",
    area: "timeline",
    text: "When do you plan to be ready to send live e-invoices?",
    weight: 8,
    options: [
      { value: "q1", label: "By March 2027", score: 1 },
      { value: "q2", label: "April to June 2027", score: 0.6 },
      { value: "deadline", label: "On 1 July 2027", score: 0.2 },
      { value: "none", label: "We don’t have a plan yet", score: 0 },
    ],
    gap: "No go-live plan with time to test",
    explain: "Leaving go-live to the deadline leaves no time to fix problems found in testing.",
    fix: [
      "Set a target go-live date at least six weeks before 1 July 2027.",
      "Work back from it: provider appointed, connection built, testing, training, then cutover.",
    ],
  },
  {
    id: "testing",
    area: "timeline",
    text: "Have you planned time to test e-invoices before going live?",
    weight: 4,
    options: [
      { value: "yes", label: "Yes, with test scenarios", score: 1 },
      { value: "some", label: "Some testing planned", score: 0.5 },
      { value: "no", label: "No", score: 0 },
    ],
    gap: "No testing planned",
    explain: "Testing catches data and connection problems before they affect real customers.",
    fix: [
      "Plan tests for standard invoices, credit notes, foreign currency, rejections and inbound supplier invoices.",
    ],
  },
];

export const SCORED = QUESTIONS.filter((q) => q.weight > 0);
