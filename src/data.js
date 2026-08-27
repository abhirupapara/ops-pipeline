/**
 * The operation, as data.
 *
 * Everything on screen is driven from this file. The systems and the platforms
 * are real: thirteen of them run an Australian disability and mobility footwear
 * retailer that sells direct, through NDIS plan managers, and to hospitals and
 * health services on purchase orders.
 *
 * Every value flowing through them here is invented. No real order, customer,
 * clinic or plan manager appears anywhere in this project, and the console
 * output is illustrative rather than captured.
 *
 * Console line format, enforced by tests:
 *
 *   > a_command(arguments)          the call, at the left margin
 *       field            value      what it worked with, indented four
 *     ok  what happened             a result marker, indented two
 *
 * The markers are ok, note, decision, BLOCKED and HELD. Nothing else is
 * coloured, so nothing else should be used.
 */

export const PLATFORMS = [
  { id: "shopify", name: "Shopify", role: "orders, catalogue, inventory" },
  { id: "gorgias", name: "Gorgias", role: "support tickets" },
  { id: "starshipit", name: "Starshipit", role: "shipping and labels" },
  { id: "formstack", name: "Formstack", role: "intake forms" },
  { id: "dialpad", name: "Dialpad", role: "calls and SMS" },
];

export const FAMILIES = [
  { id: "order-ops", name: "Order operations" },
  { id: "care", name: "Customer care" },
  { id: "billing", name: "NDIS and B2B billing" },
  { id: "reporting", name: "Reporting" },
];

/**
 * Thirteen systems in production, roughly seventeen thousand lines of Python,
 * all written since January 2026 alongside the job they run.
 */
export const SYSTEMS = [
  {
    id: "po-order",
    name: "Purchase order intake",
    family: "order-ops",
    platforms: ["shopify", "gorgias"],
    does: "Reads emailed purchase orders from hospitals and health services and turns them into orders. One reader per customer format, every one of them returning the same normalised shape.",
    decision:
      "A reader per customer, not one parser for all of them. Otherwise every new format adds a branch to a file that six existing customers already depend on.",
  },
  {
    id: "exchange",
    name: "Exchange orders",
    family: "order-ops",
    platforms: ["shopify", "starshipit"],
    does: "Creates the replacement order behind a fault or a wrong fit, with shipping free, tax handled and the original order linked to it.",
    decision:
      "Replacements are tagged at the moment they are created, so they never count as a second sale in any report. Cleaning that up afterwards never actually happens.",
  },
  {
    id: "oos",
    name: "Out of stock handler",
    family: "care",
    platforms: ["shopify", "gorgias"],
    does: "When a line cannot be fulfilled, checks live stock, finds genuinely available alternatives in the right size and width, and drafts the reply on the ticket.",
    decision:
      "It reads on-hand stock rather than the available number. Available can sit at zero while the stock is physically there, committed to an order that is never going to ship.",
  },
  {
    id: "faults",
    name: "Faults workflow",
    family: "care",
    platforms: ["shopify", "gorgias"],
    does: "Works out what kind of fault has been reported and branches to the right outcome: a replacement, a credit, or a request for photographs.",
    decision:
      "One entry point that determines the type, rather than three separate tools somebody has to choose between correctly at nine in the morning.",
  },
  {
    id: "showroom",
    name: "Showroom booking",
    family: "care",
    platforms: ["gorgias"],
    does: "Sends a booking link, takes the slot the customer picks, writes the calendar invite and records the appointment.",
    decision:
      "The customer picks their own time from live availability. Nobody plays email tennis over which Tuesday afternoon works.",
  },
  {
    id: "invoice",
    name: "PDF invoicing",
    family: "care",
    platforms: ["shopify", "gorgias"],
    does: "Finds the order behind a ticket, fetches the invoice PDF, attaches it and replies on the same ticket.",
    decision:
      "It replies on the original ticket rather than opening a new one. A new ticket splits the history, and the next person to pick it up loses the thread.",
  },
  {
    id: "noise-filter",
    name: "Ticket noise filter",
    family: "care",
    platforms: ["gorgias"],
    does: "Classifies incoming tickets and separates the ones that need a person from the ones that only need an answer, before anybody opens the queue.",
    decision:
      "It was calibrated against a month of real tickets before it was allowed to touch anything, because a filter that is confidently wrong is worse than no filter at all.",
  },
  {
    id: "dialpad-sms",
    name: "Missed call texter",
    family: "care",
    platforms: ["dialpad"],
    does: "Texts anyone whose call went unanswered, moving the conversation onto a channel that can actually be worked and measured.",
    decision:
      "Built only after measuring the phone line for thirty days. The measurement changed what got built, because the problem was not how fast calls were answered.",
  },
  {
    id: "ndis",
    name: "NDIS order flow",
    family: "billing",
    platforms: ["formstack", "shopify", "starshipit", "gorgias"],
    does: "Seven steps from the intake form through to the plan manager invoice. Keeps the three parties involved apart and applies the funding rules.",
    decision:
      "Each step carries its own retry key, so a failure resumes where it stopped instead of starting again and invoicing somebody a second time.",
  },
  {
    id: "payment-followup",
    name: "Payment followup",
    family: "billing",
    platforms: ["shopify", "gorgias"],
    does: "Groups outstanding invoices by company and drafts one ticket each, with a table of what is owed and every invoice attached.",
    decision:
      "One ticket per company, not one per invoice. Accounts teams pay in batches, and eleven separate chases from the same supplier reads as harassment.",
  },
  {
    id: "reconciliation",
    name: "Payment reconciliation",
    family: "billing",
    platforms: ["shopify", "gorgias"],
    does: "Reads proof of payment off a ticket, matches it to the right orders, compares the amount and marks them paid.",
    decision:
      "It compares the amount before marking anything. A short payment is a conversation to have, not a tick to apply and forget about.",
  },
  {
    id: "store-credit",
    name: "Store credit",
    family: "billing",
    platforms: ["shopify"],
    does: "Issues credit against the value of a returned or unfulfillable line, valid for three years, and offsets it against a future order.",
    decision:
      "Credit is drawn from the line value as sold, so a discounted purchase does not quietly turn into a full price credit.",
  },
  {
    id: "monthly-report",
    name: "NDIS monthly report",
    family: "reporting",
    platforms: ["shopify"],
    does: "Pulls a month of NDIS orders into the shape the funding side asks for, with the split between participants, plan managers and coordinators intact.",
    decision:
      "Built on the same party model the order flow uses, so the report and the invoices can never disagree about who was who.",
  },
];

/**
 * Rules every one of them follows. These matter more than any single system:
 * they are the reason none of this reaches a customer unattended.
 */
export const PRACTICE = [
  "Draft first. A person releases anything that reaches a customer.",
  "Nothing sends twice. One shared idempotency layer, imported rather than reinvented.",
  "Preview, then apply. Anything that writes runs read-only first and shows what it would do.",
  "Business rules live in code. A rule a script cannot enforce is a hope, not a rule.",
];

/**
 * Four journeys through the operation. `system` values must exist in SYSTEMS,
 * `touches` values in PLATFORMS, and a step may only touch a platform its own
 * system declares. Tests enforce all three, so a typo breaks the build rather
 * than quietly drawing a connection that does not exist.
 */
export const SCENARIOS = [
  {
    id: "ndis",
    title: "An NDIS order arrives",
    blurb:
      "Three different people are involved and only one of them pays. Getting that wrong sends an invoice to somebody with no authority to settle it, and it ages for six weeks before anyone notices.",
    steps: [
      {
        system: "ndis",
        label: "Intake",
        touches: ["formstack"],
        console: [
          "> receive(submission)",
          "    form             ndis order",
          "    fields           18",
          "",
          "  ok  accepted, nothing written yet",
        ],
      },
      {
        system: "ndis",
        label: "Resolve variant",
        touches: ["formstack", "shopify"],
        console: [
          "> resolve_variant(style, size, width)",
          "    candidates       3",
          "    matched          1",
          "",
          "  note  the form collects a description, not a SKU",
          "  ok    resolved to a real variant",
        ],
      },
      {
        system: "ndis",
        label: "Parse the parties",
        touches: [],
        console: [
          "> parse_parties(submission)",
          "    ships to         the participant",
          "    billed to        the plan manager",
          "    submitted by     a support coordinator",
          "",
          "  ok  three parties, held apart from here on",
        ],
      },
      {
        system: "ndis",
        label: "Match plan manager",
        touches: [],
        console: [
          "> lookup_plan_manager(name, email domain)",
          "    known            247",
          "    matched on       name",
          "",
          "  note  name beats domain, because domains lie",
          "  ok    billing contact resolved",
        ],
      },
      {
        system: "ndis",
        label: "Funding lines",
        touches: ["shopify"],
        console: [
          "> apply_funding_rules(order)",
          "    + delivery       assistive technology",
          "    + fitting        assessment",
          "",
          "  note  funded services, not shipping and handling",
          "  ok    applied by rule, not from memory",
        ],
      },
      {
        system: "store-credit",
        label: "Offset credit",
        touches: ["shopify"],
        console: [
          "> apply_credits(participant)",
          "    gift card        checked",
          "    store credit     checked",
          "",
          "  ok  offset before invoicing, not refunded after",
        ],
      },
      {
        system: "ndis",
        label: "Invoice",
        touches: ["shopify", "starshipit", "gorgias"],
        console: [
          "> create_invoice(order)",
          "    retry key        ndis-step7",
          "    shipping         express, per the funding",
          "",
          "  ok    running this again cannot invoice twice",
          "  HELD  drafted for a person to release",
        ],
      },
    ],
  },
  {
    id: "po",
    title: "A hospital emails a purchase order",
    blurb:
      "Every institutional customer formats theirs differently. One puts the width in its own column, another folds the size into a product code that wraps onto the next line. The formats are not going to change, so the reading has to.",
    steps: [
      {
        system: "po-order",
        label: "Read the email",
        touches: ["gorgias"],
        console: [
          "> ingest(ticket)",
          "    attachment       purchase order, PDF",
          "    customer         recognised",
          "",
          "  ok  routed to this customer's own reader",
        ],
      },
      {
        system: "po-order",
        label: "Parse",
        touches: [],
        console: [
          "> readers.this_customer.parse(pdf)",
          "    quirk            size inside the code",
          "    quirk            the code wraps a line",
          "    lines found      6",
          "",
          "  ok  one reader, one format, nothing shared",
        ],
      },
      {
        system: "po-order",
        label: "Normalise",
        touches: ["shopify"],
        console: [
          "> to_order(lines)",
          "    product          resolved",
          "    size             resolved",
          "    width            resolved",
          "    gender           resolved",
          "",
          "  ok  every reader returns exactly this shape",
        ],
      },
      {
        system: "po-order",
        label: "Gate the mismatch",
        touches: [],
        console: [
          "> check_consistency(order)",
          "    line 4           adult size, paediatric line",
          "",
          "  BLOCKED  held at intake for a person to confirm",
          "  note     this used to surface at picking",
        ],
      },
      {
        system: "po-order",
        label: "Stock",
        touches: ["shopify"],
        console: [
          "> check_stock(order)",
          "    line 2           0 available, backorder on",
          "",
          "  note  a backorder here is normal, not an error",
          "  ok    5 lines ready, 1 on backorder",
        ],
      },
      {
        system: "invoice",
        label: "Invoice and reply",
        touches: ["shopify", "gorgias"],
        console: [
          "> attach_invoice(order, ticket)",
          "    billed to        the ordering health service",
          "    delivered to     the clinic named on the order",
          "",
          "  note  who is billed and where it ships differ",
          "  HELD  drafted on the ticket it arrived on",
        ],
      },
    ],
  },
  {
    id: "oos",
    title: "An item goes out of stock",
    blurb:
      "A size can look available while the width somebody actually needs has been gone for weeks. Width is the whole decision when the shoe has to go over an ankle brace. Every step here happens inside one system, which is rather the point of it.",
    steps: [
      {
        system: "oos",
        label: "Verify stock",
        touches: ["shopify"],
        console: [
          "> stock(variant)",
          "    available        0",
          "    on hand          4",
          "    committed        4",
          "",
          "  note  zero available does not mean zero stock",
          "  ok    truly unfulfillable, not just committed",
        ],
      },
      {
        system: "oos",
        label: "Read the order",
        touches: ["shopify", "gorgias"],
        console: [
          "> load_order(number)",
          "    channel          direct",
          "    affected         line 1 of 2",
          "",
          "  ok  the rest of the order still ships on time",
        ],
      },
      {
        system: "oos",
        label: "Find alternatives",
        touches: ["shopify"],
        console: [
          "> alternatives(variant)",
          "    same width       2 in stock",
          "    same size        1 in stock",
          "    rejected         4, not enough stock to promise",
          "",
          "  note  width is matched before size, never after",
          "  ok    only genuinely available options",
        ],
      },
      {
        system: "oos",
        label: "Draft the reply",
        touches: ["gorgias"],
        console: [
          "> draft_note(ticket)",
          "    shape            apologise once, then offer",
          "    options          2",
          "",
          "  ok  written as an internal note, not as a reply",
        ],
      },
      {
        system: "oos",
        label: "Hold",
        touches: ["gorgias"],
        console: [
          "> release()",
          "    status           waiting",
          "",
          "  HELD  a person reads it before the customer does",
        ],
      },
    ],
  },
  {
    id: "fault",
    title: "A customer reports a fault",
    blurb:
      "The same complaint can end in a replacement, a credit, or a request for photographs. Working out which one, consistently, is the actual job. Deciding it differently each time is how a warranty policy stops meaning anything.",
    steps: [
      {
        system: "faults",
        label: "Classify",
        touches: ["gorgias"],
        console: [
          "> detect_type(ticket)",
          "    reported         sole separating",
          "    age              3 weeks",
          "    photographs      attached",
          "",
          "  ok  a manufacturing fault, inside the window",
        ],
      },
      {
        system: "faults",
        label: "Branch",
        touches: ["shopify"],
        console: [
          "> route(fault)",
          "    same variant     in stock",
          "    credit on file   none",
          "",
          "  decision  replacement, not a credit",
        ],
      },
      {
        system: "exchange",
        label: "Replacement",
        touches: ["shopify", "starshipit"],
        console: [
          "> create_replacement(order, line)",
          "    shipping         free",
          "    tax              exempt",
          "    tagged           replacement",
          "",
          "  note  the tag keeps this out of the sales figures",
          "  ok    order created, label ready",
        ],
      },
      {
        system: "faults",
        label: "Record",
        touches: [],
        console: [
          "> log_fault()",
          "    style            recorded",
          "    size and width   recorded",
          "    fault type       recorded",
          "",
          "  ok  the quality review is built from this",
        ],
      },
      {
        system: "faults",
        label: "Draft and hold",
        touches: ["gorgias"],
        console: [
          "> draft_note(ticket)",
          "    includes         what happens next, and when",
          "",
          "  HELD  a person releases anything a customer sees",
        ],
      },
    ],
  },
];
