# Ready to Submit?

A two-minute, score-free self-check for authors: answer a few multiple-choice questions and find out what your
manuscript still needs before you submit it to [Replication Research](https://replicationresearch.org/).

**Play:** https://lukasroeseler.github.io/os-quiz/ready-to-submit/

## How it decides

The questions follow the [R2 author guidelines](https://replicationresearch.org/about/submissions/) and adapt to the
article type (replication, reproduction, review/meta-analysis, original study about replication, non-empirical methods/perspective/tutorial). Every answer gets one of five verdicts:

| Verdict | Meaning | Examples |
| --- | --- | --- |
| Good | fine as it is | published original, preprint with DOI |
| Add before submitting | required, but quick to add | AI use statement, CRediT, Social Impact & Responsibility section, Closed Data Statement (data only on request for ethical/legal reasons) |
| Must fix | hard requirement | no preprint, data “on request” without an ethical or legal reason, no reproduction instructions, undisclosed deviations |
| Check with the editors | unclear fit | unpublished original, original and replication studies in one manuscript, field not covered, methods piece for one field only |
| Out of scope | ends the check | work not about repeating research, economics (→ JCRE), reproduction by the original authors |

The final decision is the strongest verdict: **Out of scope, sorry!** › **Do a pre-submission inquiry** › **Not ready – yet** › **Ready to submit!**

Answers that qualify for R2 badges (Open Data, Open Materials, Open Code, Preregistered) unlock them during the check;
the result also shows the badges R2 awards itself (Reproducibility Certified, Open Review).

All rules and texts live in [`src/data.ts`](src/data.ts). Nothing is stored or sent; only the mute setting is kept in the browser.

## Develop

```bash
npm install
npm run dev      # local dev server
npm run build    # builds to dist/ and copies index.html, assets/ and public files next to this README
```

The built files in this folder are served by the os-quiz GitHub Pages workflow.
