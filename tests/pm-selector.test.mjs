// Tests for assets/js/pm-selector-core.js (the Question First framework selector on /which-framework).
//   Run:  node tests/pm-selector.test.mjs
import '../assets/js/pm-selector-core.js';
import '../assets/js/pm-kits-core.js';
const S = globalThis.PMSelectorCore, K = globalThis.PMKitsCore;
let pass = 0, fail = 0;
const t = (label, ok, extra) => { if (ok) { pass++; console.log('PASS  ' + label); } else { fail++; console.log('FAIL  ' + label + (extra ? '   [' + extra + ']' : '')); } };
const DASH = /[-\u2013\u2014]/;

console.log('--- the six questions ---');
t('six questions, one per toolkit', S.QUESTIONS.length === 6 && new Set(S.QUESTIONS.map(q => q.kit)).size === 6);
t('every toolkit named is a real toolkit page', Object.keys(S.KIT_FILE).every(k => K.KITS[k]) && S.QUESTIONS.every(q => q.follow.opts.every(o => S.KIT_FILE[o.kit])));
t('each question has a follow up, and its first answer keeps its own toolkit', S.QUESTIONS.every(q => q.follow.opts.length >= 2 && q.follow.opts[0].kit === q.kit));
t('each question has at least one answer that points somewhere better', S.QUESTIONS.every(q => q.follow.opts.some(o => o.kit !== q.kit)));
t('the question labels match the toolkit pages', ['order:rice', 'deadline:moscow', 'delight:kano', 'dropoff:aarrr', 'job:jtbd', 'gonogo:swot'].every(p => { const [q, k] = p.split(':'); return S.QUESTIONS.find(x => x.id === q).kit === k; }));
t('every toolkit has why, when not, what to bring and a say no starter', Object.keys(S.KIT_FILE).every(k => S.FIT[k].why && S.FIT[k].notFor && S.FIT[k].need && S.SAY_NO_STARTER[k]));
const visible = S.QUESTIONS.flatMap(q => [q.label, q.hint, q.follow.q].concat(q.follow.opts.flatMap(o => [o.label, o.reason])))
  .concat(Object.values(S.FIT).flatMap(f => [f.why, f.notFor, f.need]), Object.values(S.SAY_NO_STARTER), Object.values(S.KIT_NAME));
t('no dashes in anything people read', !visible.some(s => DASH.test(s)), visible.filter(s => DASH.test(s)).join(' | '));
t('every say no starter scores as a reasoned no', Object.values(S.SAY_NO_STARTER).every(n => S.sayNoScore({ sayNo: n }) === 2));

console.log('--- recommending ---');
t('nothing picked: no recommendation', S.recommend(S.blank()) === null);
let r = S.recommend({ q: 'order', f: '' });
t('a question alone gives its own toolkit, not yet confirmed', r.kit === 'rice' && !r.answered && !r.moved && r.file === 'rice-scoring');
r = S.recommend({ q: 'order', f: 'yes' });
t('confirming keeps it, with the reason', r.kit === 'rice' && r.answered && !r.moved && /numbers/.test(r.reason));
r = S.recommend({ q: 'order', f: 'date' });
t('a fixed date moves build order to MoSCoW', r.kit === 'moscow' && r.moved && r.file === 'moscow-prioritization');
t('no counts moves drop off to JTBD', S.recommend({ q: 'dropoff', f: 'why' }).kit === 'jtbd');
t('choosing between options moves go or no go to RICE', S.recommend({ q: 'gonogo', f: 'choose' }).kit === 'rice');
t('the others list leaves out the pick', S.recommend({ q: 'job', f: 'product' }).others.length === 5 && !S.recommend({ q: 'job', f: 'product' }).others.includes('jtbd'));

console.log('--- the say no note and checks ---');
t('no note: 0', S.sayNoScore({ sayNo: '' }) === 0 && S.sayNoScore({ sayNo: 'Not the portal' }) === 0);
t('a note with no reason: 1', S.sayNoScore({ sayNo: 'We are not building the partner portal' }) === 1);
t('a note with a reason: 2', S.sayNoScore({ sayNo: 'We are not building the partner portal, because two customers asked' }) === 2);
const ch = (s) => S.checks(S.normalize(s)).map(x => x.text).join(' | ');
t('nothing picked asks for a question', /Pick the question/.test(ch({})));
t('no follow up, no name and no say no are all flagged', /Answer the follow up/.test(ch({ q: 'order' })) && /saying no to/.test(ch({ q: 'order' })) && /Name the decision/.test(ch({ q: 'order' })));
t('a complete choice has nothing to flag', S.checks(S.normalize({ q: 'order', f: 'yes', context: 'Q3 bets', sayNo: 'We are not building the partner portal, because two customers asked' })).length === 0);

console.log('--- cleaning ---');
const n = S.normalize({ q: 'nope', f: 'yes', context: 'x'.repeat(500), sayNo: 'y'.repeat(5000) });
t('an unknown question is dropped, and its answer with it', n.q === '' && n.f === '');
t('text is capped', n.context.length === 200 && n.sayNo.length === 1000);
t('an answer from another question is dropped', S.normalize({ q: 'order', f: 'bet' }).f === '');
t('control characters are stripped', S.normalize({ context: 'a\u0000b\u0007c' }).context === 'abc');

console.log('--- links, the hand off and exports ---');
const full = S.normalize({ q: 'deadline', f: 'yes', context: 'Fake March release', sayNo: 'We are not adding the fake export, because the date is fixed' });
t('a share link round trips', JSON.stringify(S.decode(S.encode(full))) === JSON.stringify(full));
t('a broken link is refused', S.decode('***') === null && S.decode('') === null && S.decode('eyJ2IjoyfQ') === null);
const h = S.handoff(full);
t('the hand off goes to the toolkit page with #q=', /^moscow-prioritization\.html#q=[A-Za-z0-9_-]+$/.test(h), h);
const back = S.readHandoff(h.split('#q=')[1]);
t('the toolkit reads the title, the say no note and the question', back.title === 'Fake March release' && /date is fixed/.test(back.sayNo) && back.q === 'deadline');
t('with nothing to carry, the hand off is the plain page', S.handoff(S.normalize({ q: 'order' })) === 'rice-scoring.html');
t('a bad hand off is ignored', S.readHandoff('!!') === null && S.readHandoff('') === null);
// the hand off, filled into a toolkit, counts toward its decision rubric
const kit = K.blank('moscow'); kit.title = back.title; kit.d.sayNo = back.sayNo;
t('the carried note is a reasoned say no in the toolkit too', K.normalize('moscow', kit).d.sayNo === back.sayNo && /because/.test(K.normalize('moscow', kit).d.sayNo));
const md = S.toMarkdown(full);
t('Markdown has the question, the pick, when not to use it and the say no', md.startsWith('# Fake March release') && md.includes('## Recommended toolkit: MoSCoW Scope Triage') && md.includes('When not to use it') && md.includes('## What we are saying no to, and why'));
t('JSON reads back in', JSON.stringify(S.fromJSON(S.toJSON(full))) === JSON.stringify(full));
t('JSON from a toolkit is refused', S.fromJSON(K.toJSON(K.fromExample('rice'))) === null && S.fromJSON('{bad') === null);
const csv = S.toCSV(full);
t('CSV for My Toolkits: the decision, the question, the pick and the say no', /^Question First framework selector,/.test(csv) && /Fake March release/.test(csv) && /Recommended toolkit,MoSCoW Scope Triage/.test(csv) && /What we are saying no to, and why/.test(csv), csv);
t('CSV quotes commas', /"Fake, with a comma"/.test(S.toCSV(S.normalize(Object.assign({}, full, { context: 'Fake, with a comma' })))));
t('the summary names the pick', S.summary(full) === 'Fake March release: MoSCoW Scope Triage, with a say no');

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
