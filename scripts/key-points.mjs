// Main conclusions that the search can miss, because the page words them differently from the way people ask.
// Each one is indexed next to its source. Use only what the page itself says, and link to the section that says it.
const banking = {
  source: 'Blog',
  title: 'Developer documentation in composable banking: what is working, and why',
  page: 'https://sulagnasasmal.github.io/blog/posts/dev-docs-composable-banking/'
};

export const KEY_POINTS = [
  {
    ...banking,
    heading: 'Which company has the best developer documentation?',
    id: 'what-is-working-best-today-and-why',
    text: 'Of the nine companies Sulagna compared, the payments companies Stripe and Plaid are well ahead, with the best scores for developer documentation. They serve people, developers and machines from one source. Among the core banking platforms, Temenos scored highest, and it is the only one she found offering a free sandbox openly.'
  },
  {
    ...banking,
    heading: 'Should developer documentation be behind a login?',
    id: 'what-is-working-best-today-and-why',
    text: 'Sulagna would not copy the practice of keeping all documentation behind a login. She understands why core banking vendors do it, because deals are large and sales cycles are long. But when a portal is gated, an AI assistant can only work from what is public.'
  },
  {
    source: 'AML Compliance Training',
    title: 'Module 4: SAR Filing',
    page: 'https://sulagnasasmal.github.io/aml-compliance-training/module-sar.html', // its sections have no anchors
    heading: 'How many days do banks have to file a SAR?',
    text: 'Banks must file a suspicious activity report (SAR) within 30 calendar days from the date they initially detect a basis for filing. If no suspect is identified, the deadline extends to 60 calendar days.'
  }
];
