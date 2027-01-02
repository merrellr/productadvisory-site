// Tests for assets/js/pm-kits-core.js (the six PM toolkits: RICE, MoSCoW, Kano, AARRR, JTBD and SWOT).
//   Run:  node tests/pm-kits.test.mjs
import '../assets/js/pm-kits-core.js';
const C = globalThis.PMKitsCore;
let pass = 0, fail = 0;
const t = (label, ok, extra) => { if (ok) { pass++; console.log('PASS  ' + label); } else { fail++; console.log('FAIL  ' + label + (extra ? '   [' + extra + ']' : '')); } };
const DASH = /[-\u2013\u2014]/;

console.log('--- every toolkit ---');
for (const id of C.ORDER) {
  const kit = C.KITS[id], ex = C.fromExample(id), r = C.compute(ex), g = C.rubric(ex, r);
  t(id + ': the worked example scores Strong, 8 of 8', g.level === 'Strong' && g.total === 8 && g.max === 8, g.rows.map(x => x.id + ':' + x.score).join());
  t(id + ': a blank one scores Draft and has no work', C.rubric(C.blank(id)).level === 'Draft' && !C.hasWork(C.blank(id)));
  t(id + ': the example counts as work', C.hasWork(ex));
  t(id + ': a link round trips exactly', JSON.stringify(C.decode(id, C.encode(ex))) === JSON.stringify(ex));
  t(id + ': a link for another toolkit is refused', C.decode(id === 'rice' ? 'swot' : 'rice', C.encode(ex)) === null);
  t(id + ': a broken link is refused', C.decode(id, 'not!base64') === null && C.decode(id, '') === null);
  t(id + ': a JSON export reads back in', JSON.stringify(C.fromJSON(C.toJSON(ex), id)) === JSON.stringify(ex));
  t(id + ': JSON from another toolkit is refused', C.fromJSON(C.toJSON(ex), id === 'rice' ? 'kano' : 'rice') === null && C.fromJSON('{nope', id) === null);
  const csv = C.toCSV(ex);
  t(id + ': CSV starts with the toolkit name and ends each row with CRLF', csv.startsWith(kit.name) && csv.endsWith('\r\n'));
  t(id + ': CSV carries the say no rationale', csv.includes('We are saying no to, and why'));
  const md = C.toMarkdown(ex);
  t(id + ': Markdown has the title, a table, the decision and the rubric', md.startsWith('# ' + ex.title) && /\n\| .* \|\n\| --- /.test(md) && md.includes('## Decision') && md.includes('## Rubric: Strong (8 of 8)'));
  t(id + ': the AI prompts carry the work and the rubric', C.draftPrompt(ex).includes(ex.title) && kit.rubric.every(c => C.critiquePrompt(ex).includes(c.label)));
  t(id + ': the summary is one short line', C.summary(ex).length > 5 && C.summary(ex).length <= 200 && !/\n/.test(C.summary(ex)));
  t(id + ': the global My Toolkits loads has decode and toCSV', typeof globalThis[kit.global].decode === 'function' && globalThis[kit.global].toCSV(ex) === csv);
  t(id + ': a saved link fits what My Toolkits keeps (20000 characters)', C.encode(ex).length < 20000);
  // the zero dash rule: nothing people read may carry a hyphen or dash
  const visible = [kit.name, kit.noun, kit.question, kit.blurb, kit.ai].concat(kit.fields.map(c => c.label + ' ' + (c.ph || '')),
    kit.lists.flatMap(L => [L.label, L.add || ''].concat(L.cols.map(c => c.label + ' ' + (c.opts || []).map(o => o[1]).join(' ')))),
    kit.rubric.map(c => c.label + ' ' + c.tip), C.checks(ex, r).map(x => x.text), C.checks(C.blank(id)).map(x => x.text), [C.summary(ex)]);
  t(id + ': no dashes in any label, tip, check or summary', !visible.some(s => DASH.test(s)), visible.filter(s => DASH.test(s)).join(' | '));
}
t('no dashes in the decision fields', !C.DECISION.some(c => DASH.test(c.label + (c.ph || ''))));

console.log('--- state cleaning ---');
{
  const s = C.normalize('rice', { title: '  x  '.repeat(50), l: { items: [{ name: 'A', reach: -5, impact: 7, confidence: '80', effort: 'lots' }] }, d: { review: 'soon' } });
  t('the title is trimmed and capped at 100', s.title.length <= 100 && !/^\s/.test(s.title));
  t('a negative reach becomes 0', s.l.items[0].reach === 0);
  t('an unknown impact falls back to a listed one', [3, 2, 1, 0.5, 0.25].includes(s.l.items[0].impact));
  t('confidence typed as text becomes the number', s.l.items[0].confidence === 80);
  t('an effort that is not a number is left empty', s.l.items[0].effort === null);
  t('a review date that is not a date is dropped', s.d.review === '');
  t('an unknown toolkit gives nothing', C.normalize('nope', {}) === null && C.blank('nope') === null);
  const many = C.normalize('rice', { l: { items: Array.from({ length: 50 }, (_, i) => ({ name: 'I' + i })) } });
  t('lists stop at their limit (30 initiatives)', many.l.items.length === 30);
  const fixed = C.normalize('aarrr', { l: { stages: [{ count: 5 }] } });
  t('the funnel always has its five stages', fixed.l.stages.length === 5 && fixed.l.stages[0].count === 5 && fixed.l.stages[4].count === null);
}

console.log('--- RICE ---');
{
  t('score = reach x impact x confidence / effort', C.riceScore({ reach: 1000, impact: 2, confidence: 80, effort: 4 }) === 400);
  t('no score without all four numbers, or with effort 0', C.riceScore({ reach: 10, impact: 1, confidence: 50, effort: null }) === null && C.riceScore({ reach: 10, impact: 1, confidence: 50, effort: 0 }) === null);
  const r = C.compute(C.fromExample('rice'));
  t('the example ranks sample data first (1200), then the checklist (640)', r.rows[0].name === 'Sample data on first run' && r.rows[0].score === 1200 && r.rows[1].score === 640, r.rows.map(x => x.name + ':' + x.score).join());
  const tie = C.normalize('rice', { l: { items: [{ name: 'A', reach: 10, impact: 1, confidence: 100, effort: 1 }, { name: 'B', reach: 10, impact: 1, confidence: 100, effort: 1 }] } });
  t('equal scores share a rank', C.compute(tie).rows.map(x => x.rank).join() === '1,1');
  const sure = C.normalize('rice', { l: { items: [1, 2, 3].map(i => ({ name: 'I' + i, reach: 10 * i, impact: 1, confidence: 100, effort: 1 })) } });
  t('100% confidence everywhere is flagged', C.checks(sure).some(x => /100% confidence/.test(x.text)));
  const bet = C.normalize('rice', { l: { items: [{ name: 'Bet', reach: 1000, impact: 3, confidence: 50, effort: 1 }, { name: 'Safe', reach: 10, impact: 1, confidence: 100, effort: 1 }] } });
  t('first place on low confidence is flagged as a bet', C.checks(bet).some(x => /ranks first on low confidence/.test(x.text)));
}

console.log('--- MoSCoW ---');
{
  const r = C.compute(C.fromExample('moscow'));
  t('musts in the example use 47.5% of 40 points', r.mustShare === 47.5 && r.lanes.must.n === 3);
  const heavy = C.normalize('moscow', { f: { capacity: 10 }, l: { items: [{ name: 'A', lane: 'must', effort: 8, why: 'x' }] } });
  t('musts over 60% of capacity are flagged', C.checks(heavy).some(x => /Keep them near 60%/.test(x.text)));
  t('and score 1 on fit', C.rubric(heavy).rows.find(x => x.id === 'fits').score === 1);
  const over = C.normalize('moscow', { f: { capacity: 5 }, l: { items: [{ name: 'A', lane: 'must', effort: 8 }] } });
  t('musts over capacity say the date has to move', C.checks(over).some(x => /date has to move/.test(x.text)));
  t('no won\'t list is flagged', C.checks(over).some(x => /Nothing is in Won't have/.test(x.text)));
  t('a must with no reason is flagged', C.checks(over).some(x => /no reason/.test(x.text)));
  t('no capacity asks for one', C.checks(C.normalize('moscow', { l: { items: [{ name: 'A', lane: 'must' }] } })).some(x => /Set the capacity/.test(x.text)));
}

console.log('--- Kano ---');
{
  const K = C.kanoClassify;
  t('like if present, dislike if absent: performance', K('like', 'dislike') === 'o');
  t('expect if present, dislike if absent: must have', K('expect', 'dislike') === 'm');
  t('like if present, neutral if absent: delighter', K('like', 'neutral') === 'a');
  t('neutral both ways: indifferent', K('neutral', 'neutral') === 'i');
  t('dislike if present, like if absent: reverse', K('dislike', 'like') === 'r');
  t('like both ways: questionable', K('like', 'like') === 'q');
  t('an unknown answer classifies as nothing', K('maybe', 'like') === '');
  const r = C.compute(C.fromExample('kano')), by = Object.fromEntries(r.rows.map(x => [x.name, x]));
  t('the example classes: exports must have, speed performance, alerts delighter, themes indifferent',
    by['Export to spreadsheet'].cat === 'm' && by['Faster report loading'].cat === 'o' && by['Automated anomaly alerts'].cat === 'a' && by['Custom color themes'].cat === 'i');
  t('lift and drop: exports 0.24 and 0.86', by['Export to spreadsheet'].better === 0.24 && by['Export to spreadsheet'].worse === 0.86, by['Export to spreadsheet'].better + ' ' + by['Export to spreadsheet'].worse);
  const thin = C.normalize('kano', { f: { segment: 'x' }, l: { features: [{ name: 'F', a: 2, q: 2 }] } });
  t('fewer than 5 answers and many questionable answers are flagged', C.checks(thin).some(x => /only 4 answers/.test(x.text)) && C.checks(thin).some(x => /questionable answers/.test(x.text)));
}

console.log('--- AARRR ---');
{
  const r = C.compute(C.fromExample('aarrr'));
  t('activation carries on at 34%, retention at 42.6%', r.steps[1].rate === 34 && r.steps[2].rate === 42.6);
  t('referral and revenue are measured against retention', r.steps[3].rate === 29 && r.steps[4].rate === 42.1, r.steps.map(x => x.rate).join());
  t('the biggest leak is activation (furthest under target)', r.biggest && r.biggest.id === 'activation');
  const noTarget = C.normalize('aarrr', { l: { stages: [{ count: 100 }, { count: 80 }, { count: 20 }, {}, {}] } });
  t('without targets, the lowest early rate is the leak', C.compute(noTarget).biggest.id === 'retention');
  const wrong = C.normalize('aarrr', { l: { stages: [{ count: 100 }, { count: 150 }, {}, {}, {}] } });
  t('a stage bigger than the one before is flagged', C.checks(wrong).some(x => /larger than Acquisition/.test(x.text)));
  t('the leak with no experiment asks for one', C.checks(noTarget).some(x => /Plan at least one experiment there/.test(x.text)));
}

console.log('--- JTBD ---');
{
  t('opportunity = importance + the unmet gap', C.opportunity({ importance: 5, satisfaction: 2 }) === 8 && C.opportunity({ importance: 3, satisfaction: 5 }) === 3);
  const r = C.compute(C.fromExample('jtbd'));
  t('the job statement reads when, I want to, so I can', /^When .+, I want to .+, so I can .+\.$/.test(r.statement));
  t('outcomes are ranked by opportunity', r.outcomes[0].score === 8 && r.outcomes[r.outcomes.length - 1].score === 3);
  const sol = C.normalize('jtbd', { f: { situation: 'I open the dashboard', motivation: 'click the export button', outcome: 'share it' } });
  t('a job that names a product is flagged and scores 0 on staying solution free', C.checks(sol).some(x => /mentions a product/.test(x.text)) && C.rubric(sol).rows.find(x => x.id === 'agnostic').score === 0);
  t('missing forces against switching are flagged', C.checks(sol).some(x => /anxiety about the new way/.test(x.text)));
}

console.log('--- SWOT ---');
{
  const r = C.compute(C.fromExample('swot'));
  t('the example has two items in every box, all with evidence', ['s', 'w', 'o', 't'].every(k => r.quads[k].length === 2) && r.withEvidence === 8);
  const thin = C.normalize('swot', { l: { items: [{ quad: 's', text: 'Big market trend' }], strategies: [{ pair: 'so', action: 'Do it' }] } });
  const ch = C.checks(thin).map(x => x.text).join(' ');
  t('empty boxes, missing evidence, an unowned strategy and a market strength are flagged', /No weakness yet/.test(ch) && /Fewer than half/.test(ch) && /no owner/.test(ch) && /mentions the market/.test(ch));
  t('the summary says opportunities and weaknesses properly', /2 weaknesses · 2 opportunities/.test(C.summary(C.fromExample('swot'))));
}

console.log('--- the decision and say no rationale ---');
{
  const s = C.fromExample('rice');
  s.d.sayNo = 'No to SSO.';
  t('a say no without a reason scores 1, not 2', C.rubric(s).rows.find(x => x.id === 'decision').score === 1);
  s.d = { choice: '', sayNo: '', owner: '', review: '' };
  t('no decision scores 0 and asks for the say no', C.rubric(s).rows.find(x => x.id === 'decision').score === 0 && C.checks(s).some(x => /saying no to and why/.test(x.text)));
  t('file names are plain and end in the format', C.fileName(C.fromExample('rice'), 'csv') === 'q3_onboarding_bets.csv' && C.fileName(C.blank('kano'), 'md') === 'kano_model.md');
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
