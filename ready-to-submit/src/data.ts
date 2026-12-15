/**
 * Questions and rules – based on the Replication Research author guidelines
 * (https://replicationresearch.org/about/submissions/).
 *
 * Verdicts:
 *   ok    – fine as it is
 *   later – required, but quick to add before submitting (statements, sections …)
 *   must  – hard requirement: fix before submitting
 *   ask   – unclear fit: send a pre-submission inquiry
 *   out   – out of scope (ends the check)
 */
export type Verdict = 'ok' | 'later' | 'must' | 'ask' | 'out';
export type Kind = 'rep' | 'repro' | 'review' | 'meta' | 'methods';

export interface Option {
  label: string;
  sub?: string;
  verdict: Verdict;
  /** what to do – shown after picking and in the final feedback */
  fb?: string;
  kind?: Kind;
  /** optional link for the result screen (e.g. partner journal) */
  link?: { href: string; text: string };
  /** badges this answer qualifies for */
  badges?: BadgeId[];
}

export type BadgeId = 'data' | 'materials' | 'code' | 'prereg' | 'reprocert' | 'openreview';
export const BADGES: Record<BadgeId, { img: string; name: string; how: string }> = {
  data: { img: './badges/opendata.png', name: 'Open Data', how: 'Data in a trusted repository' },
  materials: { img: './badges/openmaterial.png', name: 'Open Materials', how: 'Materials in a trusted repository' },
  code: { img: './badges/opencode.png', name: 'Open Code', how: 'Code in a trusted repository' },
  prereg: { img: './badges/preregistered.png', name: 'Preregistered', how: 'Preregistration linked, deviations explained' },
  reprocert: {
    img: './badges/reprocert.svg',
    name: 'Reproducibility Certified',
    how: 'Needs open code and step-by-step instructions',
  },
  openreview: { img: './badges/openreview.svg', name: 'Open Review', how: 'Every R2 article: the reviews are published' },
};
/** badges authors apply for in the cover letter */
export const AUTHOR_BADGES: BadgeId[] = ['data', 'materials', 'code', 'prereg'];

export interface MultiItem {
  id: string;
  label: string;
  fb: string;
  when?: (k: Kind | undefined) => boolean;
}

export interface Question {
  id: string;
  /** short label for the checklist */
  topic: string;
  q: string;
  hint?: string;
  when?: (k: Kind | undefined) => boolean;
  options?: Option[];
  multi?: MultiItem[];
}

const empirical = (k?: Kind) => k === 'rep' || k === 'repro' || k === 'review' || k === 'meta';
/** studies with their own design: preregistration applies */
const ownDesign = (k?: Kind) => k === 'rep' || k === 'repro' || k === 'meta';
const study = (k?: Kind) => k === 'rep' || k === 'repro';

export const URLS = {
  submissions: 'https://replicationresearch.org/about/submissions/',
  inquiry: 'https://docs.google.com/forms/d/e/1FAIpQLScktynmACLlyYc7Ezp1dmcEWoyvr02Xy2D59F8o3JZyhCCaGw/viewform',
  portal: 'https://ejournals.uni-muenster.de/replicationresearch/submission/wizard',
  contact: 'contact@replicationresearch.org',
  jcre: 'https://jcr-econ.org',
  partners: 'https://forrt.org/rjf/',
  handbook: 'https://forrt.org/replication_handbook',
  home: 'https://replicationresearch.org/',
};

export const QUESTIONS: Question[] = [
  {
    id: 'kind',
    topic: 'Article type',
    q: 'What are you planning to submit?',
    options: [
      { label: 'A replication', sub: 'New data on a published finding', verdict: 'ok', kind: 'rep' },
      { label: 'A reproduction', sub: 'Re-analysing the original data', verdict: 'ok', kind: 'repro' },
      {
        label: 'A review or meta-analysis',
        sub: 'Synthesising replications',
        verdict: 'ok',
        kind: 'review',
        fb: 'Meta-analyse the original effects alongside the replications.',
      },
      {
        label: 'An original study about replication',
        sub: 'e.g. metascience, a survey on replication practice',
        verdict: 'ok',
        kind: 'meta',
      },
      {
        label: 'A methods, perspective or tutorial piece',
        sub: 'Non-empirical, about repeating research',
        verdict: 'ok',
        kind: 'methods',
      },
      {
        label: 'Something else',
        sub: 'Not about repeating research',
        verdict: 'out',
        fb: 'R2 publishes work about repeating research: replications, reproductions, and original or conceptual work on repeatability. Without that focus it isn’t a fit.',
      },
    ],
  },
  {
    id: 'field',
    topic: 'Field',
    q: 'Which field is it from?',
    options: [
      { label: 'Psychology or another behavioural or social science', verdict: 'ok' },
      {
        label: 'Medicine, neuroscience, linguistics, education …',
        sub: 'also politics, management, marketing, geoscience, philosophy, digital humanities',
        verdict: 'ok',
      },
      {
        label: 'Economics',
        verdict: 'out',
        fb: 'Economics replications go to our partner journal JCRE:',
        link: { href: URLS.jcre, text: 'Go to JCRE' },
      },
      {
        label: 'Something else',
        verdict: 'ask',
        fb: 'Your field may not be covered yet. Ask the editors before writing it up.',
      },
    ],
  },
  {
    id: 'reach',
    topic: 'Relevance',
    q: 'Does it matter beyond your own research area?',
    when: (k) => k === 'methods',
    options: [
      { label: 'Yes, for at least two research areas', verdict: 'ok' },
      {
        label: 'Mostly for my own field',
        verdict: 'ask',
        fb: 'Methods pieces should be relevant for at least two research areas. Check the fit with the editors.',
      },
    ],
  },
  {
    id: 'target',
    topic: 'Original study',
    q: 'Has the original study been published?',
    when: study,
    options: [
      { label: 'Yes', sub: 'Journal article or book', verdict: 'ok' },
      {
        label: 'As a preprint, thesis or report',
        verdict: 'ask',
        fb: 'Unpublished originals are a grey zone. Send a pre-submission inquiry.',
      },
      {
        label: 'No',
        verdict: 'out',
        fb: 'R2 needs a published original study to replicate or reproduce.',
      },
    ],
  },
  {
    id: 'mix',
    topic: 'Study mix',
    q: 'Does the manuscript also report new original studies?',
    when: (k) => k === 'rep',
    options: [
      { label: 'No, only replications', verdict: 'ok' },
      {
        label: 'Yes, original and replication studies together',
        verdict: 'ask',
        fb: 'Original and replication studies in one manuscript: send a pre-submission inquiry so the editors can advise.',
      },
    ],
  },
  {
    id: 'adds',
    topic: 'Added value',
    q: 'What does your reproduction add?',
    when: (k) => k === 'repro',
    options: [
      { label: 'Robustness, multiverse or generalisability checks', verdict: 'ok' },
      {
        label: 'We re-ran the code and got the same numbers',
        verdict: 'must',
        fb: 'Pure numerical reproductions aren’t accepted. Extend the analyses, e.g. robustness or generalisability checks.',
      },
    ],
  },
  {
    id: 'own',
    topic: 'Independence',
    q: 'Are you an author of the original article?',
    when: (k) => k === 'repro',
    options: [
      { label: 'No', verdict: 'ok' },
      {
        label: 'Yes',
        verdict: 'out',
        fb: 'Reproductions with authors who overlap with the original article aren’t accepted.',
      },
    ],
  },
  {
    id: 'preprint',
    topic: 'Preprint',
    q: 'Is the manuscript on a preprint server, with a DOI?',
    options: [
      { label: 'Yes', sub: 'PsyArXiv, OSF Preprints, arXiv, Zenodo, SSRN …', verdict: 'ok' },
      {
        label: 'Not yet',
        verdict: 'must',
        fb: 'Post a preprint with a DOI first. It’s required and takes minutes.',
      },
    ],
  },
  {
    id: 'open',
    topic: 'Data, materials, code',
    q: 'Where are your data, materials and code?',
    when: empirical,
    options: [
      {
        label: 'In a trusted repository',
        sub: 'OSF, Zenodo, ResearchBox … linked in the manuscript',
        verdict: 'ok',
        badges: ['data', 'materials', 'code'],
      },
      {
        label: 'Data only on request – for ethical or legal reasons',
        sub: 'e.g. privacy, consent, licences · materials and code are open',
        verdict: 'later',
        badges: ['materials', 'code'],
        fb: 'That can be fine. Justify it in a Closed Data Statement: why the data can’t be public and how others – or at least the journal – can access them. Unsure? Send a pre-submission inquiry.',
      },
      {
        label: 'Partly online, partly on my laptop',
        verdict: 'must',
        fb: 'Deposit data, materials and code in a trusted repository and link them in the manuscript.',
      },
      {
        label: 'Available on request',
        sub: 'no particular reason',
        verdict: 'must',
        fb: '“On request” without an ethical or legal reason isn’t enough. Deposit everything in a trusted repository.',
      },
    ],
  },
  {
    id: 'repro',
    topic: 'Reproducibility',
    q: 'Could a stranger reproduce your results from your files?',
    when: empirical,
    options: [
      { label: 'Yes', sub: 'A README walks through every step', verdict: 'ok' },
      {
        label: 'The code is there, but no instructions',
        verdict: 'must',
        fb: 'Add simple step-by-step instructions to reproduce all results, linked in the manuscript.',
      },
      {
        label: 'Only with my help',
        verdict: 'must',
        fb: 'Make it self-explanatory: clean code plus a README that reproduces every number.',
      },
    ],
  },
  {
    id: 'prereg',
    topic: 'Preregistration',
    q: 'Was the study preregistered?',
    when: ownDesign,
    options: [
      { label: 'Yes', sub: 'Link in the manuscript, deviations explained', verdict: 'ok', badges: ['prereg'] },
      {
        label: 'Yes, but deviations aren’t described yet',
        verdict: 'must',
        fb: 'Disclose every deviation from the preregistration: what changed, why, and how it affects the results.',
      },
      { label: 'No, and the manuscript says so', verdict: 'ok' },
      {
        label: 'No, and it isn’t mentioned',
        verdict: 'must',
        fb: 'State clearly that the study wasn’t preregistered.',
      },
    ],
  },
  {
    id: 'success',
    topic: 'Replication success',
    q: 'Do you say whether the replication worked?',
    when: (k) => k === 'rep',
    options: [
      { label: 'Yes, both ways', sub: 'Our own judgement and a criterion-based assessment', verdict: 'ok' },
      {
        label: 'Only one of the two',
        verdict: 'later',
        fb: 'Give both your own assessment and a guideline-based assessment of replication success.',
      },
      {
        label: 'Not yet',
        verdict: 'later',
        fb: 'Add your own assessment and a guideline-based assessment of replication success.',
      },
    ],
  },
  {
    id: 'statements',
    topic: 'Statements',
    q: 'What’s already in the manuscript?',
    hint: 'Tap everything that’s there.',
    multi: [
      { id: 'coi', label: 'Conflicts of interest & funding', fb: 'Add conflict-of-interest and funding statements.' },
      { id: 'ai', label: 'AI use statement', fb: 'Add an AI use statement: model and version, or “No AI was used for this work.”' },
      { id: 'credit', label: 'CRediT author contributions', fb: 'Add author contributions using CRediT.' },
      {
        id: 'orig',
        label: 'Connection to the original authors',
        fb: 'Explain any connection to the original authors.',
        when: study,
      },
      {
        id: 'sir',
        label: 'Social Impact & Responsibility section',
        fb: 'Add a “Social Impact & Responsibility” subsection to the main text.',
      },
      {
        id: 'w21',
        label: '21-word solution & file-drawer statement',
        fb: 'Add the 21-word solution and a file-drawer statement.',
        when: empirical,
      },
      { id: 'ethics', label: 'Ethics statement, if needed', fb: 'Add the ethics (IRB) statement, if applicable.', when: empirical },
    ],
  },
];

export type Answer = number | string[];
export type Answers = Record<string, Answer>;

export const kindOf = (a: Answers): Kind | undefined => {
  const i = a.kind;
  return typeof i === 'number' ? QUESTIONS[0].options![i].kind : undefined;
};

export const visibleQuestions = (a: Answers) => {
  const k = kindOf(a);
  return QUESTIONS.filter((q) => !q.when || q.when(k));
};

export const multiItems = (q: Question, k: Kind | undefined) => (q.multi ?? []).filter((m) => !m.when || m.when(k));

/** verdict for one answered question */
export const verdictOf = (q: Question, a: Answer | undefined, k: Kind | undefined): Verdict | undefined => {
  if (a === undefined) return undefined;
  if (q.options && typeof a === 'number') return q.options[a].verdict;
  if (q.multi && Array.isArray(a)) return multiItems(q, k).every((m) => a.includes(m.id)) ? 'ok' : 'later';
  return undefined;
};

/** author badges the answers qualify for */
export const badgesOf = (a: Answers): BadgeId[] => {
  const out = new Set<BadgeId>();
  for (const q of visibleQuestions(a)) {
    const i = a[q.id];
    if (q.options && typeof i === 'number') q.options[i].badges?.forEach((b) => out.add(b));
  }
  return AUTHOR_BADGES.filter((b) => out.has(b));
};

/** open code + working instructions: R2 can certify reproducibility */
export const reproEligible = (a: Answers) => badgesOf(a).includes('code') && a.repro === 0;

export type Decision = 'ready' | 'notready' | 'inquiry' | 'out';

export interface Item {
  topic: string;
  text: string;
  link?: { href: string; text: string; inline?: string };
}

/** every hint that suggests an inquiry links straight to the form */
const INQUIRY_LINK = { href: URLS.inquiry, text: 'Pre-submission inquiry form', inline: 'Open the inquiry form →' };
const withLink = (it: Item): Item =>
  !it.link && /pre-submission inquiry|ask the editors|check the fit/i.test(it.text) ? { ...it, link: INQUIRY_LINK } : it;

export interface Result {
  decision: Decision;
  out: Item[];
  ask: Item[];
  must: Item[];
  later: Item[];
  good: string[];
  kind?: Kind;
}

export function evaluate(a: Answers): Result {
  const k = kindOf(a);
  const r: Result = { decision: 'ready', out: [], ask: [], must: [], later: [], good: [], kind: k };
  for (const q of visibleQuestions(a)) {
    const ans = a[q.id];
    if (ans === undefined) continue;
    if (q.options && typeof ans === 'number') {
      const o = q.options[ans];
      if (o.verdict === 'ok') {
        r.good.push(q.topic);
        if (o.fb) r.later.push(withLink({ topic: q.topic, text: o.fb }));
      } else r[o.verdict].push(withLink({ topic: q.topic, text: o.fb ?? '', link: o.link }));
    }
    if (q.multi && Array.isArray(ans)) {
      const missing = multiItems(q, k).filter((m) => !ans.includes(m.id));
      if (!missing.length) r.good.push(q.topic);
      missing.forEach((m) => r.later.push({ topic: m.label, text: m.fb }));
    }
  }
  r.decision = r.out.length ? 'out' : r.ask.length ? 'inquiry' : r.must.length ? 'notready' : 'ready';
  return r;
}

/** always needed when you click "submit" */
export const AT_SUBMISSION = [
  'Cover letter with your preprint DOI',
  'At least two reviewer suggestions',
  'The reporting guideline you followed',
];

export const NICE = [
  'Run statcheck, the FReD Annotator or Metacheck before submitting.',
  'Use a template: FORRT’s StaRT or the Standardized Replication Template.',
];
