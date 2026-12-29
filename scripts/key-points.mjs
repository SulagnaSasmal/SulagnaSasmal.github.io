// Main conclusions that the search can miss, because the page words them differently from the way people ask.
// Each one is indexed next to its source. Use only what the page itself says, and link to the section that says it.
const banking = {
  source: 'Blog',
  title: 'Developer documentation in composable banking: what is working, and why',
  page: 'https://sulagnasasmal.github.io/blog/posts/dev-docs-composable-banking/'
};

const chatbot = {
  source: 'Blog',
  title: 'My chatbot read everything I wrote. It still missed the point.',
  page: 'https://sulagnasasmal.github.io/blog/posts/ask-sulagna-rag-chatbot/'
};

export const KEY_POINTS = [
  {
    source: 'Project list',
    title: 'Portfolio',
    page: 'https://sulagnasasmal.com/portfolio.html',
    heading: 'Her API documentation: samples and examples',
    text: 'These API docs are the best examples of Sulagna\'s API documentation: two API references that she wrote. VaultPay Payment API: a payments REST API covering ACH, wire and instant payments, webhook events and error handling. CaseForge Case Management API: a REST API for an anti-money-laundering platform, with authentication, case lifecycle, bulk operations, webhooks and an error catalogue. Both products are fictional and the data is representative, so anyone can read them without a login.'
  },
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
    ...chatbot,
    heading: 'What went wrong when Sulagna built her chatbot?',
    id: 'the-model-disappeared', // the first of the three: the heading above it has no text of its own
    text: 'Three things went wrong with the Ask Sulagna chat. First, the company hosting the AI model retired it, so every question returned an error; now a second model is waiting. Second, the chat gave a correct answer but cited a page that did not say it. Third, the search found the right post but picked the wrong sections, so the chat missed the answer.'
  },
  {
    ...chatbot,
    heading: 'Why did Sulagna not use a vector database for her chatbot?',
    id: 'the-decisions-that-mattered',
    text: 'Sulagna did not use a vector database for the Ask Sulagna chat because it had fewer than 1,400 passages when she built it. Comparing a question with every passage takes only a few milliseconds. The search model is 7.6 MB and runs inside the chat\'s own code.'
  },
  {
    source: 'AML Compliance Training',
    title: 'Module 4: SAR Filing',
    page: 'https://sulagnasasmal.github.io/aml-compliance-training/module-sar.html', // its sections have no anchors
    heading: 'How many days do banks have to file a SAR?',
    text: 'Banks must file a suspicious activity report (SAR) within 30 calendar days from the date they initially detect a basis for filing. If no suspect is identified, the deadline extends to 60 calendar days.'
  }
];

// Nothing on a post says that it is the newest, so this one is made from the blog feed each time the index is built.
export function newestPost({ title, url, description, date }) {
  const day = date.toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'long', year: 'numeric' });
  return {
    title,
    heading: 'What is Sulagna\'s newest blog post about?',
    url,
    text: `Sulagna's newest, latest and most recent blog post is "${title}", published on ${day}. Her summary of it: ${description}`
  };
}
