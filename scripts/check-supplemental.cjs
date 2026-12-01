const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),C=require(root+'/study-core.js'),T=require(root+'/text.js'),Cite=require(root+'/citations.js');
const data=JSON.parse(fs.readFileSync(root+'/supplemental-ox.json')),extra=data.questions,baseData=JSON.parse(fs.readFileSync(root+'/questions.json')),qs=[...baseData.questions,...extra],audit=JSON.parse(fs.readFileSync(root+'/supplemental-case-audit.json'));
const hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
const selection=extra.flatMap(q=>q.oxItemIds.map(id=>[id,q.truths[id]])).sort((a,b)=>a[0].localeCompare(b[0]));
// Fingerprints of the lecture case-number selection and its complete source questions.
assert.equal(hash(selection),'e2b06d8d536bee236b5894762d6de4720868ed2daadea40d6abb0c245901f160');
// Approved complete parent text fingerprint after the 2026-11-12 source corrections.
const originals=[...new Map(extra.map(q=>[q.sourceParentId,q.text])).values()].sort((a,b)=>a.id.localeCompare(b.id));
assert.equal(hash(originals.map(q=>({id:q.id,stem:q.stem,items:q.items.map(({id,label,text,contextText})=>({id,label,text,contextText})),choiceTable:q.choiceTable}))),'2e5824ade8d69a0f72060fc3898c9be92f5a2cc243b36f2efe391cf16b40c724');
assert.equal(extra.length,27);assert.equal(originals.length,27);assert.equal(selection.length,28);assert.equal(new Set(selection.map(x=>x[0])).size,28);
const admitted=extra.flatMap(q=>Object.values(q.selectionNumbers));
assert.deepEqual(data.selection.excludedNumbers,Array.from({length:202},(_,k)=>k+1).filter(n=>!admitted.includes(n)));
const answers=require('../answer-audit.json');
for(const q of extra){
 assert.deepEqual(Object.keys(q.lectureCaseMatches),q.oxItemIds);
 for(const id of q.oxItemIds){
  const matches=q.lectureCaseMatches[id]; assert.ok(matches.length);
  for(const m of matches){
   assert.ok(answers.items[id].cases.includes(m.caseNumber));
   assert.ok(['사무관리·부당이득','사무관리·부당이득 보완자료','불법행위'].includes(m.lecture));
   assert.ok(m.pages.length && m.pages.every(n=>Number.isInteger(n)&&n>0&&n<=170));
  }
 }
}
const topicCounts={};for(const q of extra)topicCounts[q.section]=(topicCounts[q.section]||0)+q.oxItemIds.length;
assert.deepEqual(topicCounts,{'사무관리':1,'부당이득':13,'불법행위':14});
const config={...C.defaults,topics:[...C.topics],count:'all',shuffle:false};
for(const [bank,conceptMode,n] of [['base','mcq',60],['base','ox',191],['extra','mcq',28],['extra','ox',28],['all','mcq',88],['all','ox',219]])assert.equal(C.pool(qs,{...config,bank,conceptMode}).length,n);
assert.equal(C.pool(qs,{...config,type:'concept',conceptMode:'ox'}).length,195);
assert.equal(C.pool(qs,{...config,type:'case',conceptMode:'ox'}).length,24);
assert.equal(C.pool(qs,{...config,bank:'extra',type:'case'}).length,28);
assert.equal(C.pool(qs,{...config,bank:'extra',source:'bar'}).length,16);
assert.equal(C.pool(qs,{...config,bank:'extra',source:'mock'}).length,12);
const tasks=qs.flatMap(C.tasks);assert.equal(tasks.length,255);assert.equal(new Set(tasks.map(t=>t.key)).size,255);
let records={},images=new Set();
for(const q of extra){
 assert.equal(q.oxOnly,true);assert.ok(T.valid(q.text,q.sourceParentId));
 assert.ok(T.questionHTML(q.text).length>50);
 assert.equal(C.oxItems(q).length,q.oxItemIds.length);assert.ok(q.questionImages.length&&q.explanationImages.length);
 for(const [id,n]of Object.entries(q.selectionNumbers)){assert.ok(q.oxItemIds.includes(id));assert.ok(n>=1&&n<=202&&!data.selection.excludedNumbers.includes(n));}
 for(const task of C.tasks(q)){
  assert.equal(task.mode,'ox');const item=q.text.items.find(i=>i.id===task.itemId);
  assert.ok(item.explanation.startsWith(item.label+' ('+(q.truths[item.id]?'O':'X')+') '));
  assert.equal([...item.explanation.matchAll(/^[①-⑤ㄱㄴㄷㄹㅁ][.．]?\s*\([OX○×0]\)/gm)].length,1,item.id);assert.ok(!item.explanation.includes('MGI Point'));
  assert.equal(C.grade(task,q,q.truths[item.id]),true);assert.equal(C.grade(task,q,!q.truths[item.id]),false);
  records=C.addAttempt(records,task.key,false);assert.ok(C.wrongItems(qs,records).some(t=>t.key===task.key));
  assert.ok(!C.pool(qs,{...config,bank:'extra',status:'unseen'},records).some(t=>t.key===task.key));
  records=C.addAttempt(records,task.key,true);assert.ok(!C.wrongItems(qs,records).some(t=>t.key===task.key));
  assert.equal(records[task.key].attempts,2);
  for(const ref of Cite.extract(item.explanation))assert.ok(audit.questions[q.id].some(r=>r.caseNumber===ref.caseNumber),'Missing case status '+ref.caseNumber);
 }
 for(const src of [...q.questionImages,...q.explanationImages]){images.add(src);const svg=fs.readFileSync(path.join(root,src),'utf8');assert.match(src,/^originals\/additional\/[a-z0-9_-]+\.svg$/);assert.ok(svg.length>200);assert.match(svg,/href="data:image\/webp;base64,[A-Za-z0-9+/=]+"/);assert.ok(!/<script|onload=|https?:\/\/[^w]/i.test(svg));}
}
assert.equal(images.size,85);assert.equal(C.wrongItems(qs,records).length,0);
assert.equal(C.pool(qs,{...config,bank:'extra',status:'unseen'},records).length,0);
assert.equal(audit.summary.uniqueCaseNumbers,20);assert.equal(audit.summary.officialIndexMatched,20);assert.equal(audit.summary.officialHeaderMatched,0);assert.equal(audit.summary.verifiedCases,20);assert.equal(audit.summary.unmatched,0);
for(const c of Object.values(audit.cases).filter(c=>c.status==='verified')){assert.ok(c.verifiedAt);assert.ok(['law.go.kr','www.law.go.kr','www.nhis.or.kr'].includes(new URL(c.url).hostname));}
console.log('PASS · approved 28 O/X / 27 complete originals / 85 crops / 195 total O/X / filters, grading and wrong review');

const catalog=new Map(tasks.map(t=>[t.key,t]));
const retired={key:'civil_bar_2_084__ox_4'};
const first=tasks[0],last=tasks.at(-1);
const prior={tasks:[retired,first,{key:'civil_bar_2_008__ox_1'},last],index:2,pass:[0,2,3],selected:[5,1,true,false],results:[null,{kind:'graded'},null,{kind:'reveal'}]};
const restored=C.restoreSession(prior,catalog);
assert.deepEqual(restored.tasks,[first,last]);
assert.deepEqual(restored.selected,[1,false]);
assert.deepEqual(restored.results,[{kind:'graded'},{kind:'reveal'}]);
assert.deepEqual(restored.pass,[1]);assert.equal(restored.index,1);
assert.deepEqual(C.restoreSession(restored,catalog),restored);
assert.equal(C.restoreSession({tasks:[retired],index:0},catalog),null);
