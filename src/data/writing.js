// Newest first. The home page shows the first four.
export const ARTICLES = [
  {
    slug: 'check-the-quote-not-the-model',
    category: 'Document AI',
    title: 'Check the quote, not the model',
    summary: 'Asking a model whether it is right gets you another opinion. Searching the page for its quote gets you a fact.',
    readTime: '3 min read',
    project: 'munaqasa',
    sections: [
      { title: 'A missed clause costs the bid', paragraphs: [
        'Munaqasa reads government tenders and lists what a bidder must do. On one 70-page federal tender it found 87 requirements in 12 minutes. That sounds good until you ask the question a bid manager asks first: which of these did it make up?',
        'I did not want a confidence score from the model that wrote the list. A model that invents a requirement will rate the invention highly too.',
      ] },
      { title: 'Make every claim searchable', paragraphs: [
        'So each requirement has to carry a word-for-word quote and the page it came from. Then ordinary code looks for the quote on that page. It ignores spacing, quotation marks and capital letters, because PDF text loses those anyway. Everything else has to match.',
        'If the quote sits on a different page, the page number is corrected. If it is nowhere in the tender, the row is marked as not verified and the closest passage is shown beside it, so a person can compare the two in seconds.',
      ] },
      { title: 'Arabic broke it first', paragraphs: [
        'Many Arabic PDFs store letters by the shape they take on the page, not as plain letters. The text looks right and matches nothing. Before any model sees a page, those shapes are turned back into ordinary letters. Without that step, true quotes would fail the check and the check would be blamed on the model.',
      ] },
      { title: 'What it still cannot tell me', paragraphs: [
        'A matched quote proves that a sentence exists. It does not prove that I found every sentence that matters. A list can be fully verified and still be missing the one certificate that loses the bid.',
        'Measuring that needs tenders labelled by hand, and that is the next piece of work. Until then the product says "verified" about a row and never about the list.',
      ] },
    ],
  },
  {
    slug: 'what-to-do-with-85-percent',
    category: 'Accessibility',
    title: 'What to do with a model that is right 85% of the time',
    summary: 'I could not make the sign reader perfect, so I changed who gets to see its mistakes.',
    readTime: '3 min read',
    project: 'ishara',
    sections: [
      { title: 'The number, and who it is about', paragraphs: [
        'Ishara reads signs through a phone camera so that a Deaf visitor can talk to staff at a counter. On 2,392 clips from eight signers the model had never seen, it reads 85.1% correctly.',
        'Testing on new people matters more than the number. If clips of the same person appear in training and in testing, the model can learn that person, and the score says little about the next one who walks in.',
      ] },
      { title: 'An average hides the bad signs', paragraphs: [
        '"No" and "home" were read right every time. "Child" and "grandmother" were right 55% of the time. A visitor does not meet the average. They meet the one sign they need.',
        'I removed eleven signs that the model read right less than 70% of the time during training. Fewer signs that work are more useful than a longer list that sometimes lies. A few that passed that bar still dropped below it with new signers, and the public results page shows them.',
      ] },
      { title: 'Move the mistake to the right person', paragraphs: [
        'About one sign in seven is still wrong. If the phone spoke each word aloud, staff would hear the mistakes and the signer might never know. So the words go to the signer first. They read them, fix them, and only then turn the phone around.',
        'The same model is unsafe in one design and useful in the other. That was the largest improvement I made, and it was not in the training code.',
      ] },
      { title: 'What is missing', paragraphs: [
        'The clips are American Sign Language, because there is no comparable public set for Emirati Sign Language. Nobody who is Deaf has tested it yet. Both of those matter more than the next point of accuracy.',
      ] },
    ],
  },
  {
    slug: 'the-model-writes-the-words',
    category: 'Automated reporting',
    title: 'The model writes the words. Rules write the numbers.',
    summary: 'How a daily stock report uses a language model without letting it near a price.',
    readTime: '2 min read',
    project: 'market-report',
    sections: [
      { title: 'Two jobs that look like one', paragraphs: [
        'MarketLens publishes a short market report after every US trading day. Choosing a stock and explaining a stock feel like one task, and a language model will happily do both. It will also hand you a price target it has never seen.',
        'So I split them. Fixed rules choose: the price trend, the distance from the yearly high, how much the stock swings, and the room analysts see for it to grow. The model gets the result and a set of headlines, and writes a short note.',
      ] },
      { title: 'A rule simple enough to trust', paragraphs: [
        'If a note contains a figure that is not in the headlines it was given, the note is thrown away. No second model judges it. The check is a comparison, so it costs nothing and I can explain it to anyone.',
        'The model has one power over the picks. It can veto one, with a reason, when the news shows something the rules cannot see, such as a buyout. It can never add one.',
      ] },
      { title: 'Plan for the day it does not answer', paragraphs: [
        'Several models are tried in turn. If all of them fail, the report still goes out with plain reasons written by the rules. Because the model never held a number, losing it costs some style and nothing else.',
      ] },
      { title: 'What it does not prove', paragraphs: [
        'None of this says that the picks are good. The public record started on 24 December 2026, and a few weeks of any market prove nothing. The design makes the report honest. Only time can make it right.',
      ] },
    ],
  },
  {
    slug: 'human-approval-is-a-product-feature',
    category: 'Agentic systems',
    title: 'Human approval is a product feature',
    summary: 'What a reviewer needs to see between a model-generated signal and an action.',
    readTime: '2 min read',
    project: 'trading-agent',
    source: 'https://github.com/Pranav63/trading-quant-ai-agent',
    sections: [
      { title: 'A signal is a proposal', paragraphs: [
        'The trading-agent prototype reads financial news, produces a signal, applies technical checks, and prepares a paper trade for review. The most important product boundary is between proposing the trade and approving it. Model output does not remove the need for that boundary.',
        'This is a paper-trading experiment, not evidence of investment returns. Its value as an engineering project is the opportunity to make each step visible and to design the transition from recommendation to action deliberately.',
      ] },
      { title: 'Make the review possible', paragraphs: [
        'An approval button is only useful if the person beside it can understand the proposal. The saved dashboard screenshots expose model reasoning, technical checks, confidence information, and the pending review state. The reviewer should not have to reconstruct the recommendation from several unrelated screens.',
        'I would evaluate that interface by asking someone to explain why a signal was proposed, which checks it passed, and what would happen if approved. If they cannot answer those questions from the interface, the system has moved the burden to the human without supporting the decision.',
      ] },
      { title: 'Controls need their own evidence', paragraphs: [
        'Risk limits and a kill switch express operating constraints. Their presence is not a performance result. The next evaluation should record when controls reject a proposal, why it was rejected, and whether repeated approval attempts can produce duplicate actions.',
        'A repeatable paper-trading report and backtests are still needed before assessing signal quality. I would include rejected and expired proposals in that report rather than only successful executions. Otherwise the record leaves out the decisions where the controls mattered most.',
      ] },
      { title: 'The lesson', paragraphs: [
        'Treat approval as an interface and a state transition that deserves design attention. A useful agent gives a person the context to disagree with it and leaves a record that makes the action understandable later.',
      ] },
    ],
  },
  {
    slug: 'measuring-code-switching-without-overclaiming',
    category: 'Multilingual fine-tuning',
    title: 'More English terms do not prove a better answer',
    summary: 'What changed in four Arabic-English model comparisons, and what the metric leaves unanswered.',
    readTime: '3 min read',
    project: 'qlora',
    source: 'https://github.com/Pranav63/qlora-multilingual-finetuning/blob/main/eval/benchmark.py',
    sections: [
      { title: 'Define the behavior first', paragraphs: [
        'The QLoRA experiment targets Arabic-English code-switching: Arabic sentences that retain English technical terms. The question is whether adapter training changes that register, not whether it makes the model better at every task.',
        'Four saved prompts cover supply chains, machine learning, data preparation, and overfitting. The case study lets you inspect both outputs for each prompt. Keeping the examples visible makes it possible to challenge the metric rather than relying on a chart alone.',
      ] },
      { title: 'What the benchmark actually counts', paragraphs: [
        'The benchmark splits each response on whitespace. It counts words containing two or more consecutive Latin letters and divides by the total word count. It then averages the ratios across the four prompts. By that rule, the reported average rises from 5.1% in the base model to 34.7% in the fine-tuned model.',
        'The interactive viewer uses the same rule to highlight terms and calculate each response percentage. This is a reproducible description of English-term usage. It is not a language-identification system, a measure of naturalness, or a test of factual accuracy.',
      ] },
      { title: 'Read the text beside the number', paragraphs: [
        'The saved fine-tuned responses use more English terminology, which is consistent with the intended register change. But more terminology can also make a sentence cumbersome. The samples include incomplete endings and content that still needs review. Those details remain visible in the viewer rather than being edited out.',
        'Four prompts cannot establish that the behavior generalizes to unfamiliar domains or that a Gulf professional would prefer the answer. A model can move the percentage in the desired direction while failing to follow an instruction or producing an inaccurate explanation.',
      ] },
      { title: 'The next evaluation', paragraphs: [
        'I would create a held-out set and ask reviewers to assess naturalness, correctness, instruction following, and completeness separately. Domain coverage and generation settings should be recorded alongside the responses. The code-switch ratio can remain one diagnostic signal, but it should not carry the whole quality claim.',
      ] },
    ],
  },
  {
    slug: 'what-ten-rag-queries-can-tell-you',
    category: 'RAG evaluation',
    title: 'What twelve RAG queries can and cannot tell you',
    summary: 'Reading a small evaluation without turning an average score into a claim of production readiness.',
    readTime: '3 min read',
    project: 'rag-eval',
    source: 'https://github.com/Pranav63/production-rag-eval',
    sections: [
      { title: 'Start with the question behind the score', paragraphs: [
        'My RAG project reports an average judge score of 3.58 out of 5 across twelve queries. Eight answers scored four or five, and three scored one. Those numbers describe a small run; they do not establish how the system performs across the questions a future user might ask.',
        'The useful question is what the run helps diagnose. The system searches a corpus of 73 research papers, reranks retrieved candidates, and logs the answer, latency, and judge score. Keeping those pieces together makes an answer something I can investigate rather than simply accept.',
      ] },
      { title: 'Separate missing evidence from a weak answer', paragraphs: [
        'The repository reports low scores for questions on topics underrepresented in the corpus. That points to a coverage problem worth inspecting. A low final score alone cannot tell me whether to add documents, change retrieval, adjust chunking, or revise generation.',
        'For the next evaluation, I would record whether the corpus contains an answer, whether retrieval finds it, and whether the final response uses it correctly. An answer can fail at any of those boundaries. A single aggregate score hides that distinction.',
      ] },
      { title: 'Make the result reproducible', paragraphs: [
        'The next useful artifact is a versioned set of per-query records: question, expected evidence, retrieved passages, response, judge reasoning, and latency. It should travel with the corpus version, judge rubric, and model settings. For now the numbers come from the project’s dashboard, because the raw twelve-query results are not yet committed.',
        'I would then expand the set with answerable, unanswerable, and ambiguous questions and add human review. The average of 2,749 ms shows why one number is not enough: nine queries finished in under 1.5 seconds and three took more than 8. Those three need an explanation before any of it becomes an operating target.',
      ] },
      { title: 'The lesson', paragraphs: [
        'A small evaluation is valuable when it identifies the next experiment. For this project, the next step is a better evidence trail and broader coverage. The dashboard becomes more useful when a reader can move from a number to the exact run that produced it.',
      ] },
    ],
  },
];
