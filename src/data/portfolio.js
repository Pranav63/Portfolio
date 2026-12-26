// Shown in this order. The first five are on the laptop.
export const PROJECTS = [
  {
    id: 'ishara',
    title: 'Ishara: Sign Language at the Counter',
    subtitle: 'Reads a Deaf visitor’s signs for the staff, captions the reply, and books an interpreter when one is needed',
    description:
      'At a hospital or government counter, the phone turns signs into words the visitor checks before staff see them, and turns what staff say into live captions. For longer visits, an agent reads the appointment message, asks for approval, offers the slot to interpreters, and finds a replacement if one cancels.',
    metrics: ['111 Signs Read', 'English + Arabic Captions', 'Live Demo'],
    caseStudy: {
      evidence: [
        { value: '85.1%', label: 'of sign clips read right, from 8 signers the model never saw' },
        { value: '111', label: 'everyday signs, read inside the browser' },
        { value: '0', label: 'interpreters contacted before the resident approves' },
      ],
      decisions: [
        { title: 'The signer checks every word', rationale: 'About one sign in seven is still misread, so nothing reaches staff until the person signing has seen it and pressed show.' },
        { title: 'Rules decide who is asked', rationale: 'A model can help read a message, but matching is fixed rules: skills, certificate, distance and past reliability. Medical and legal visits need a certified interpreter.' },
        { title: 'Plan for cancellations', rationale: 'Each outcome updates an interpreter’s reliability score, which the next match uses, and a cancellation starts the search for a replacement.' },
      ],
    },
    highlights: ['Publishes its own test results, mistakes included'],
    proofs: [
      { src: '/project-proofs/ishara-home.png', width: 1600, height: 1000, alt: 'Ishara home page: Understood at every counter, above two sculpted hands signing help on bright yellow', caption: 'The home page, with the sign for help' },
      { src: '/project-proofs/ishara-tests.png', width: 1600, height: 1000, alt: 'Ishara test results page: 85.1% of signs read right, 76.5% of messages fully right, 89.2% of simulated visits booked', caption: 'The public test results page' },
    ],
    live: 'https://ishara-tan.vercel.app',
  },
  {
    id: 'mirraya',
    title: 'Mirraya: Virtual Fitting Room, Built With the Mirraya Team',
    subtitle: 'Finds a shopper’s size from one photo and shows the clothes on their own body, inside the online store',
    description:
      'A shopper adds height, weight and one photo on the product page. Mirraya picks the size from the store’s own chart, then shows the garment on that person. The retailer gets a dashboard of the sizes shoppers needed, the ones the store does not make, and the returns.',
    metrics: ['Live on Be Athletica', 'Shopify + Other Stores', 'No Photos on Servers'],
    caseStudy: {
      evidence: [
        { value: '1 photo', label: 'plus height and weight is all a shopper gives' },
        { value: '~10 s', label: 'to see the garment on their own body' },
        { value: '0', label: 'shopper photos kept on the servers' },
      ],
      decisions: [
        { title: 'Size first, picture second', rationale: 'The size comes from the shopper’s measurements and the store’s own chart. The try-on picture is added on top and never changes it.' },
        { title: 'Ask before the photo', rationale: 'Shoppers agree to a short notice first. They can blur their face on the phone, and only the blurred photo leaves it.' },
        { title: 'Turn a bad photo away', rationale: 'A cropped, dark or two-person photo gives a wrong size, so the shopper gets a tip and another try.' },
      ],
    },
    highlights: ['No account and no app: it runs inside the product page'],
    proofs: [
      { src: '/project-proofs/mirraya-home.png', width: 1600, height: 1000, alt: 'Mirraya home page: The fitting room your online store is missing, beside a mirror showing one shopper in different clothes', caption: 'mirraya.ai, where one shopper tries on several garments' },
      { src: '/project-proofs/mirraya-dashboard.png', width: 1600, height: 1000, alt: 'Mirraya retailer dashboard showing which sizes were recommended and how often', caption: 'The retailer dashboard, shown here with the demo store on mirraya.ai' },
    ],
    live: 'https://mirraya.ai',
    liveLabel: 'Visit site',
  },
  {
    id: 'munaqasa',
    title: 'Munaqasa: Tender Assistant',
    subtitle: 'Reads Arabic and English government tenders, and ties every requirement to its clause',
    description:
      'Upload a tender and get each requirement, deadline and mandatory document, with the exact quote and page it came from. From the same reading it scores a go or no-go on weighted factors, prices the bid with its bank guarantees, and drafts the proposal in the order the tender asks for.',
    metrics: ['Arabic + English', 'Quote-checked Citations', 'Go / No-go Scoring'],
    caseStudy: {
      evidence: [
        { value: '87', label: 'requirements found in one federal tender' },
        { value: '12 min', label: 'to read its 70 pages' },
        { value: '7', label: 'weighted factors behind each go or no-go' },
      ],
      decisions: [
        { title: 'Check the quote, not the claim', rationale: 'A requirement is marked verified only when its quote really appears in the clause it points to.' },
        { title: 'Let the team overrule the model', rationale: 'Anyone on the bid team can change a score, correct a row or challenge a finding. A rerun keeps their changes.' },
        { title: 'Leave gaps visible', rationale: 'Where the company documents do not answer a section, the draft leaves a marked gap to fill instead of inventing text.' },
      ],
    },
    highlights: ['Repairs Arabic text that common PDF readers break before the model sees it'],
    proofs: [
      { src: '/project-proofs/munaqasa-home.png', width: 1600, height: 1000, alt: 'Munaqasa home page: Bid on the tenders you can win, beside a tender page and the list of requirements read from it', caption: 'Requirements, each with its page and a matched quote' },
      { src: '/project-proofs/munaqasa-requirements.png', width: 1600, height: 1000, alt: 'A list of tender requirements with category, page number and a check that the quote matches the page', caption: 'Every obligation, in the words it came from' },
    ],
    live: 'https://munaqasa.vercel.app',
  },
  {
    id: 'taiyaar',
    title: 'Taiyaar: Paperwork Checklists',
    subtitle: 'Shows Indians in the UAE which papers are in order, which are missing, and who can finish them',
    description:
      'Pick a situation, such as bringing family over or getting a degree accepted, and answer plain questions about each document. Every item ends as in order, a guide to do it yourself, or a job for a partner team. Reminders arrive before deadlines.',
    metrics: ['4 Situations', 'No Sign-in to Check', 'Versioned Rules'],
    caseStudy: {
      evidence: [
        { value: '4', label: 'situations, from attestation to inheritance' },
        { value: '3', label: 'possible answers for every document' },
        { value: '30, 7, 1', label: 'days before a deadline, a reminder' },
      ],
      decisions: [
        { title: 'Start from the reason, not the form', rationale: 'People arrive with a goal, such as a family visa. Each checklist follows that goal across both countries.' },
        { title: 'Keep the rules out of the code', rationale: 'Requirements live in dated, versioned files, so a change in the law is an edit to a rule and not to the app.' },
        { title: 'Ask for as little as possible', rationale: 'The check is free and needs no account, and the app never stores identity document scans.' },
      ],
    },
    highlights: ['Web app and an iPhone app on the same rules'],
    proofs: [
      { src: '/project-proofs/taiyaar-home.png', width: 1600, height: 1000, alt: 'Taiyaar home page styled as an airport bag tag, with sample documents marked OK, do it yourself, or we do it', caption: 'A checklist that reads like a bag tag' },
      { src: '/project-proofs/taiyaar-checklist.png', width: 1600, height: 1000, alt: 'Taiyaar checklist for bringing family to the UAE, with a tag that fills in as questions are answered', caption: 'The family visa checklist, before the first answer' },
    ],
  },
  {
    id: 'market-report',
    title: 'MarketLens: Daily Market Report',
    subtitle: 'Turns each US trading day into five stocks worth a look, and says what could go wrong',
    description:
      'After every US close it checks the largest American companies against fixed rules, keeps the few that pass, and explains each one in everyday words. A one-screen dashboard shows what to buy, watch or consider selling.',
    metrics: ['173 Companies Checked', 'Updated Each Trading Day', 'No Invented Numbers'],
    caseStudy: {
      evidence: [
        { value: '173', label: 'large US companies checked each day' },
        { value: '5', label: 'picks at most, one per industry' },
        { value: '0', label: 'prices or rankings written by the model' },
      ],
      decisions: [
        { title: 'Rules pick, the model explains', rationale: 'Prices, rankings and verdicts come from market data and fixed rules. The model can only explain a pick, or veto it with a reason.' },
        { title: 'Drop any number it cannot trace', rationale: 'A note that contains a figure missing from the headlines it was given is thrown away.' },
        { title: 'Holdings stay on the device', rationale: 'The shares a visitor adds are kept in their browser and never sent to a server.' },
      ],
    },
    highlights: ['If every model fails, the report still goes out with plain rule-based reasons'],
    proofs: [
      { src: '/project-proofs/marketlens-dashboard.png', width: 1600, height: 1000, alt: 'MarketLens dashboard with the market summary, five stocks to buy now, the next in line and a list of followed stocks', caption: 'One screen, no scrolling' },
      { src: '/project-proofs/marketlens-home.png', width: 1600, height: 1000, alt: 'A globe of company logos under the heading We start with 173', caption: 'Scrolling removes the companies that fail each test' },
    ],
    live: 'https://market-report-rho.vercel.app',
  },
  {
    id: 'trading-agent',
    title: 'Risk-Controlled AI Trading Agent',
    subtitle: 'Turns financial news into paper-trading decisions with human approval',
    description:
      'Reads financial news, confirms the signal with technical indicators, and prepares a paper trade for human approval. Every decision is logged for review.',
    metrics: ['15-min News Cycle', '55% Confidence Gate', 'Paper Trading Only'],
    caseStudy: {
      evidence: [
        { value: '15 min', label: 'news cycle' },
        { value: '5 min', label: 'position checks' },
        { value: '10%', label: 'single-trade cap' },
      ],
      decisions: [
        { title: 'Keep a person in control', rationale: 'A person must approve every trade before it reaches the paper account.' },
        { title: 'Do not trust news alone', rationale: 'Signals must also clear technical checks, reaching 55% combined confidence.' },
        { title: 'Limit damage before chasing returns', rationale: 'Trades are capped at 10% of equity, exposure at 50%, with a $400 kill switch.' },
      ],
    },
    highlights: ['News is collected every 15 minutes and queued in Redis'],
    proofs: [
      { src: '/project-proofs/trading-dashboard.png', width: 1600, height: 1000, alt: 'Local paper-trading dashboard showing live signals, pending approvals, news activity and system health with account amounts hidden', caption: 'Local system run: paper-account amounts hidden'},
      { src: '/project-proofs/trading-signals.png', width: 1600, height: 1000, alt: 'Expanded trading signal showing model reasoning, technical indicator checks, confidence breakdown and a pending manual review', caption: 'Signal reasoning and technical checks' },
    ],
    github: 'https://github.com/Pranav63/trading-quant-ai-agent',
  },
  {
    id: 'rag-eval',
    title: 'Production RAG Evaluation System',
    subtitle: 'Answers questions from research papers and measures answer quality',
    description:
      'A question-answering system over 73 AI research papers: hybrid search, reranking, and a dashboard that tracks answer quality and speed.',
    metrics: ['3.58 / 5 Judge Score', '2,749 ms Avg Query', '12-query Evaluation'],
    caseStudy: {
      evidence: [
        { value: '3.58 / 5', label: 'average judge score' },
        { value: '67%', label: 'of 12 answers scored 4 or 5' },
        { value: '2,749 ms', label: 'average query time, pulled up by three slow queries' },
      ],
      decisions: [
        { title: 'Search by keywords and meaning', rationale: 'Keyword search catches exact technical terms while embeddings find passages with similar meaning.' },
        { title: 'Rerank before answering', rationale: 'Retrieves 20 candidates, then a second model chooses the best three for the final answer.' },
        { title: 'Show quality over time', rationale: 'Every query, response time and judge score is logged, surfacing weak answers and corpus gaps.' },
      ],
    },
    highlights: ['Every query, its time and its judge score is on the dashboard'],
    proofs: [
      { src: '/project-proofs/rag-query.png', width: 3280, height: 1700, alt: 'RAG system query page showing a generated answer and retrieved research papers', caption: 'Query and retrieved evidence' },
      { src: '/project-proofs/rag-evaluation.png', width: 3348, height: 1688, alt: 'RAG evaluation dashboard showing answer quality and latency metrics', caption: 'Evaluation and latency dashboard' },
    ],
    github: 'https://github.com/Pranav63/production-rag-eval',
  },
  {
    id: 'qlora',
    title: 'Arabic-English QLoRA Fine-tuning',
    subtitle: 'Teaches a compact model how Gulf professionals naturally mix Arabic and English',
    description:
      'A fine-tuning pipeline for Qwen2.5-3B that learns the Arabic-English code-switching used in Gulf workplaces: dataset prep, lightweight adapter training tracked in MLflow, and a base-versus-tuned comparison on the same prompts.',
    metrics: ['34.7% Code-switch Ratio', '+584% vs Base', '653 Clean Samples'],
    caseStudy: {
      evidence: [
        { value: '34.7%', label: 'fine-tuned ratio' },
        { value: '5.1%', label: 'base-model ratio' },
        { value: '653', label: 'clean examples' },
      ],
      decisions: [
        { title: 'Use Qwen2.5 as the base model', rationale: 'Its stronger Arabic foundation needs less task-specific data to learn the target style.' },
        { title: 'Train small adapters', rationale: 'QLoRA updates roughly 1% of the model parameters, making training practical on local hardware.' },
        { title: 'Compare the same prompts', rationale: 'Four stored base-versus-fine-tuned outputs make the claimed behaviour change easy to inspect.' },
      ],
    },
    highlights: ['Code-switch ratio rose from 5.1% to 34.7% across four stored prompts'],
    proofs: [
      { src: '/project-proofs/qlora-benchmark.png', width: 2086, height: 925, alt: 'Chart comparing Arabic-English code-switch ratios for the base and fine-tuned Qwen models', caption: 'Base model versus fine-tuned comparison' },
    ],
    github: 'https://github.com/Pranav63/qlora-multilingual-finetuning',
  },
  {
    id: 'mizan',
    title: 'Mizan: Arabic-English Policy Benchmark',
    subtitle: 'Tests whether a policy clause keeps its meaning across English, Arabic and mixed text',
    description:
      'Two models label the same policy clauses as obligations, prohibitions, permissions, definitions or procedures, in English, Modern Standard Arabic and a mix of both. The results sit on a balance that tips by accuracy, answer time or cost, and every one of the 60 clauses can be opened and read in all three languages.',
    metrics: ['60 / 60 Both Models', '307 ms vs 1.21 s Median', '$0.04 Full GPT Run'],
    caseStudy: {
      evidence: [
        { value: '60 / 60', label: 'correct for both models on the starter set' },
        { value: '307 ms', label: 'median answer time for the local model (GPT: 1.21 s)' },
        { value: '$0.04', label: 'estimated GPT cost for all 60 clauses' },
      ],
      decisions: [
        { title: 'Test meaning, not translation', rationale: 'Each clause comes as an English, Arabic and mixed triplet, so the benchmark can check that all three receive the same label.' },
        { title: 'Score the local model without generation', rationale: 'The local model picks a label from option logits with zero generated tokens, so there is no free text to parse.' },
        { title: 'Cap spend before a run starts', rationale: 'A conservative cost estimate is checked against a per-run ceiling before any hosted call is made.' },
      ],
    },
    highlights: ['Both models scored 100% on a synthetic starter set: the next step is a harder, reviewed one'],
    proofs: [
      { src: '/project-proofs/mizan-balance.png', width: 1600, height: 1000, alt: 'Mizan overview: a chrome balance holding a green ball for the local model and a copper ball for GPT, level at 100% accuracy each, beside response time, cost and language agreement', caption: 'The live run on the balance. SemIf is the local model' },
      { src: '/project-proofs/mizan-times.png', width: 1600, height: 1000, alt: 'Mizan response times with one dot per answer: half of the local answers arrive within 307 ms, half of the GPT answers within 1.21 s', caption: 'One dot for every answer in the live run' },
    ],
    live: 'https://mizan-benchmark.vercel.app',
    github: 'https://github.com/Pranav63/mizan',
  },
  {
    id: 'memory-lab',
    title: 'Research Memory Lab',
    subtitle: 'A research workspace that keeps cited evidence, reviewed findings and their history',
    description:
      'Papers and notes sit on a desk as real pages. Ask a question and the cited ones lift out, each opening at the exact passage. You can turn sources into study material, record a verdict on each claim, and keep findings in a graph memory. An experiment bench compares no context, sources, and sources plus memory.',
    metrics: ['Hybrid Retrieval', 'Graph Memory', '3-condition Experiments'],
    caseStudy: {
      evidence: [
        { value: '3', label: 'context conditions compared per question' },
        { value: '6 × 600', label: 'snippet budget, same for both retrieval conditions' },
        { value: 'Local or hosted', label: 'generation, same evidence' },
      ],
      decisions: [
        { title: 'Combine keyword and meaning search', rationale: 'SQLite FTS5 and local embeddings are ranked separately and merged with reciprocal rank fusion.' },
        { title: 'A person decides what is remembered', rationale: 'Only a claim whose latest human verdict is "supported" can become a finding, and revised findings keep their earlier versions.' },
        { title: 'Make the comparison fair', rationale: 'Both retrieval conditions get the same snippet budget, and exports keep context, prompt and model hashes so a run can be inspected later.' },
      ],
    },
    highlights: ['A citation opens the source at the passage it came from'],
    proofs: [
      { src: '/project-proofs/memory-lab-desk.png', width: 1600, height: 1000, alt: 'Research Memory Lab workspace: a question box above a desk where the first pages of the saved papers are fanned out', caption: 'The library is a desk of real first pages' },
      { src: '/project-proofs/memory-lab-evidence.png', width: 1600, height: 1000, alt: 'Research Memory Lab showing passages found for a question, with the four cited papers lifted out and marked with yellow flags', caption: 'Cited papers lift out with a flag on the page' },
      { src: '/project-proofs/memory-lab-experiments.png', width: 1600, height: 1000, alt: 'Research Memory Lab experiment comparing no context, sources only, and sources plus memory for one question', caption: 'One question under three conditions' },
    ],
    live: 'https://research-memory-lab.vercel.app',
    github: 'https://github.com/Pranav63/memory-lab',
  },
];

export const EXPERIENCE = [
  {
    title: 'Applied AI Scientist',
    company: 'Inception42 · a G42 company',
    period: 'Jul 2026 - Present',
    location: 'Abu Dhabi, UAE',
    achievements: [
      'Machine-Readable Government: turning uploaded government policy into machine-readable artifacts that drive evidence-backed, reviewable case workflows',
      'Bilingual PDF-to-markdown and policy-graph processing with governed extraction review, versioned provenance and controlled publication',
      'Eval Workbench: approved ground-truth suites, repeated-run stability measurement and exact-version release gates before anything ships',
      'Agentic case processing on FastAPI, PostgreSQL and AKS, with row-level security and immutable run fencing',
    ],
    tags: ['Applied AI', 'Agentic Systems', 'Evaluation', 'Governance', 'Azure / AKS'],
  },
  {
    title: 'Senior ML Engineer',
    company: 'Hewlett Packard Enterprise',
    period: 'Aug 2024 - Jul 2026',
    location: 'Singapore',
    achievements: [
      'Text-to-SQL platform: 85% accuracy, 2,000+ queries/week across 7 business units',
      'K8s Watcher agentic system: 70% MTTR reduction, 50+ incidents/week',
      'Document Planning Hub: LangGraph multi-agent, 5,000+ users, 80% error reduction',
      'OneAI platform standards across 8 teams: deployment failures down 60%',
    ],
    tags: ['LangGraph', 'GPT-4o', 'Azure OpenAI', 'Kubernetes', 'FastAPI'],
  },
  {
    title: 'Data Scientist',
    company: 'Micron Technology',
    period: 'Jan 2022 - Aug 2024',
    location: 'Singapore',
    achievements: [
      'PPO RL wafer scheduling: $10M annual revenue impact, 0.5% production increase',
      'Predictive maintenance pipeline: 30% downtime reduction across 70-machine cluster',
      'LLM fine-tuned on 10K internal docs: 80% first-contact resolution, BLEU 0.82',
    ],
    tags: ['PPO', 'Ray RLlib', 'PyTorch', 'GCP', 'Docker'],
  },
  {
    title: 'Data Scientist',
    company: 'Dentsu International',
    period: 'Aug 2020 - Jan 2022',
    location: 'Singapore',
    achievements: [
      'ROAS prediction models: 50% faster post-campaign analysis, 20% cost reduction',
      'Customer propensity model: 85% validation accuracy, deployed to live campaigns',
      'Data catalog on Azure AKS: ingesting 10,000+ datasets for enterprise governance',
    ],
    tags: ['Python', 'SQL', 'Tableau', 'Azure', 'Terraform'],
  },
];

// Intrinsic dimensions reserve each logo's box before it loads; `optical` evens
// out their visual weight, since the files carry different amounts of padding.
export const COMPANY_LOGOS = {
  'Inception42 · a G42 company': { src: '/logos/inception.svg', alt: 'Inception42', width: 6108, height: 1205, optical: '22px' },
  'Hewlett Packard Enterprise': { src: '/logos/hpe.svg', alt: 'Hewlett Packard Enterprise', width: 241, height: 42, optical: '30px' },
  'Micron Technology': { src: '/logos/micron.svg', alt: 'Micron Technology', width: 216, height: 46, optical: '32px' },
  'Dentsu International': { src: '/logos/dentsu.png', alt: 'dentsu', width: 1080, height: 231, optical: '23px' },
};

// The one source of truth for capabilities. Skills.jsx renders the headline
// groups from CAPABILITIES; this longer list backs the résumé.
export const CAPABILITIES = [
  ['Applied AI', 'Agentic systems, RAG, fine-tuning, tool use and prompt design'],
  ['Evaluation', 'LLM-as-judge, RAGAS, retrieval quality, release regression and MLflow'],
  ['Engineering', 'Python, FastAPI, PostgreSQL, Redis, Docker and Kubernetes'],
  ['Platforms', 'Azure AI Foundry, AKS, GCP, AWS, Qdrant, KServe and production monitoring'],
];

export const SKILLS = {
  'Applied AI & Agents': ['OpenAI Agents SDK', 'LangGraph', 'LangChain', 'Multi-agent orchestration', 'RAG', 'GPT-4o', 'LangSmith'],
  'Evaluation & Governance': ['LLM-as-judge', 'RAGAS', 'Release regression', 'Prompt-safety controls', 'Human-in-the-loop', 'MLflow'],
  'ML & Modeling': ['PPO', 'Ray RLlib', 'QLoRA / PEFT', 'PyTorch', 'TensorFlow', 'Hugging Face', 'XGBoost', 'SHAP / LIME'],
  'Cloud & Infrastructure': ['Azure AI Foundry', 'Azure OpenAI', 'AKS', 'Kubernetes', 'Docker', 'Terraform', 'AWS', 'GCP', 'Entra ID'],
  'MLOps & Backend': ['FastAPI', 'PostgreSQL', 'Row-level security', 'KServe', 'Prometheus', 'Grafana', 'GitHub Actions', 'Azure DevOps'],
  'Data & Interfaces': ['PostgreSQL / pgvector', 'Qdrant', 'Redis', 'Snowflake', 'Airflow', 'SQL', 'React', 'TypeScript'],
};

export const EDUCATION = [
  {
    degree: 'MSc IT in Business, Artificial Intelligence',
    school: 'Singapore Management University',
    period: 'Jan 2019 - May 2020',
  },
  {
    degree: 'BTech Computer Science',
    school: 'University of Petroleum and Energy Studies, India',
    period: 'Aug 2014 - Apr 2018',
  },
];

export const SOCIAL = [
  { label: 'GitHub',   href: 'https://github.com/Pranav63',                  icon: 'github'   },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/pranavarora63/',   icon: 'linkedin' },
  { label: 'Email',    href: 'mailto:pranav2vis@gmail.com',                  icon: 'mail'     },
];
