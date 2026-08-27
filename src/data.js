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

/**
 * The five systems of record.
 *
 * Each glyph is drawn here rather than fetched. The page loads nothing from
 * the network, and these are original marks depicting what the platform does
 * in this operation. None of them reproduces anyone's trademark.
 */
export const PLATFORMS = [
  {
    id: "shopify",
    name: "Shopify",
    role: "orders, catalogue, inventory",
    does:
      "The system of record. Orders, the catalogue, inventory and the customer. Most of the thirteen read or write here, which also makes it the first place to look when something is wrong.",
    glyph:
      "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 4L19.5 8.2L19.5 15.8L12 20L4.5 15.8L4.5 8.2Z\"/><path d=\"M4.5 8.2L12 12L19.5 8.2M12 12L12 20\"/></g>",
  },
  {
    id: "gorgias",
    name: "Gorgias",
    role: "support tickets",
    does:
      "Every customer conversation, as a ticket. Drafts land here as internal notes rather than replies, which is what makes draft-first an enforceable rule instead of a promise.",
    glyph:
      "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 4H18A2.5 2.5 0 0 1 20.5 6.5V13.5A2.5 2.5 0 0 1 18 16H13L9 20V16H6A2.5 2.5 0 0 1 3.5 13.5V6.5A2.5 2.5 0 0 1 6 4Z\"/><path d=\"M7 8H17M7 11.5H13\"/></g>",
  },
  {
    id: "starshipit",
    name: "Starshipit",
    role: "shipping and labels",
    does:
      "Carrier selection, labels and tracking. An NDIS order picks a different service here than a direct one, because the funding pays for the faster option.",
    glyph:
      "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M2.8 15.6V8.1a1.8 1.8 0 0 1 1.8-1.8h7.9a1.8 1.8 0 0 1 1.8 1.8v1.6h3.4l3.3 4.6v1.4Z\"/><circle cx=\"7.2\" cy=\"17.4\" r=\"1.7\"/><circle cx=\"17.2\" cy=\"17.4\" r=\"1.7\"/></g>",
  },
  {
    id: "formstack",
    name: "Formstack",
    role: "intake forms",
    does:
      "The intake forms NDIS orders arrive through. What comes out is a coordinator typing a description, which is why the first thing the flow does is resolve it to a real variant.",
    glyph:
      "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M9 5.5H7A2.5 2.5 0 0 0 4.5 8V18A2.5 2.5 0 0 0 7 20.5H17A2.5 2.5 0 0 0 19.5 18V8A2.5 2.5 0 0 0 17 5.5H15\"/><rect x=\"9\" y=\"3.2\" width=\"6\" height=\"4.6\" rx=\"1.6\"/><path d=\"M8 12H16M8 15.5H13\"/></g>",
  },
  {
    id: "dialpad",
    name: "Dialpad",
    role: "calls and SMS",
    does:
      "Calls and SMS. Measured for thirty days before anything was built on it, and the measurement changed what got built.",
    glyph:
      "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"4.5\" y=\"4\" width=\"9.5\" height=\"16\" rx=\"2.5\"/><path d=\"M7.2 7.5H11.3\"/><path d=\"M16.86 8.55A3.2 3.2 0 0 1 16.86 13.45\"/><path d=\"M18.66 6.4A6 6 0 0 1 18.66 15.6\"/><circle cx=\"9.25\" cy=\"16.8\" r=\"0.95\" fill=\"currentColor\" stroke=\"none\"/></g>",
  },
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
    trigger: "an emailed document",
    platforms: ["shopify", "gorgias"],
    does: "Reads emailed purchase orders from hospitals and health services and turns them into orders. One reader per customer format, every one of them returning the same normalised shape.",
    decision:
      "A reader per customer, not one parser for all of them. Otherwise every new format adds a branch to a file that six existing customers already depend on.",
  },
  {
    id: "exchange",
    name: "Exchange orders",
    family: "order-ops",
    trigger: "a ticket",
    platforms: ["shopify", "starshipit"],
    does: "Creates the replacement order behind a fault or a wrong fit, with shipping free, tax handled and the original order linked to it.",
    decision:
      "Replacements are tagged at the moment they are created, so they never count as a second sale in any report. Cleaning that up afterwards never actually happens.",
  },
  {
    id: "oos",
    name: "Out of stock handler",
    family: "care",
    trigger: "a ticket",
    platforms: ["shopify", "gorgias"],
    does: "When a line cannot be fulfilled, checks live stock, finds genuinely available alternatives in the right size and width, and drafts the reply on the ticket.",
    decision:
      "It reads on-hand stock rather than the available number. Available can sit at zero while the stock is physically there, committed to an order that is never going to ship.",
  },
  {
    id: "faults",
    name: "Faults workflow",
    family: "care",
    trigger: "a ticket",
    platforms: ["shopify", "gorgias"],
    does: "Works out what kind of fault has been reported and branches to the right outcome: a replacement, a credit, or a request for photographs.",
    decision:
      "One entry point that determines the type, rather than three separate tools somebody has to choose between correctly at nine in the morning.",
  },
  {
    id: "showroom",
    name: "Showroom booking",
    family: "care",
    trigger: "a ticket",
    platforms: ["gorgias"],
    does: "Sends a booking link, takes the slot the customer picks, writes the calendar invite and records the appointment.",
    decision:
      "The customer picks their own time from live availability. Nobody plays email tennis over which Tuesday afternoon works.",
  },
  {
    id: "invoice",
    name: "PDF invoicing",
    family: "care",
    trigger: "a ticket",
    platforms: ["shopify", "gorgias"],
    does: "Finds the order behind a ticket, fetches the invoice PDF, attaches it and replies on the same ticket.",
    decision:
      "It replies on the original ticket rather than opening a new one. A new ticket splits the history, and the next person to pick it up loses the thread.",
  },
  {
    id: "noise-filter",
    name: "Ticket noise filter",
    family: "care",
    trigger: "a ticket",
    platforms: ["gorgias"],
    does: "Classifies incoming tickets and separates the ones that need a person from the ones that only need an answer, before anybody opens the queue.",
    decision:
      "It was calibrated against a month of real tickets before it was allowed to touch anything, because a filter that is confidently wrong is worse than no filter at all.",
  },
  {
    id: "dialpad-sms",
    name: "Missed call texter",
    family: "care",
    trigger: "a missed call",
    platforms: ["dialpad"],
    does: "Texts anyone whose call went unanswered, moving the conversation onto a channel that can actually be worked and measured.",
    decision:
      "Built only after measuring the phone line for thirty days. The measurement changed what got built, because the problem was not how fast calls were answered.",
  },
  {
    id: "ndis",
    name: "NDIS order flow",
    family: "billing",
    trigger: "an intake form",
    platforms: ["formstack", "shopify", "starshipit", "gorgias"],
    does: "Seven steps from the intake form through to the plan manager invoice. Keeps the three parties involved apart and applies the funding rules.",
    decision:
      "Each step carries its own retry key, so a failure resumes where it stopped instead of starting again and invoicing somebody a second time.",
  },
  {
    id: "payment-followup",
    name: "Payment followup",
    family: "billing",
    trigger: "a schedule",
    platforms: ["shopify", "gorgias"],
    does: "Groups outstanding invoices by company and drafts one ticket each, with a table of what is owed and every invoice attached.",
    decision:
      "One ticket per company, not one per invoice. Accounts teams pay in batches, and eleven separate chases from the same supplier reads as harassment.",
  },
  {
    id: "reconciliation",
    name: "Payment reconciliation",
    family: "billing",
    trigger: "a ticket",
    platforms: ["shopify", "gorgias"],
    does: "Reads proof of payment off a ticket, matches it to the right orders, compares the amount and marks them paid.",
    decision:
      "It compares the amount before marking anything. A short payment is a conversation to have, not a tick to apply and forget about.",
  },
  {
    id: "store-credit",
    name: "Store credit",
    family: "billing",
    trigger: "a ticket",
    platforms: ["shopify"],
    does: "Issues credit against the value of a returned or unfulfillable line, valid for three years, and offsets it against a future order.",
    decision:
      "Credit is drawn from the line value as sold, so a discounted purchase does not quietly turn into a full price credit.",
  },
  {
    id: "monthly-report",
    name: "NDIS monthly report",
    family: "reporting",
    trigger: "a schedule",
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
/**
 * What kind of step this is, derived from what it printed rather than stored
 * alongside it. Two fields would eventually disagree; one cannot.
 *
 *   hold      it stopped and waited for a person
 *   decision  it chose between real alternatives and said which it rejected
 *   auto      it did the work
 */
export function gateOf(step) {
  var marker = function (word) {
    return step.console.some(function (l) {
      return l.indexOf("  " + word) === 0;
    });
  };
  if (marker("HELD") || marker("BLOCKED")) return "hold";
  if (marker("decision")) return "decision";
  return "auto";
}

export const SCENARIOS = [
  {
    id: "ndis",
    title: "An NDIS order arrives",
    outcome:
      "The invoice went to the plan manager and the shoes went to the participant, because those two were never allowed to be the same field.",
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
          "  decision  name beats domain, because domains lie",
          "  ok        billing contact resolved",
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
          "  decision  billed as services, not as shipping",
          "  ok        applied by rule, not from memory",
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
    outcome:
      "One line stopped at intake instead of at picking, which is a week earlier and a phone call cheaper.",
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
    outcome:
      "Nothing was promised that was not physically on a shelf, and nothing reached the customer unread.",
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
          "  decision  zero available is not zero stock",
          "  ok        truly unfulfillable, not just committed",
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
          "  decision  width before size, never the other way",
          "  ok        only genuinely available options",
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
    outcome:
      "A replacement, tagged so it never counts as a sale, and a row in the log the quality review is built from.",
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
