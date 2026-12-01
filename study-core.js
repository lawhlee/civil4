(function(root){'use strict';
const topics=['사무관리','부당이득','불법행위'];
const defaults={topics:[...topics],bank:'all',type:'mixed',conceptMode:'mcq',source:'all',count:20,shuffle:true,status:'all'};
function oxItems(q){return q.type==='concept'?q.text.items.filter(i=>!q.oxItemIds||q.oxItemIds.includes(i.id)):[];}
function tasks(q){return [...(q.oxOnly?[]:[{key:q.id,parentId:q.id,mode:'mcq'}]),...oxItems(q).map(i=>({key:i.id,parentId:q.id,mode:'ox',itemId:i.id}))];}
function pool(questions,config,records={}){const bank=config.bank||'all';return questions.filter(q=>config.topics.includes(q.section)&&(bank==='all'||(bank==='extra'?q.oxOnly:!q.oxOnly))&&((bank==='extra'&&q.oxOnly)||config.type==='mixed'||q.type===config.type)&&(config.source==='all'||q.kind===config.source)).flatMap(q=>q.oxOnly||(q.type==='concept'&&config.conceptMode==='ox')?tasks(q).filter(t=>t.mode==='ox'):[{key:q.id,parentId:q.id,mode:'mcq'}]).filter(t=>config.status!=='unseen'||!records[t.key]?.attempts);}
function shuffle(items,random=Math.random){const out=items.slice();for(let i=out.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[out[i],out[j]]=[out[j],out[i]];}return out;}
function wrongItems(questions,records,topic='all'){return questions.filter(q=>topic==='all'||q.section===topic).flatMap(tasks).filter(t=>records[t.key]?.lastCorrect===false);}
function grade(task,q,selected){if(task.mode==='ox')return typeof selected==='boolean'&&selected===q.truths[task.itemId];return Number.isInteger(selected)&&q.answers.includes(selected);}
function addAttempt(records,key,correct,now=new Date().toISOString()){const p=records[key]||{};return {...records,[key]:{attempts:(p.attempts||0)+1,correctCount:(p.correctCount||0)+(correct?1:0),wrongCount:(p.wrongCount||0)+(correct?0:1),lastCorrect:correct,lastAt:now}};}
function taskLabel(task,q){return q.section+(q.oxOnly?' · 추가 선지':'')+' · '+(q.kind==='bar'?'본시험':'모의시험')+' 문 '+q.number+(task.mode==='ox'?' · 지문 '+q.text.items.find(i=>i.id===task.itemId).label:'');}
// Preserve answers and the active position when an earlier set contained retired items.
function restoreSession(saved, catalog){
 if(!saved || !Array.isArray(saved.tasks) || !Number.isInteger(saved.index) ||
    saved.index<0 || saved.index>=saved.tasks.length)return null;
 const indices=[],tasks=[],seen=new Set();
 for(const [index,entry] of saved.tasks.entries()){
  if(!entry || typeof entry.key!=='string' || seen.has(entry.key))return null;
  seen.add(entry.key);
  if(catalog.has(entry.key)){indices.push(index);tasks.push(catalog.get(entry.key));}
 }
 if(!tasks.length)return null;
 const validPass=Array.isArray(saved.pass) && saved.pass.includes(saved.index) &&
   saved.pass.every((n,i)=>Number.isInteger(n) && n>=0 && n<saved.tasks.length && (!i || n>saved.pass[i-1]));
 const oldPass=new Set(validPass?saved.pass:[]);
 const positions=indices.map((_,i)=>i);
 const remainingPass=positions.filter(i=>oldPass.has(indices[i]));
 const pass=remainingPass.length?remainingPass:null;
 const available=pass || positions;
 const index=available.find(i=>indices[i]>=saved.index) ?? available[available.length-1];
 const values=key=>indices.map(i=>Array.isArray(saved[key])?saved[key][i]??null:null);
 return {...saved,tasks,index,pass,results:values('results'),selected:values('selected')};
}
const api={restoreSession,topics,defaults,oxItems,tasks,pool,shuffle,wrongItems,grade,addAttempt,taskLabel};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Civil4Core=api;
})(typeof window!=='undefined'?window:globalThis);
