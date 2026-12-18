(()=>{'use strict';
// ---------- small helpers
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
function add(e,kids){if(!Array.isArray(kids))kids=[kids];for(const k of kids){if(k==null||k===false||k===true)continue;if(Array.isArray(k))add(e,k);else e.append(k.nodeType?k:String(k))}}
function h(tag,a,...kids){
  const e=document.createElement(tag);let val;
  if(a)for(const k in a){const v=a[k];if(v==null||v===false)continue;
    if(k==='class')e.className=v;
    else if(k==='style')e.style.cssText=v;
    else if(k==='ds'){for(const d in v)e.dataset[d]=v[d]}
    else if(k[0]==='o'&&k[1]==='n')e.addEventListener(k.slice(2),v);
    else if(k==='value')val=v;
    else if(k==='checked'||k==='disabled'||k==='hidden'||k==='selected')e[k]=!!v;
    else e.setAttribute(k,v===true?'':v)}
  add(e,kids);
  if(val!==undefined){e.value=val;if(tag==='input'||tag==='textarea')e.defaultValue=val}
  return e;
}
const pad=n=>(n<10?'0':'')+n;
const dstr=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>dstr(new Date());
const parse=s=>{const p=String(s).split('-');return new Date(+p[0],p[1]-1,+p[2])};
const addDays=(s,n)=>{const d=parse(s);d.setDate(d.getDate()+n);return dstr(d)};
const bestBy=due=>addDays(due,-1);
const monOf=s=>{const d=parse(s);d.setDate(d.getDate()-((d.getDay()+6)%7));return dstr(d)};
const dow=s=>(parse(s).getDay()+6)%7;
const fmtD=(s,o)=>parse(s).toLocaleDateString('en-GB',o||{weekday:'short',day:'numeric',month:'short'});
const cap1=s=>s.charAt(0).toUpperCase()+s.slice(1);
function nice(s){const t=today();if(s===t)return 'today';if(s===addDays(t,1))return 'tomorrow';if(s===addDays(t,-1))return 'yesterday';return fmtD(s)}
function dueParts(due){
  const t=today();
  if(t>due)return ['Overdue',' · was to be done by '+nice(due)];
  if(t===due)return ['Done by today',' · best by was yesterday'];
  return ['Best by '+nice(bestBy(due)),' · done by '+nice(due)];
}
function parseDur(v){
  v=String(v==null?'':v).trim().toLowerCase();if(!v)return null;let m;
  if((m=v.match(/^(\d+):(\d{1,2})$/)))return +m[1]*60+ +m[2];
  let tot=0,ok=false;const re=/(\d+(?:\.\d+)?)\s*(hours|hour|hrs|hr|h|minutes|minute|mins|min|m)?/g;
  while((m=re.exec(v))){const n=parseFloat(m[1]);tot+=(m[2]&&m[2][0]==='h')?n*60:n;ok=true}
  return ok?Math.round(tot):null;
}
function fmtMin(m){m=Math.round(m||0);if(m<60)return m+'m';return Math.floor(m/60)+'h'+(m%60?' '+pad(m%60)+'m':'')}
function fmtClock(s){s=Math.max(0,Math.floor(s));return pad(Math.floor(s/3600))+':'+pad(Math.floor(s/60)%60)+':'+pad(s%60)}
const hm=ms=>{const d=new Date(ms);return pad(d.getHours())+':'+pad(d.getMinutes())};
const uid=()=>{try{return crypto.randomUUID()}catch(e){return 'x'+Date.now().toString(36)+Math.random().toString(36).slice(2,9)}};
const slug=s=>String(s).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')||'item';
const median=a=>{a=a.slice().sort((x,y)=>x-y);const n=a.length;return n?(n%2?a[(n-1)/2]:(a[n/2-1]+a[n/2])/2):0};
const sum=(a,f)=>a.reduce((s,x)=>s+(f?f(x):x),0);

// ---------- storage (shared database when available, this device otherwise)
const COLS=['tasks','sessions','comp','meta','captures','notes','health'];
const D={};COLS.forEach(c=>D[c]=new Map());
const LSK=c=>c==='tasks'?'secondbrain.tasks.v1':'secondbrain.'+c;
function lsGet(k,f){try{const v=localStorage.getItem(k);return v==null?f:v}catch(e){return f}}
function lsSet(k,v){try{localStorage.setItem(k,v)}catch(e){}}
function lsLoad(c){try{const a=JSON.parse(lsGet(LSK(c),'[]'));return Array.isArray(a)?a.filter(o=>o&&o.id):[]}catch(e){return[]}}
function lsSave(c){if(!db)lsSet(LSK(c),JSON.stringify([...D[c].values()]))}
let db=null,ai=null,dl=null,aiWait=true;const migrated={};
function setSync(k){
  const el=$('#sync');if(!el)return;
  el.textContent={synced:'Synced across your devices',local:'Saved on this device only',error:'Couldn’t sync. Recent changes may not be saved.'}[k];
  el.className=k==='synced'?'':'warn';
}
const fail=()=>setSync('error');
function put(c,o){D[c].set(o.id,o);if(db)db.doc(c+'/'+o.id).set(o).catch(fail);else lsSave(c);render();return o}
function patch(c,id,p){const o=D[c].get(id);if(!o)return;D[c].set(id,{...o,...p});if(db)db.doc(c+'/'+id).update(p).catch(fail);else lsSave(c);render()}
function del(c,id){if(!D[c].has(id))return;D[c].delete(id);if(db)db.doc(c+'/'+id).delete().catch(fail);else lsSave(c);render()}
async function connect(){
  const cl=window.claude&&window.claude.use?window.claude:null;
  if(cl){
    cl.use('sample').then(s=>{ai=s||null;aiWait=false;render()}).catch(()=>{aiWait=false;render()});
    cl.use('downloads').then(s=>{dl=s||null}).catch(()=>{});
  }
  else{aiWait=false}
  let d=null;try{d=cl?await cl.use('db'):null}catch(e){d=null}
  clearTimeout(loadTimer);
  if(!d){setSync('local');return}
  db=d;
  COLS.forEach(c=>{try{
    db.collection(c).onSnapshot(snap=>{
      const m=new Map();
      snap.docs.forEach(s=>{const o=s.data();const id=(o&&o.id)||s.id;if(id)m.set(id,{...o,id})});
      if(!migrated[c]){
        const loc=lsLoad(c).filter(o=>!m.has(o.id));loc.forEach(o=>m.set(o.id,o));
        if(!(snap.metadata&&snap.metadata.fromCache)){
          migrated[c]=true;loc.forEach(o=>db.doc(c+'/'+o.id).set(o).catch(fail));
          try{localStorage.removeItem(LSK(c))}catch(e){}
        }
      }
      D[c]=m;setSync('synced');render();
    },fail);
  }catch(e){fail()}});
}

// ---------- hierarchy: workspaces, categories (schools) and sub-categories
const S3=(...n)=>n.map(x=>({id:slug(x),name:x}));
const DEF={ws:[{id:'work',name:'Work'},{id:'home',name:'Home'},{id:'brain',name:'Second Brain'}],cats:[
  {id:'lsbf',name:'LSBF',ws:'work',color:'#f0915c',subs:S3('Material Prep','Assessment','Admin')},
  {id:'sim-ub',name:'SIM UB',ws:'work',color:'#86aaf5',subs:S3('Material Prep','Assessment','Admin')},
  {id:'eaim',name:'EAIM',ws:'work',color:'#55c9bb',subs:S3('Material Prep','Assessment','Admin')},
  {id:'suss',name:'SUSS',ws:'work',color:'#f28ba0',subs:S3('Material Prep','Assessment','Admin')},
  {id:'afterclass',name:'AfterClass',ws:'work',color:'#dd8ee6',subs:[{id:'one-to-one',name:'1-1'},{id:'group',name:'Group'},{id:'student-care',name:'Student Care'},{id:'admin',name:'Admin'},{id:'publishing',name:'Publishing'},{id:'social-media',name:'Social Media'},{id:'tkc',name:'TKC'},{id:'bd',name:'BD'},{id:'partners',name:'Partners'}]},
  {id:'household',name:'Household',ws:'home',color:'#e6b65c',subs:[{id:'chores',name:'Chores'},{id:'groceries',name:'Groceries & Supplies'},{id:'repairs',name:'Repairs & Maintenance'}]},
  {id:'personal',name:'Personal',ws:'home',color:'#b3a1f5',subs:[{id:'bills-admin',name:'Bills & Admin'},{id:'appointments',name:'Appointments'},{id:'errands',name:'Errands'}]},
  {id:'family-pets',name:'Family & Pets',ws:'home',color:'#7fd183',subs:[{id:'family',name:'Family'},{id:'pets',name:'Pets'}]},
  {id:'brain-inbox',name:'Inbox',ws:'brain',color:'#4fd8f5',subs:[{id:'ideas',name:'Ideas'},{id:'notes',name:'Notes'},{id:'reminders',name:'Reminders'}]}
]};
const PAL=['#f0915c','#86aaf5','#55c9bb','#f28ba0','#dd8ee6','#e6b65c','#b3a1f5','#7fd183','#4fd8f5'];
let HC=null; // per-draw cache of the hierarchy including anything tasks refer to that it lacks
function hierRaw(){const m=D.meta.get('hier');return m&&Array.isArray(m.cats)?m:DEF}
function allCats(){
  if(HC)return HC;
  const cats=hierRaw().cats.map(c=>({...c,subs:(c.subs||[]).map(s=>({...s}))})),by=new Map(cats.map(c=>[c.id,c]));
  const see=(cat,sub)=>{
    if(!cat)return;let c=by.get(cat);
    if(!c){c={id:cat,name:cat,ws:'work',color:'#7f9bb0',subs:[],virtual:true};cats.push(c);by.set(cat,c)}
    if(sub&&!c.subs.some(s=>s.id===sub))c.subs.push({id:sub,name:sub,virtual:true});
  };
  D.tasks.forEach(t=>see(t.cat,t.sub));
  return HC={cats,by};
}
const catOf=id=>allCats().by.get(id)||null;
const cats=(ws,arch)=>allCats().cats.filter(c=>c.ws===ws&&(arch||!c.archived));
const subsOf=(c,arch)=>c?c.subs.filter(s=>arch||!s.archived):[];
const wsOf=id=>{const c=catOf(id);return c?c.ws:'work'};
const color=id=>{const c=catOf(id);return c?c.color:'#7f9bb0'};
const catName=id=>{const c=catOf(id);return c?c.name:(id||'Unassigned')};
const subName=(cid,sid)=>{const c=catOf(cid),s=c&&c.subs.find(x=>x.id===sid);return s?s.name:(sid||'')};
const names=o=>o&&o.cat?catName(o.cat)+(o.sub?' › '+subName(o.cat,o.sub):''):'Unassigned';
const wsName=id=>(hierRaw().ws||DEF.ws).find(w=>w.id===id)?.name||id;
function saveHier(mut){const cur=JSON.parse(JSON.stringify({ws:hierRaw().ws||DEF.ws,cats:hierRaw().cats}));mut(cur);put('meta',{id:'hier',ws:cur.ws,cats:cur.cats})}
function whereOpts(ws,extra){
  return [extra||null,...cats(ws).map(c=>h('optgroup',{label:c.name},subsOf(c).map(s=>h('option',{value:c.id+'|'+s.id},c.name+' › '+s.name))))];
}

// ---------- settings and view state
const SET=()=>({name:'Nikita',cap:[6,6,6,6,6,3,3],teach:[0,0,0,0,0,0,0],vibe:[0,0,0,0,0,0,0],dates:{},idleMin:0,semStart:'',semEnd:'',...(D.meta.get('settings')||{})});
const setS=p=>put('meta',{...SET(),...p,id:'settings'});
const TEACH=()=>{const t=D.meta.get('teaching');return t&&t.days?t:null}; // dated teaching sessions copied from the Teaching Calendar artifact
const teachMin=ds=>{const t=TEACH();return t?(+t.days[ds]||0):(+SET().teach[dow(ds)]||0)*60};
const dayO=ds=>(SET().dates||{})[ds]||null; // a one-off setting for a single date, overriding the weekly pattern
const capMin=ds=>{const o=dayO(ds);return (o&&o.cap!=null?+o.cap:(+SET().cap[dow(ds)]||0))*60};
const vibeMin=ds=>{const o=dayO(ds);return (o&&o.vibe!=null?+o.vibe:(+(SET().vibe||[])[dow(ds)]||0))*60}; // protected personal and family time
const avail=ds=>Math.max(0,capMin(ds)-teachMin(ds)-vibeMin(ds)); // minutes free for task work
let ui={ws:'work',hideDone:false,closed:{},open:{},nosb:false};
try{Object.assign(ui,JSON.parse(lsGet('secondbrain.ui','{}')))}catch(e){}
if(lsGet('secondbrain.space','')==='home'&&!lsGet('secondbrain.ui',''))ui.ws='home';
const saveUi=()=>lsSet('secondbrain.ui',JSON.stringify({ws:ui.ws,hideDone:ui.hideDone,closed:ui.closed,open:ui.open,nosb:ui.nosb}));
const V={route:'overview',F:{q:'',cat:'',status:'',dl:'',date:'',flag:''},sort:{key:'due',dir:1},qa:{},addT:{},cap:{text:''},log:{},tm:{},es:null,esId:null,an:{range:'week',group:'day',cat:'',sub:'',task:'',from:'',to:''},cal:{month:today().slice(0,7),day:''},ar:{q:''},cf:{},drawer:null,dt:{},after:null,tr:{range:'week'},newCat:{},newSub:{}};

// ---------- task logic
const REP={daily:'daily',weekly:'weekly',days10:'every 10 days',fortnightly:'every 2 weeks',threeweekly:'every 3 weeks',sixweekly:'every 6 weeks',monthly:'monthly',bimonthly:'every 2 months'};
const REPO=[['','Doesn’t repeat'],['daily','Repeats daily'],['weekly','Repeats weekly'],['days10','Repeats every 10 days'],['fortnightly','Repeats every 2 weeks'],['threeweekly','Repeats every 3 weeks'],['sixweekly','Repeats every 6 weeks'],['monthly','Repeats monthly'],['bimonthly','Repeats every 2 months']];
function stepDue(due,r){
  const d=parse(due),n={daily:1,weekly:7,days10:10,fortnightly:14,threeweekly:21,sixweekly:42}[r];
  if(n)d.setDate(d.getDate()+n);
  else if(r==='monthly'||r==='bimonthly'){const day=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+(r==='bimonthly'?2:1));d.setDate(Math.min(day,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()))}
  else return null;
  return dstr(d);
}
function nextDue(due,r){let n=stepDue(due,r),t=today(),i=0;while(n&&n<t&&i++<800)n=stepDue(n,r);return n}
const STL={todo:'To do',progress:'In progress',waiting:'Waiting for response',hold:'On hold',done:'Completed'};
const DLL={overdue:'Overdue',today:'Due today',soon:'Best by reached',upcoming:'Upcoming',nodate:'No date'};
const T=id=>D.tasks.get(id);
const status=t=>t.done?'done':(STL[t.status]&&t.status!=='done'?t.status:'todo');
function dlOf(t){const td=today();if(t.done)return null;if(!t.due)return 'nodate';if(t.due<td)return 'overdue';if(t.due===td)return 'today';return bestBy(t.due)<=td?'soon':'upcoming'}
const timer=()=>D.meta.get('timer')||null;
const elapsed=()=>{const tm=timer();return tm?(+tm.acc||0)+(tm.paused||!tm.run?0:(Date.now()-tm.run)/1000):0};
let SP=null; // seconds spent per task, rebuilt each draw
function spentMap(){if(SP)return SP;SP=new Map();D.sessions.forEach(s=>{if(s.taskId)SP.set(s.taskId,(SP.get(s.taskId)||0)+(+s.dur||0))});const tm=timer();if(tm&&tm.taskId)SP.set(tm.taskId,(SP.get(tm.taskId)||0)+elapsed());return SP}
const spentMin=id=>(spentMap().get(id)||0)/60;
const remMin=t=>t.done?0:(t.rem!=null?+t.rem:(t.est?Math.max(0,t.est-spentMin(t.id)):null));
const byDue=(a,b)=>(a.due?0:1)-(b.due?0:1)||String(a.due||'').localeCompare(String(b.due||''))||(a.created||0)-(b.created||0);
const order=(a,b)=>(a.done?1:0)-(b.done?1:0)||(b.star?1:0)-(a.star?1:0)||byDue(a,b);
const KIND={teach:'Paid teaching',consult:'Paid consultation',prep:'Preparation',mark:'Marking',admin:'Admin',other:'Other'};
function kindFor(cat,sub){const n=subName(cat,sub).toLowerCase();if(/prep/.test(n))return 'prep';if(/assess|mark/.test(n))return 'mark';if(/admin/.test(n))return 'admin';if(/consult/.test(n))return 'consult';if(/1-1|group|teach|class|lesson/.test(n))return 'teach';return 'other'}
const scat=s=>s.cat||(s.taskId&&T(s.taskId)?T(s.taskId).cat:null);
const ssub=s=>s.cat?s.sub:(s.taskId&&T(s.taskId)?T(s.taskId).sub:null);
const slabel=s=>s.taskId&&T(s.taskId)?T(s.taskId).text:(s.label||'Untitled session');

function addTask(o){
  const text=String(o.text||'').trim();if(!text)return null;
  const r=REP[o.repeat]&&o.due?o.repeat:null;
  return put('tasks',{id:uid(),text,cat:o.cat,sub:o.sub,done:!!o.done,doneAt:o.done?Date.now():null,status:o.done?'done':(o.status||'todo'),star:!!o.star,due:o.due||null,repeat:r,from:r&&o.from?'done':null,est:o.est||null,note:o.note||null,created:Date.now()});
}
function setDone(id,done){
  const t=T(id);if(!t)return;
  if(done){
    if(t.done)return;
    const tm=timer();if(tm&&tm.taskId===id)stopTimer();
    const p={done:true,doneAt:Date.now(),status:'done',prevStatus:status(t)};
    if(REP[t.repeat]&&t.due){
      const series=t.series||t.id;
      const nx={id:uid(),text:t.text,cat:t.cat,sub:t.sub,done:false,doneAt:null,status:'todo',star:!!t.star,due:t.from==='done'?stepDue(today(),t.repeat):nextDue(t.due,t.repeat),repeat:t.repeat,from:t.from||null,est:t.est||null,note:null,series,created:Date.now()};
      Object.assign(p,{repeat:null,wasRepeat:t.repeat,spawned:nx.id,series});
      patch('tasks',id,p);put('tasks',nx);
    }else patch('tasks',id,p);
  }else{
    const q={done:false,doneAt:null,archived:false,status:t.prevStatus&&t.prevStatus!=='done'?t.prevStatus:'todo'};
    if(t.spawned){const sp=T(t.spawned);if(sp&&!sp.done&&!spentMin(sp.id))del('tasks',sp.id);Object.assign(q,{repeat:t.wasRepeat||null,wasRepeat:null,spawned:null})}
    patch('tasks',id,q);
  }
}
function setStatus(id,st){
  const t=T(id);if(!t)return;
  if(st==='done'){setDone(id,true);return}
  if(t.done)setDone(id,false);
  const tm=timer();if(tm&&tm.taskId===id&&(st==='waiting'||st==='hold'))stopTimer(); // waiting time is never counted as work
  patch('tasks',id,{status:st});
}
function logTime(o){ // a manual session; o.min minutes
  const min=Math.round(o.min||0);if(min<=0)return null;
  const date=o.date||today();let start=null,end=null;
  if(o.time){const d=parse(date),p=o.time.split(':');d.setHours(+p[0]||0,+p[1]||0,0,0);start=d.getTime();end=start+min*60000}
  return put('sessions',{id:uid(),taskId:o.taskId||null,cat:o.cat||null,sub:o.sub||null,label:o.label||'',date,start,end,dur:min*60,note:o.note||'',kind:o.kind||kindFor(o.cat,o.sub),manual:true});
}

// ---------- the one global timer (state lives in the database, elapsed time is worked out from timestamps)
function stopTimer(endAt){
  const tm=timer();if(!tm)return;
  const end=endAt||Date.now(),sec=Math.max(0,Math.round((+tm.acc||0)+(tm.paused||!tm.run?0:(end-tm.run)/1000)));
  if(sec>=5)put('sessions',{id:'s'+tm.t0,taskId:tm.taskId||null,cat:tm.cat||null,sub:tm.sub||null,label:tm.label||'',date:dstr(new Date(tm.t0)),start:tm.t0,end,dur:sec,note:tm.note||'',kind:kindFor(tm.cat,tm.sub)});
  idleAsk=false;del('meta','timer');
}
function startTimer(o){
  const cur=timer(),now=Date.now();
  if(cur){ // only one timer at a time: bank the running one first
    const sec=Math.max(0,Math.round(elapsed()));
    if(sec>=5)put('sessions',{id:'s'+cur.t0,taskId:cur.taskId||null,cat:cur.cat||null,sub:cur.sub||null,label:cur.label||'',date:dstr(new Date(cur.t0)),start:cur.t0,end:now,dur:sec,note:cur.note||'',kind:kindFor(cur.cat,cur.sub)});
  }
  lastAct=now;idleAsk=false;
  put('meta',{id:'timer',taskId:o.taskId||null,cat:o.cat||null,sub:o.sub||null,label:o.label||'',t0:now,run:now,acc:0,paused:false,note:''});
  const t=o.taskId&&T(o.taskId);if(t&&!t.done&&status(t)!=='progress')patch('tasks',t.id,{status:'progress'});
}
const pauseTimer=()=>{if(timer()&&!timer().paused)patch('meta','timer',{acc:elapsed(),paused:true,run:null})};
const resumeTimer=()=>{if(timer()&&timer().paused){lastAct=Date.now();patch('meta','timer',{run:Date.now(),paused:false})}};
let lastAct=Date.now(),idleAsk=false;
['pointerdown','keydown','wheel','touchstart'].forEach(ev=>document.addEventListener(ev,()=>{lastAct=Date.now()},{passive:true}));
function drawTimer(){
  const bar=$('#timerbar'),tm=timer();bar.textContent='';
  bar.className=tm?(tm.paused?'paused':'run'):'';
  if(!tm){
    add(bar,[h('span',{class:'lab'},'Timer'),h('div',{class:'what'},h('b',null,'No timer running'),h('small',null,'Press ▶ on a task, or start one without a task.')),
      h('button',{class:'btn',type:'button',onclick:()=>startTimer({label:'Untitled session'})},'▶ Start timer')]);
    return;
  }
  add(bar,[h('span',{class:'lab'},tm.paused?'Paused':'Active timer'),
    h('div',{class:'what'},h('b',null,tm.taskId&&T(tm.taskId)?T(tm.taskId).text:(tm.label||'Untitled session')),h('small',null,tm.cat?names(tm):'No category yet. Assign it when you stop.')),
    h('span',{id:'tclock'},fmtClock(elapsed())),
    tm.paused?h('button',{class:'btn pri',type:'button',onclick:resumeTimer},'Resume'):h('button',{class:'btn',type:'button',onclick:pauseTimer},'Pause'),
    h('button',{class:'btn',type:'button',onclick:()=>stopTimer()},'Stop'),
    tm.taskId&&h('button',{class:'btn',type:'button',onclick:()=>openDrawer(tm.taskId)},'Open task'),
    idleAsk&&h('div',{id:'idle'},'No activity here for '+SET().idleMin+' minutes. Still working?',
      h('button',{class:'btn',type:'button',onclick:()=>{lastAct=Date.now();idleAsk=false;drawTimer()}},'Yes, keep going'),
      h('button',{class:'btn',type:'button',onclick:()=>stopTimer(lastAct)},'Stop at '+hm(lastAct)))]);
}
setInterval(()=>{
  const tm=timer(),c=$('#tclock');if(c&&tm)c.textContent=fmtClock(elapsed());
  $$('.liveclock').forEach(e=>{e.textContent=fmtClock(elapsed())});
  const im=+SET().idleMin||0;
  if(tm&&!tm.paused&&im>0&&!idleAsk&&Date.now()-lastAct>im*60000){idleAsk=true;drawTimer()}
},1000);

// ---------- toast with undo, CSV export
let undoFn=null,toastT=null;
function toast(msg,undo){undoFn=undo||null;$('#toastMsg').textContent=msg;$('#undo').hidden=!undo;$('#toast').hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>{$('#toast').hidden=true;undoFn=null},7000)}
$('#undo').addEventListener('click',()=>{const f=undoFn;undoFn=null;$('#toast').hidden=true;if(f)f()});
function removeTask(id){const t=T(id);if(!t)return;if(V.drawer===id)closeDrawer();del('tasks',id);toast('Task deleted',()=>put('tasks',t))}
function clearDone(){
  const list=[...D.tasks.values()].filter(t=>t.done&&!t.archived&&wsOf(t.cat)===ui.ws);if(!list.length)return;
  list.forEach(t=>patch('tasks',t.id,{archived:true}));
  toast(list.length+' done task'+(list.length===1?'':'s')+' moved to the archive',()=>list.forEach(t=>patch('tasks',t.id,{archived:false})));
}
const csvCell=v=>{v=v==null?'':String(v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
const toCsv=rows=>rows.map(r=>r.map(csvCell).join(',')).join('\r\n');
function tasksCsv(){
  const rows=[['id','workspace','category','subcategory','task','status','done_by','best_by','priority','repeat','estimate_min','spent_min','remaining_min','created','completed','archived','note']];
  D.tasks.forEach(t=>rows.push([t.id,wsName(wsOf(t.cat)),catName(t.cat),subName(t.cat,t.sub),t.text,STL[status(t)],t.due||'',t.due?bestBy(t.due):'',t.star?'yes':'',t.repeat||t.wasRepeat||'',t.est||'',Math.round(spentMin(t.id)),remMin(t)==null?'':Math.round(remMin(t)),t.created?new Date(t.created).toISOString():'',t.doneAt?new Date(t.doneAt).toISOString():'',t.archived?'yes':'',t.note||'']));
  return toCsv(rows);
}
function sessionsCsv(){
  const rows=[['id','date','start','end','duration_min','task','task_id','category','subcategory','type','note']];
  [...D.sessions.values()].sort((a,b)=>String(a.date).localeCompare(String(b.date))||(a.start||0)-(b.start||0)).forEach(s=>rows.push([s.id,s.date,s.start?hm(s.start):'',s.end?hm(s.end):'',Math.round((+s.dur||0)/6)/10,slabel(s),s.taskId||'',catName(scat(s)),subName(scat(s),ssub(s)),KIND[s.kind]||'',s.note||'']));
  return toCsv(rows);
}
async function exportCsv(filename,data){
  if(dl){try{await dl.save({filename,data});return}catch(e){}}
  const m=$('#modal');m.textContent='';
  const ta=h('textarea',{readonly:true,'aria-label':filename},data);
  m.append(h('div',null,h('b',null,filename),h('p',{class:'lead'},'Saving a file isn’t available in this view, so here is the CSV to copy.'),ta,
    h('div',{class:'rowf'},h('button',{class:'btn pri',type:'button',onclick:()=>{ta.select();try{navigator.clipboard.writeText(data).catch(()=>{})}catch(e){}}},'Copy'),h('button',{class:'btn',type:'button',onclick:()=>{m.hidden=true}},'Close'))));
  m.hidden=false;
}
