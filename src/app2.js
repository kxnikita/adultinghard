
// ---------- shared UI pieces
const card=(label,value,sub,fn,cls)=>h(fn?'button':'div',{class:'card'+(fn?'':' static')+(cls?' '+cls:''),type:fn?'button':null,onclick:fn},h('span',null,label),h('b',null,value),h('small',null,sub||''));
const panel=(title,kids,extra,cls)=>h('section',{class:'panel'+(cls?' '+cls:'')},h('h3',null,title,extra?h('small',null,extra):null),kids);
const empty=t=>h('p',{class:'empty'},t);
const pill=(cls,text)=>h('span',{class:'pill '+cls},text);
function hbars(items,fmt,none){
  if(!items.length)return empty(none||'Nothing to show yet.');
  const max=Math.max(...items.map(i=>i.value),1e-9);
  return items.map(i=>h(i.fn?'button':'div',{class:'hb',type:i.fn?'button':null,onclick:i.fn,title:i.title,style:i.color?'--a:'+i.color:null},
    h('span',{class:'nm'},i.color?h('i'):null,i.label),
    h('span',{class:'bar'},h('i',{style:'width:'+Math.min(100,(i.frac!=null?i.frac:i.value/max)*100)+'%'})),
    h('span',{class:'v'},i.text||fmt(i.value))));
}
function vbars(items,o){
  const max=Math.max(0,...items.map(i=>i.value)),top=o.time?Math.max(60,Math.ceil(max/60)*60):Math.max(2,Math.ceil(max/2)*2),fmt=o.time?fmtMin:String;
  const read=h('p',{class:'read','aria-live':'polite'},o.hint||'');
  const every=Math.ceil(items.length/16);
  return h('div',null,h('div',{class:'vb'},
    h('div',{class:'yax','aria-hidden':'true'},h('span',{style:'top:0'},fmt(top)),h('span',{style:'top:50%'},fmt(top/2)),h('span',{style:'top:100%'},'0')),
    h('div',{class:'cols'},items.map((i,n)=>h('button',{type:'button',class:'col'+(i.fn?' click':'')+(i.now?' now':''),'aria-label':i.desc,onclick:i.fn,onmouseenter:()=>{read.textContent=i.desc},onfocus:()=>{read.textContent=i.desc}},
      h('span',{class:'plot'},h('i',{style:'height:'+(i.value/top*100)+'%'})),h('span',{class:'dl'},n%every?' ':i.label))))),read);
}
const inp=(id,obj,key,a)=>h('input',{type:'text',...(a||{}),id,class:'live'+(a&&a.class?' '+a.class:''),value:obj[key]==null?'':obj[key],oninput:e=>{obj[key]=e.target.value;if(a&&a.re)render()},re:null});
const sel=(id,obj,key,opts,a)=>h('select',{...(a||{}),id,value:obj[key]==null?'':obj[key],onchange:e=>{obj[key]=e.target.value;render()}},opts.map(o=>Array.isArray(o)?h('option',{value:o[0]},o[1]):o));
const fl=(label,el,cls)=>h('label',{class:'f'+(cls?' '+cls:'')},label,el);
const go=r=>{if((location.hash||'#overview')==='#'+r)render();else location.hash='#'+r};
function goTasks(f){V.F={q:'',cat:'',status:'',dl:'',date:'',flag:'',...f};go('tasks')}

function row(t,o){
  o=o||{};const st=status(t),d=dlOf(t),sp=spentMin(t.id),tm=timer(),on=tm&&tm.taskId===t.id;
  const meta=[];
  if(t.due&&!t.done){const p=dueParts(t.due);meta.push(h('b',null,p[0]),p[1])}
  else if(t.done&&t.doneAt)meta.push('Completed '+nice(dstr(new Date(t.doneAt))));
  if(t.doOn&&!t.done)meta.push((meta.length?' · ':'')+'Plan: do '+nice(t.doOn));
  if(REP[t.repeat])meta.push((meta.length?' · ':'')+'↻ '+REP[t.repeat]+(t.from==='done'?' from completion':''));
  if(o.cat)meta.push((meta.length?' · ':'')+names(t));
  if(t.note)meta.push((meta.length?' · ':'')+'↳ '+t.note);
  return h('div',{class:'trow'+(t.done?' done':'')+(d==='overdue'?' late':''),style:'--a:'+color(t.cat)},
    h('input',{type:'checkbox',class:'ck',checked:!!t.done,'aria-label':'Done: '+t.text,onchange:e=>toggleDone(t.id,e.target.checked)}),
    h('button',{class:'tmain',type:'button',onclick:()=>openDrawer(t.id)},h('span',{class:'tt'},t.text),meta.length?h('span',{class:'tm'},meta):null),
    st!=='todo'&&st!=='done'?pill('s-'+st,STL[st]):null,
    (t.est||sp>=1)?h('span',{class:'tchip',title:'Time spent'+(t.est?' / estimate':'')},fmtMin(sp)+(t.est?' / '+fmtMin(t.est):'')):null,
    !t.done?h('button',{class:'ic'+(on?' on':''),type:'button','aria-label':on&&!tm.paused?'Pause timer':'Start timer',title:on&&!tm.paused?'Pause timer':'Start timer',
      onclick:()=>{if(on){if(tm.paused)resumeTimer();else pauseTimer()}else startTimer({taskId:t.id,cat:t.cat,sub:t.sub,label:t.text})}},on&&!tm.paused?'⏸':'▶'):null,
    h('button',{class:'ic star',type:'button','aria-pressed':String(!!t.star),'aria-label':t.star?'Remove priority':'Mark as priority',onclick:()=>patch('tasks',t.id,{star:!t.star})},t.star?'★':'☆'));
}
const rows=(list,o,none)=>list.length?list.map(t=>row(t,o)):empty(none||'Nothing here.');
function toggleDone(id,checked){setDone(id,checked);if(checked){V.after={id,note:(T(id)||{}).note||'',time:'',fu:false,futext:'',fudue:''};render()}else if(V.after&&V.after.id===id){V.after=null;render()}}
function quickAdd(pre){
  const q=V.qa;if(pre&&q.pre!==pre){q.pre=pre;q.where=pre}
  const first=cats(ui.ws)[0];if(!q.where||wsOf(q.where.split('|')[0])!==ui.ws||!catOf(q.where.split('|')[0]))q.where=first&&subsOf(first)[0]?first.id+'|'+subsOf(first)[0].id:'';
  const hint=q.due?'Best by '+nice(bestBy(q.due))+' · done by '+nice(q.due)+(REP[q.rep]?(q.from?' · next one counted from the day you tick it':' · then again done by '+nice(nextDue(q.due,q.rep))):''):(REP[q.rep]?'Pick a done-by date so this can repeat.':'');
  return h('form',{class:'panel rowf',id:'qa',autocomplete:'off',onsubmit:e=>{e.preventDefault();
      if(q.rep&&!q.due){V.refocus='qa-due';render();return}
      const w=(q.where||'').split('|');if(!w[0])return;
      if(addTask({text:q.text,cat:w[0],sub:w[1],due:q.due,repeat:q.rep,from:q.from,est:parseDur(q.est)})){q.text='';q.due='';q.rep='';q.est='';q.from=false;V.refocus='qa-text';render()}}},
    inp('qa-text',q,'text',{placeholder:'Add a task…',maxlength:300,'aria-label':'New task',class:'grow'}),
    sel('qa-where',q,'where',whereOpts(ui.ws),{'aria-label':'Category and sub-category'}),
    h('label',{class:'chk'},'Done by',inp('qa-due',q,'due',{type:'date',re:true})),
    inp('qa-est',q,'est',{placeholder:'Est. e.g. 1h30',size:11,'aria-label':'Estimated time'}),
    sel('qa-rep',q,'rep',REPO,{'aria-label':'Repeats'}),
    REP[q.rep]?h('label',{class:'chk'},h('input',{type:'checkbox',id:'qa-from',checked:!!q.from,onchange:e=>{q.from=e.target.checked;render()}}),'Count next from the day I tick it'):null,
    h('button',{class:'btn pri',type:'submit'},'Add'),
    hint?h('small',{class:'lead',style:'flex-basis:100%;margin:0'},hint):null);
}

// ---------- health: one entry per day (sleep is filed under the morning you woke up)
const HS=()=>({goal:'',metrics:[{id:'energy',name:'Energy',unit:'/5'},{id:'exercise',name:'Exercise',unit:'min'}],...(SET().health||{})});
const setH=p=>setS({health:{...HS(),...p}});
function sleepCalc(bed,wake){if(!bed||!wake)return null;const a=bed.split(':'),b=wake.split(':');let m=(+b[0]*60+ +b[1])-(+a[0]*60+ +a[1]);if(m<=0)m+=1440;return m}
const bedDateFor=(wakeDate,bed)=>bed&&bed<'12:00'?wakeDate:addDays(wakeDate,-1); // a bedtime after midnight is on the same date you woke
const stamp=(d,t)=>{const x=parse(d),p=t.split(':');x.setHours(+p[0],+p[1],0,0);return x.getTime()};
function sleepSpan(bedDate,bed,wakeDate,wake){if(!bed||!wake||!bedDate||!wakeDate)return sleepCalc(bed,wake);const m=Math.round((stamp(wakeDate,wake)-stamp(bedDate,bed))/60000);return m>0&&m<=2160?m:null}
function lieIn(wake,out){if(!wake||!out)return null;let m=sleepCalc(wake,out);return m!=null&&m<720?m:null} // minutes between waking and getting up
function parseSleep(v){v=String(v==null?'':v).trim();if(!v)return null;if(/^\d+(\.\d+)?$/.test(v)&&+v<=24)return Math.round(+v*60);return parseDur(v)}
const healthList=()=>[...D.health.values()].filter(x=>x&&x.date).sort((a,b)=>b.date.localeCompare(a.date));
function saveHealth(date,p){const cur=D.health.get(date)||{id:date,date};return put('health',{...cur,...p,id:date,date})}
function healthStats(){
  const td=today(),list=healthList(),win=n=>list.filter(x=>x.sleepMin&&x.date>addDays(td,-n)&&x.date<=td);
  const avg=a=>a.length?sum(a,x=>x.sleepMin)/a.length:null,w7=win(7),w30=win(30);
  const beds=w7.filter(x=>x.bed).map(x=>{const p=x.bed.split(':');return ((+p[0]*60+ +p[1])+720)%1440}); // measured from noon so times after midnight average sensibly
  let bedAvg=null;if(beds.length){const m=(Math.round(sum(beds)/beds.length)+720)%1440;bedAvg=pad(Math.floor(m/60))+':'+pad(m%60)}
  const goal=+HS().goal>0?+HS().goal*60:null;
  return {list,last:list.find(x=>x.sleepMin)||null,avg7:avg(w7),avg30:avg(w30),n7:w7.length,bedAvg,goal,met:goal?w7.filter(x=>x.sleepMin>=goal).length:null};
}
function sleepBars(days){
  const td=today(),by=D.health,items=[];
  for(let i=days-1;i>=0;i--){const d=addDays(td,-i),e=by.get(d),m=e&&e.sleepMin||0;items.push({label:fmtD(d,{weekday:'narrow'})+' '+parse(d).getDate(),value:m,now:i===0,desc:cap1(nice(d))+': '+(m?fmtMin(m)+' slept'+(e.bed&&e.wake?' ('+e.bed+' to '+e.wake+(e.out?', up at '+e.out:'')+')':'')+(e.quality?' · quality '+e.quality+'/5':''):'nothing logged')})}
  return vbars(items,{time:true,hint:'Point at a night for the details.'});
}
function healthPanel(){
  const s=healthStats(),td=today(),todayLogged=D.health.has(td)&&D.health.get(td).sleepMin;
  return panel('Health',[
    s.last?[h('div',{class:'rowf'},h('div',{class:'grow'},h('div',{style:'font:600 22px var(--display)'},fmtMin(s.last.sleepMin)),h('small',{class:'lead'},'slept '+(s.last.date===td?'last night':'on the night to '+nice(s.last.date))+(s.last.quality?' · quality '+s.last.quality+'/5':''))),
        h('div',null,h('div',{style:'font:600 16px var(--display)'},s.avg7?fmtMin(s.avg7):'–'),h('small',{class:'lead'},'7-day average'+(s.goal?' · goal '+fmtMin(s.goal):'')))),
      s.goal?h('div',{class:'meter'+(s.avg7&&s.avg7<s.goal?' over':''),title:'7-day average against your sleep goal'},h('i',{style:'width:'+Math.min(100,(s.avg7||0)/s.goal*100)+'%'})):null]
      :empty('No sleep logged yet.'),
    h('div',{class:'rowf',style:'margin-top:8px'},todayLogged?h('span',{class:'pill done'},'Last night logged'):h('span',{class:'pill today'},'Last night not logged yet'),h('span',{class:'grow'}),h('a',{class:'btn',href:'#health'},todayLogged?'Open Health':'Log sleep'))],
    'sleep');
}
function vHealth(c){
  const st=healthStats(),hs=HS(),F=V.hl=V.hl||{date:c.td};
  if(F.loaded!==F.date){const e=D.health.get(F.date)||{};F.loaded=F.date;F.bed=e.bed||'';F.wake=e.wake||'';F.out=e.out||'';F.bedDate=e.bedDate||bedDateFor(F.date,e.bed);F.bdTouched=!!e.bedDate&&e.bedDate!==bedDateFor(F.date,e.bed);F.dur=e.sleepMin&&!(e.bed&&e.wake)?fmtMin(e.sleepMin):'';F.quality=e.quality||0;F.note=e.note||'';F.vals={};hs.metrics.forEach(m=>{F.vals[m.id]=e.vals&&e.vals[m.id]!=null?String(e.vals[m.id]):''})}
  if(!F.bdTouched)F.bedDate=bedDateFor(F.date,F.bed);
  const calc=sleepSpan(F.bedDate,F.bed,F.date,F.wake),typed=parseSleep(F.dur),mins=typed||calc,lie=lieIn(F.wake,F.out),NM=V.nm=V.nm||{};
  const tag=t=>h('b',{style:'flex:0 0 132px;font-weight:500'},t);
  const startEdit=d=>{F.date=d;F.loaded=null;window.scrollTo(0,0);render()};
  return [h('h2',{class:'pg'},'Health'),h('p',{class:'lead'},'A private daily log. For each night, say when you went to bed, when you woke up and when you got out of bed.'),
    h('div',{class:'grid cards'},
      card('Last logged sleep',st.last?fmtMin(st.last.sleepMin):'–',st.last?cap1(nice(st.last.date))+(st.last.quality?' · quality '+st.last.quality+'/5':''):'nothing logged yet'),
      card('7-day average',st.avg7?fmtMin(st.avg7):'–',st.n7+' of 7 nights logged',null,st.goal&&st.avg7?(st.avg7>=st.goal?'ok':'amb'):''),
      card('30-day average',st.avg30?fmtMin(st.avg30):'–','nights with sleep logged'),
      card('Average bedtime',st.bedAvg||'–','last 7 days'),
      st.goal?card('Goal met',st.met+' of '+st.n7,'nights at '+fmtMin(st.goal)+' or more, last 7 days',null,st.n7&&st.met>=st.n7/2?'ok':'amb'):card('Sleep goal','–','set one below to track it')),
    h('div',{class:'grid g2'},
      panel('Log a night’s sleep',h('form',{class:'grid',autocomplete:'off',style:'gap:10px',onsubmit:e=>{e.preventDefault();
          const vals={};hs.metrics.forEach(m=>{const v=parseFloat(F.vals[m.id]);if(!isNaN(v))vals[m.id]=v});
          if(!mins&&!F.quality&&!Object.keys(vals).length&&!(F.note||'').trim()){V.refocus='hl-bed';render();return}
          saveHealth(F.date,{bedDate:F.bed?F.bedDate:null,bed:F.bed||null,wake:F.wake||null,out:F.out||null,sleepMin:mins||null,inBedMin:mins&&lie!=null?mins+lie:null,quality:F.quality||null,vals,note:(F.note||'').trim()||null});
          toast('Saved for '+nice(F.date));F.loaded=null;render()}},
        h('div',{class:'rowf'},tag('1. Went to bed'),h('input',{type:'date',id:'hl-bdate',class:'live',value:F.bedDate,max:F.date,'aria-label':'Date you went to bed',oninput:e=>{F.bedDate=e.target.value;F.bdTouched=true;render()}}),inp('hl-bed',F,'bed',{type:'time',re:true,'aria-label':'Time you went to bed'})),
        h('div',{class:'rowf'},tag('2. Woke up'),inp('hl-date',F,'date',{type:'date',re:true,max:c.td,'aria-label':'Date you woke up'}),inp('hl-wake',F,'wake',{type:'time',re:true,'aria-label':'Time you woke up'})),
        h('div',{class:'rowf'},tag('3. Got out of bed'),inp('hl-out',F,'out',{type:'time',re:true,'aria-label':'Time you got out of bed'}),h('small',{class:'lead',style:'margin:0'},'optional, same morning')),
        h('p',{class:'lead',style:'margin:0;color:var(--ink)'},mins?['Asleep ',h('b',null,fmtMin(mins)),F.bed&&F.wake?' · '+fmtD(F.bedDate,{weekday:'short',day:'numeric',month:'short'})+' '+F.bed+' to '+fmtD(F.date,{weekday:'short',day:'numeric',month:'short'})+' '+F.wake:'',lie!=null?' · up '+fmtMin(lie)+' after waking · '+fmtMin(mins+lie)+' in bed':'',st.goal?(mins>=st.goal?' · at or above your goal':' · '+fmtMin(st.goal-mins)+' under your goal'):'',mins>960?h('span',{style:'color:var(--amber)'},' · that’s over 16 hours, so check the dates'):null]:'Fill in when you went to bed and when you woke up. It’s saved under the date you woke up.'),
        h('div',{class:'rowf'},tag('Sleep quality'),[1,2,3,4,5].map(n=>h('button',{type:'button',class:'chip'+(F.quality===n?' on':''),style:'padding:6px 11px','aria-pressed':String(F.quality===n),'aria-label':'Quality '+n+' of 5',onclick:()=>{F.quality=F.quality===n?0:n;render()}},n)),h('small',{class:'lead',style:'margin:0'},'1 poor, 5 great')),
        h('div',{class:'rowf'},hs.metrics.map(m=>fl(m.name+(m.unit?' ('+m.unit+')':''),inp('hl-m-'+m.id,F.vals,m.id,{size:7,inputmode:'decimal'}))),fl('Note',inp('hl-note',F,'note',{maxlength:300}),'grow')),
        h('div',{class:'rowf'},h('button',{class:'btn pri',type:'submit'},'Save'),h('span',{class:'grow'}),fl('Don’t know the times? Hours slept',inp('hl-dur',F,'dur',{size:8,placeholder:calc?fmtMin(calc):'e.g. 7.5',re:true})))),D.health.has(F.date)?'editing '+nice(F.date):'saved under the date you woke'),
      panel('Sleep, last 14 nights',st.list.some(x=>x.sleepMin)?sleepBars(14):empty('Log a few nights to see the pattern.'),st.goal?'goal '+fmtMin(st.goal):''),
      hs.metrics.map(m=>{const items=[];for(let i=13;i>=0;i--){const d=addDays(c.td,-i),e=D.health.get(d),v=e&&e.vals&&e.vals[m.id]!=null?+e.vals[m.id]:0;items.push({label:fmtD(d,{weekday:'narrow'})+' '+parse(d).getDate(),value:v,now:i===0,desc:cap1(nice(d))+': '+(e&&e.vals&&e.vals[m.id]!=null?v+' '+(m.unit||''):'nothing logged')})}
        return panel(m.name+', last 14 days',items.some(x=>x.value)?vbars(items,{hint:'Point at a day for the figure.'}):empty('Nothing logged for '+m.name+' yet.'),m.unit||'')})),
    h('h3',{class:'subh',style:'margin-top:16px;cursor:default'},'Log'),
    h('div',{class:'tw'},h('table',null,h('thead',null,h('tr',null,h('th',null,'Woke on'),h('th',null,'Bed'),h('th',null,'Woke'),h('th',null,'Up'),h('th',{class:'num'},'Asleep'),h('th',{class:'num'},'In bed'),h('th',{class:'num'},'Quality'),hs.metrics.map(m=>h('th',{class:'num'},m.name)),h('th',null,'Note'),h('th',null))),
      h('tbody',null,st.list.slice(0,60).map(e=>h('tr',null,h('td',null,cap1(nice(e.date))),h('td',null,e.bed||'–'),h('td',null,e.wake||'–'),h('td',null,e.out||'–'),h('td',{class:'num'},e.sleepMin?fmtMin(e.sleepMin):'–'),h('td',{class:'num'},e.inBedMin?fmtMin(e.inBedMin):'–'),h('td',{class:'num'},e.quality?e.quality+'/5':'–'),
        hs.metrics.map(m=>h('td',{class:'num'},e.vals&&e.vals[m.id]!=null?e.vals[m.id]:'–')),h('td',null,e.note||''),
        h('td',null,h('button',{class:'btn',type:'button',onclick:()=>startEdit(e.date)},'Edit'),' ',h('button',{class:'btn danger',type:'button','aria-label':'Delete the entry for '+e.date,onclick:()=>{del('health',e.id);toast('Entry deleted',()=>put('health',e))}},'Delete')))))),
      st.list.length?null:h('p',{class:'empty',style:'padding:12px'},'Nothing logged yet.')),
    h('div',{class:'grid g2',style:'margin-top:12px'},
      panel('What you track',[h('div',{class:'rowf'},fl('Sleep goal (hours a night, optional)',h('input',{type:'number',id:'hs-goal',min:0,max:14,step:.5,value:hs.goal,style:'width:120px',onchange:e=>setH({goal:e.target.value})}))),
        hs.metrics.map(m=>h('div',{class:'sess'},h('b',null,m.name),h('span',{class:'n'},m.unit||''),h('button',{class:'btn danger',type:'button',onclick:()=>setH({metrics:HS().metrics.filter(x=>x.id!==m.id)})},'Stop tracking'))),
        h('form',{class:'rowf',autocomplete:'off',style:'margin-top:8px',onsubmit:e=>{e.preventDefault();const n=(NM.name||'').trim();if(!n)return;let id=slug(n),k=2;while(HS().metrics.some(x=>x.id===id))id=slug(n)+'-'+k++;setH({metrics:HS().metrics.concat([{id,name:n.slice(0,30),unit:(NM.unit||'').trim().slice(0,12)}])});NM.name='';NM.unit='';F.loaded=null;render()}},
          inp('nm-name',NM,'name',{placeholder:'Track something else, e.g. Steps',maxlength:30,class:'grow'}),inp('nm-unit',NM,'unit',{placeholder:'unit',size:6,maxlength:12}),h('button',{class:'btn',type:'submit'},'Add')),
        h('p',{class:'lead',style:'margin:8px 0 0'},'Stopping a measure hides it; what you already logged is kept.')]),
      panel('Export',[h('p',{class:'lead'},'Your health log as a CSV file.'),h('button',{class:'btn',type:'button',onclick:()=>{const ms=HS().metrics,rows=[['woke_date','bed_date','bed','wake','out_of_bed','asleep_min','in_bed_min','quality'].concat(ms.map(m=>m.name),['note'])];healthList().reverse().forEach(e=>rows.push([e.date,e.bedDate||'',e.bed||'',e.wake||'',e.out||'',e.sleepMin||'',e.inBedMin||'',e.quality||''].concat(ms.map(m=>e.vals&&e.vals[m.id]!=null?e.vals[m.id]:''),[e.note||''])));exportCsv('second-brain-health.csv',toCsv(rows))}},'Health CSV')]))];
}

// ---------- keep in mind: one short list of things to remember that are not tasks
function addNote(text,cat){text=String(text||'').trim();if(!text)return null;return put('notes',{id:uid(),text:text.slice(0,300),cat:cat&&catOf(cat)?cat:null,created:Date.now(),gone:false})}
function mindPanel(catId){
  const M=V.mind=V.mind||{},id='mind-'+(catId||'all');
  let list=[...D.notes.values()].filter(n=>!n.gone&&(catId?n.cat===catId:(!n.cat||wsOf(n.cat)===ui.ws))).sort((a,b)=>(b.created||0)-(a.created||0));
  const more=!M.all&&list.length>5?list.length-5:0;if(more)list=list.slice(0,5);
  return panel('Keep in mind',[
    list.length?list.map(n=>h('div',{class:'trow',style:'--a:'+(n.cat?color(n.cat):'var(--hud)')},
      h('span',{class:'tmain',style:'cursor:default;border-left:2px solid var(--a);padding-left:8px'},h('span',{class:'tt'},n.text),n.cat&&!catId?h('span',{class:'tm'},catName(n.cat)):null),
      h('button',{class:'ic',type:'button','aria-label':'No longer needed: '+n.text,title:'No longer needed',onclick:()=>{patch('notes',n.id,{gone:true});toast('Cleared',()=>patch('notes',n.id,{gone:false}))}},'×'))):empty('Nothing to keep in mind right now.'),
    more?h('button',{class:'btn',type:'button',style:'margin-top:6px',onclick:()=>{M.all=true;render()}},'Show '+more+' more'):null,
    h('form',{class:'add',autocomplete:'off',style:'gap:6px',onsubmit:e=>{e.preventDefault();if(addNote(M[id],catId||M.cat)){M[id]='';V.refocus=id;render()}}},
      inp(id,M,id,{placeholder:'+ Something to keep in mind',maxlength:300,'aria-label':'Something to keep in mind'}),
      catId?null:sel('mind-cat',M,'cat',[['','General'],...cats(ui.ws).map(k=>[k.id,k.name])],{'aria-label':'About',style:'max-width:120px'}))],
    'not tasks, nothing to tick');
}

// ---------- sidebar, breadcrumb, routing
const PAGES={overview:'Overview',inbox:'AI Inbox',tasks:'All Tasks',time:'Time Tracker',calendar:'Calendar',planner:'Workload Planner',analytics:'Analytics',health:'Health',archive:'Completed Archive',settings:'Settings'};
function readRoute(){
  let r=(location.hash||'').slice(1)||'overview';
  r={dashboard:'overview',table:'tasks',all:'tasks',weeks:'calendar',today:'calendar'}[r]||r;
  if(catOf(r))r='c-'+r;
  return r;
}
function parseRoute(r){
  if(r.indexOf('s-')===0){const p=r.slice(2).split('--');return {page:'cat',cat:p[0],sub:p[1]}}
  if(r.indexOf('c-')===0)return {page:'cat',cat:r.slice(2)};
  return {page:PAGES[r]?r:'overview'};
}
function onHash(){
  V.route=readRoute();const p=parseRoute(V.route);
  if(p.page==='cat'&&catOf(p.cat)&&catOf(p.cat).ws!==ui.ws){ui.ws=catOf(p.cat).ws;saveUi()}
  $('#app').classList.remove('sbopen');window.scrollTo(0,0);render();
}
window.addEventListener('hashchange',onHash);
$('#sbBtn').addEventListener('click',()=>{
  if(window.matchMedia('(max-width:760px)').matches)$('#app').classList.toggle('sbopen');
  else{ui.nosb=!ui.nosb;saveUi();$('#app').classList.toggle('nosb',ui.nosb)}
});
$('#app').addEventListener('click',e=>{if(e.target.id==='app')$('#app').classList.remove('sbopen')});
$('#mMenu').addEventListener('click',()=>$('#app').classList.toggle('sbopen'));
$('#mAdd').addEventListener('click',()=>{V.sh=V.sh||{mode:'add'};V.sh.open=!V.sh.open;if(V.sh.open)V.refocus=V.sh.mode==='log'||V.sh.mode==='sleep'?null:V.sh.mode==='mind'?'sh-mind':'sh-text';render()});
const PHONE=window.matchMedia('(max-width:760px)');try{PHONE.addEventListener('change',()=>render())}catch(e){}
document.addEventListener('click',e=>{if($('#app').classList.contains('sbopen')&&!e.target.closest('#side')&&!e.target.closest('#mMenu')&&!e.target.closest('#sbBtn'))$('#app').classList.remove('sbopen')});
function drawSide(){
  const side=$('#side'),sync=$('#sync'),p=parseRoute(V.route);side.textContent='';
  const link=(r,label,extra)=>h('a',{href:'#'+r,'aria-current':V.route===r?'page':null},label,extra);
  const openBy={};D.tasks.forEach(t=>{if(!t.done&&!t.archived){openBy[t.cat]=(openBy[t.cat]||0)+1;openBy[t.cat+'|'+t.sub]=(openBy[t.cat+'|'+t.sub]||0)+1}});
  add(side,[h('h1',null,'My Workspace'),
    (hierRaw().ws||DEF.ws).map(w=>h('button',{class:'wsb',type:'button','aria-pressed':String(ui.ws===w.id&&p.page!=='health'),onclick:()=>{ui.ws=w.id;saveUi();if(p.page==='cat'||p.page==='health')go('overview');else render()}},w.name)),
    h('a',{href:'#health',class:'wsl','aria-current':V.route==='health'?'page':null},'Health'),
    h('h2',null,wsName(ui.ws)),
    Object.keys(PAGES).filter(k=>k!=='health').map(k=>link(k,PAGES[k])),
    h('h2',null,ui.ws==='work'?'Schools':'Categories'),
    cats(ui.ws).map(c=>{
      const isOpen=!!ui.open[c.id]||(p.page==='cat'&&p.cat===c.id);
      return [h('a',{href:'#c-'+c.id,'aria-current':V.route==='c-'+c.id?'page':null,style:'--a:'+c.color},h('span',{class:'dot'}),c.name,
          h('span',{class:'n'},openBy[c.id]||''),
          h('button',{class:'exp',type:'button','aria-label':(isOpen?'Collapse ':'Expand ')+c.name,'aria-expanded':String(isOpen),onclick:e=>{e.preventDefault();e.stopPropagation();ui.open[c.id]=!isOpen;saveUi();render()}},isOpen?'▾':'▸')),
        isOpen?h('div',{class:'subs'},subsOf(c).map(s=>link('s-'+c.id+'--'+s.id,s.name,h('span',{class:'n'},openBy[c.id+'|'+s.id]||'')))):null];
    }),
    cats(ui.ws).length?null:h('p',{class:'empty',style:'margin:4px 8px'},'No categories yet. Add some in Settings.'),
    sync]);
}
function drawCrumb(){
  const c=$('#crumb'),p=parseRoute(V.route);c.textContent='';
  if(p.page==='health'){c.append(h('b',null,'Health'));return}
  const parts=[h('a',{href:'#overview'},wsName(ui.ws))];
  if(p.page==='cat'){
    if(p.sub){parts.push(h('a',{href:'#c-'+p.cat},catName(p.cat)));parts.push(h('b',null,subName(p.cat,p.sub)))}
    else parts.push(h('b',null,catName(p.cat)));
  }else parts.push(h('b',null,PAGES[p.page]));
  parts.forEach((x,i)=>{if(i)c.append('›');c.append(x)});
}

// ---------- per-draw context
function mk(){
  const td=today(),ws=ui.ws,all=[...D.tasks.values()].filter(t=>wsOf(t.cat)===ws),vis=all.filter(t=>!t.archived),open=vis.filter(t=>!t.done);
  const w1s=monOf(td),w1e=addDays(w1s,6),w2s=addDays(w1s,7),w2e=addDays(w1s,13);
  const sess=[...D.sessions.values()],tm=timer();
  if(tm)sess.push({id:'live',taskId:tm.taskId,cat:tm.cat,sub:tm.sub,label:tm.label,date:dstr(new Date(tm.t0)),start:tm.t0,end:Date.now(),dur:elapsed(),live:true,kind:kindFor(tm.cat,tm.sub)});
  const wsess=sess.filter(s=>{const c=scat(s);return c?wsOf(c)===ws:true});
  return {td,ws,all,vis,open,w1s,w1e,w2s,w2e,sess:wsess};
}
const mins=list=>sum(list,s=>(+s.dur||0)/60);
const estText=list=>{const e=sum(list,t=>remMin(t)||0),n=list.filter(t=>remMin(t)==null).length;return (e?fmtMin(e)+' est.':'No estimates')+(n&&e?' · '+n+' without':'')};
function groupMin(list,keyFn){const m=new Map();list.forEach(s=>{const k=keyFn(s);m.set(k,(m.get(k)||0)+(+s.dur||0)/60)});return m}
function similarEst(t){ // median actual time of completed tasks in the same sub-category
  const a=[...D.tasks.values()].filter(x=>x.done&&x.id!==t.id&&x.cat===t.cat&&x.sub===t.sub).map(x=>spentMin(x.id)).filter(m=>m>=1);
  return a.length>=3?{min:Math.round(median(a)),n:a.length}:null;
}
function loadPlan(c,days){ // estimated remaining minutes placed on each task's best-by day (overdue work lands on today)
  const m=new Map();let undated=0,noEst=[];
  c.open.forEach(t=>{const st=status(t);if(st==='hold')return;const r=remMin(t);if(r==null){noEst.push(t);return}if(!r)return;
    if(!t.due&&!t.doOn){undated+=r;return}
    let d=t.doOn||bestBy(t.due);if(d<c.td)d=c.td;m.set(d,(m.get(d)||0)+r)});
  const out=[];for(let i=0;i<days;i++){const d=addDays(c.td,i);out.push({d,need:m.get(d)||0,avail:avail(d)})}
  return {days:out,undated,noEst,m};
}

// ---------- Overview
function vOverview(c){
  const s=SET(),hr=new Date().getHours(),td=c.td;
  const over=c.open.filter(t=>t.due&&t.due<td),tod=c.open.filter(t=>t.due===td),wk=c.open.filter(t=>t.due&&t.due<=c.w1e);
  const sToday=c.sess.filter(x=>x.date===td),sWeek=c.sess.filter(x=>x.date>=c.w1s&&x.date<=c.w1e);
  const done7=c.all.filter(t=>t.done&&t.doneAt&&t.doneAt>=Date.now()-7*864e5);
  const pk=t=>t.doOn||(t.due?bestBy(t.due):'9999');
  const pri=c.open.filter(t=>t.star||(t.due&&bestBy(t.due)<=td)||(t.doOn&&t.doOn<=td)).sort((a,b)=>pk(a).localeCompare(pk(b))||(a.rank||99)-(b.rank||99)||(b.star?1:0)-(a.star?1:0)).slice(0,8);
  // do I have enough time this week?
  const plan=loadPlan(c,14),left=plan.days.filter(x=>x.d<=c.w1e),need=sum(left,x=>x.need),have=Math.max(0,sum(left,x=>x.avail)-mins(sToday)),noEstWk=wk.filter(t=>remMin(t)==null).length;
  const bySchool=groupMin(sWeek,x=>scat(x)||''),bySub=groupMin(sWeek,x=>(scat(x)||'')+'|'+(ssub(x)||''));
  const tm=timer();
  // tasks due per day, next 14 days
  const bars=plan.days.map((x,i)=>{const l=c.open.filter(t=>t.due===x.d);return {label:fmtD(x.d,{weekday:'narrow'})+' '+parse(x.d).getDate(),value:l.length,now:i===0,
    desc:cap1(nice(x.d))+': '+l.length+(l.length===1?' task':' tasks')+(l.length?' · '+l.slice(0,3).map(t=>t.text).join('; ')+(l.length>3?'; +'+(l.length-3)+' more':''):''),fn:()=>goTasks({date:x.d})}});
  const ev=[];c.vis.forEach(t=>{if(t.created)ev.push({t,at:t.created,v:'Added'});if(t.done&&t.doneAt)ev.push({t,at:t.doneAt,v:'Completed'})});
  c.sess.forEach(x=>{if(!x.live&&x.end)ev.push({s:x,at:x.end,v:'Logged '+fmtMin(x.dur/60)})});
  ev.sort((a,b)=>b.at-a.at);
  const agoT=ms=>{const m=Math.round((Date.now()-ms)/60000);return m<1?'just now':m<60?m+' min ago':m<1440?Math.round(m/60)+' h ago':fmtD(dstr(new Date(ms)))};
  return [
    h('h2',{class:'pg'},'Good '+(hr<12?'morning':hr<18?'afternoon':'evening')+(s.name?', '+s.name:'')+'.'),
    h('p',{class:'lead'},new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'})),
    capturePanel(),
    h('div',{class:'grid cards'},
      card('Overdue',over.length,estText(over),()=>goTasks({dl:'overdue'}),over.length?'bad':''),
      card('Due today',tod.length,estText(tod),()=>goTasks({dl:'today'}),tod.length?'amb':''),
      card('This week',wk.length,estText(wk),()=>goTasks({dl:'week'})),
      card('Open tasks',c.open.length,estText(c.open),()=>goTasks({status:'open'})),
      card('Completed',done7.length,'in the last 7 days',()=>go('archive'),'ok'),
      card('Logged today',fmtMin(mins(sToday)),fmtMin(mins(sWeek))+' this week',()=>go('time'),'ok')),
    tm?h('section',{class:'panel hero rowf'},h('div',{class:'grow'},h('span',{class:'pill s-progress'},tm.paused?'Timer paused':'Active timer'),h('div',{style:'font-weight:500;margin-top:4px'},tm.taskId&&T(tm.taskId)?T(tm.taskId).text:(tm.label||'Untitled session')),h('small',{class:'lead'},tm.cat?names(tm):'No category yet')),
        h('span',{class:'liveclock',style:'font:600 26px var(--display);color:var(--hud);font-variant-numeric:tabular-nums'},fmtClock(elapsed())),
        tm.paused?h('button',{class:'btn pri',type:'button',onclick:resumeTimer},'Resume'):h('button',{class:'btn',type:'button',onclick:pauseTimer},'Pause'),h('button',{class:'btn',type:'button',onclick:()=>stopTimer()},'Stop')):null,
    h('div',{class:'grid g2',style:'margin-top:10px'},
      panel('What needs doing',rows(pri,{cat:true},'Nothing overdue, due or starred. A clear day.'),'planned for today, overdue, due, at best-by, or starred'),
      mindPanel(),
      healthPanel(),
      panel('Do I have enough time this week?',[
        h('div',{style:'font:600 20px var(--display)'},need<=have?fmtMin(have-need)+' to spare':'Short by '+fmtMin(need-have)),
        h('div',{class:'meter'+(need>have?' over':''),title:'Estimated work against free hours'},h('i',{style:'width:'+Math.min(100,have?need/have*100:(need?100:0))+'%'})),
        h('p',{class:'lead',style:'margin:0'},fmtMin(need)+' of estimated work is due by Sunday, against '+fmtMin(have)+' of free working time left (after teaching, Vibe Time and what you’ve logged today).'),
        noEstWk?h('button',{class:'pill today',type:'button',style:'margin-top:8px',onclick:()=>goTasks({dl:'week',flag:'noest'})},noEstWk+' due this week '+(noEstWk===1?'has':'have')+' no estimate, so this is an undercount'):null,
        h('p',{style:'margin:8px 0 0'},h('a',{href:'#planner',style:'color:var(--hud)'},'Open the workload planner'))],'how long it will take'),
      panel('Where my time went this week',hbars(cats(ui.ws,true).map(k=>({label:k.name,color:k.color,value:bySchool.get(k.id)||0,fn:()=>go('c-'+k.id)})).concat(bySchool.get('')?[{label:'Unassigned',value:bySchool.get(''),fn:()=>go('time')}]:[]),fmtMin),fmtMin(mins(sWeek))+' logged'),
      panel('Time by sub-category this week',hbars([...bySub].filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,7).map(x=>{const p=x[0].split('|');return {label:p[0]?names({cat:p[0],sub:p[1]}):'Unassigned',color:p[0]?color(p[0]):null,value:x[1]}}),fmtMin,'No time logged this week yet. Start a timer on a task, or log time in the Time Tracker.')),
      panel('Upcoming deadlines',rows(c.open.filter(t=>t.due).sort(byDue).slice(0,6),{cat:true},'Nothing with a date is waiting.')),
      panel('Progress by category',hbars(cats(ui.ws).map(k=>{const m=c.vis.filter(t=>t.cat===k.id),d=m.filter(t=>t.done).length,o=m.filter(t=>!t.done);return {label:k.name,color:k.color,value:d,frac:m.length?d/m.length:0,text:o.length+' open · '+fmtMin(sum(o,t=>remMin(t)||0)),fn:()=>go('c-'+k.id),title:d+' of '+m.length+' done'}}),String),'share of tasks done'),
      panel('Due in the next 14 days',vbars(bars,{hint:'Point at a day to see its tasks; select it to list them.'})),
      panel('Recent activity',ev.length?ev.slice(0,7).map(e=>h('div',{class:'trow'},h('button',{class:'tmain',type:'button',onclick:()=>{const id=e.t?e.t.id:e.s.taskId;if(id&&T(id))openDrawer(id);else go('time')}},h('span',{class:'tt'},e.t?e.t.text:slabel(e.s)),h('span',{class:'tm'},e.v+' · '+agoT(e.at)+' · '+names(e.t||{cat:scat(e.s),sub:ssub(e.s)}))))):empty('No activity yet.'))),
    h('h3',{class:'subh',style:'margin-top:16px;cursor:default'},'Quick task entry'),
    quickAdd()
  ];
}

// ---------- a school / category dashboard with its task lists
function subSection(c,cat,s){
  const key=cat.id+'|'+s.id,closed=!!ui.closed[key];
  let list=c.vis.filter(t=>t.cat===cat.id&&t.sub===s.id).sort(order);const open=list.filter(t=>!t.done);
  if(ui.hideDone)list=open;
  const aid='add-'+cat.id+'--'+s.id;
  return h('section',{class:'panel subp',style:'--a:'+cat.color},
    h('button',{class:'subh',type:'button','aria-expanded':String(!closed),onclick:()=>{ui.closed[key]=!closed;saveUi();render()}},h('span',null,s.name),h('span',null,(open.length?open.length+' open · '+fmtMin(sum(open,t=>remMin(t)||0))+' ':'')+(closed?'▸':'▾'))),
    closed?null:[list.map(t=>row(t)),
      h('form',{class:'add',autocomplete:'off',onsubmit:e=>{e.preventDefault();if(addTask({text:V.addT[key],cat:cat.id,sub:s.id})){V.addT[key]='';V.refocus=aid;render()}}},
        inp(aid,V.addT,key,{placeholder:'+ Add to '+s.name,maxlength:300,'aria-label':'Add a task to '+s.name}))]);
}
function vCat(c,p){
  const cat=catOf(p.cat);if(!cat)return [empty('That category no longer exists.')];
  const mine=c.vis.filter(t=>t.cat===cat.id&&(!p.sub||t.sub===p.sub)),open=mine.filter(t=>!t.done),done=c.all.filter(t=>t.done&&t.cat===cat.id&&(!p.sub||t.sub===p.sub));
  const sess=c.sess.filter(x=>scat(x)===cat.id&&(!p.sub||ssub(x)===p.sub)),wk=sess.filter(x=>x.date>=c.w1s&&x.date<=c.w1e);
  const both=done.filter(t=>t.est&&spentMin(t.id)>=1),est=sum(both,t=>t.est),act=sum(both,t=>spentMin(t.id));
  const bySub=groupMin(sess,x=>ssub(x)||''),tm=timer(),live=tm&&tm.cat===cat.id&&(!p.sub||tm.sub===p.sub);
  const subs=subsOf(cat).filter(s=>!p.sub||s.id===p.sub);
  return [
    h('div',{class:'rowf'},h('h2',{class:'pg grow',style:'color:'+cat.color},cat.name+(p.sub?' › '+subName(cat.id,p.sub):'')),
      h('button',{class:'btn',type:'button',onclick:()=>startTimer({cat:cat.id,sub:p.sub||(subs[0]&&subs[0].id)||null,label:cat.name+' work'})},'▶ Start timer here'),
      h('label',{class:'chk'},h('input',{type:'checkbox',checked:ui.hideDone,onchange:e=>{ui.hideDone=e.target.checked;saveUi();render()}}),'Hide done'),
      h('a',{class:'btn',href:'#settings'},'Edit categories')),
    h('div',{class:'grid cards'},
      card('Open',open.length,estText(open),()=>goTasks({cat:cat.id,status:'open'})),
      card('Completed',done.length,'all time',()=>go('archive')),
      card('Outstanding',fmtMin(sum(open,t=>remMin(t)||0)),open.filter(t=>remMin(t)==null).length+' without an estimate',()=>goTasks({cat:cat.id,flag:'noest'})),
      card('Time spent',fmtMin(mins(sess)),fmtMin(mins(wk))+' this week',()=>go('analytics')),
      card('Estimate vs actual',both.length?fmtMin(act):'–',both.length?'against '+fmtMin(est)+' estimated, '+both.length+' completed':'needs completed tasks with both',null,both.length&&act>est*1.15?'amb':'')),
    live?h('section',{class:'panel hero rowf'},pill('s-progress','Active session'),h('span',{class:'grow'},tm.taskId&&T(tm.taskId)?T(tm.taskId).text:tm.label),h('span',{class:'liveclock',style:'font:600 18px var(--display);color:var(--hud)'},fmtClock(elapsed()))):null,
    h('div',{class:'grid g2',style:'margin:10px 0'},
      p.sub?null:panel('Time across sub-categories',hbars(subsOf(cat,true).map(s=>({label:s.name,value:bySub.get(s.id)||0})).filter(x=>x.value>0),fmtMin,'No time recorded for '+cat.name+' yet.'),'all time'),
      mindPanel(cat.id),
      panel('Upcoming deadlines',rows(open.filter(t=>t.due).sort(byDue).slice(0,5),null,'Nothing with a date is waiting.')),
      panel('Recently completed',rows(done.sort((a,b)=>(b.doneAt||0)-(a.doneAt||0)).slice(0,5),null,'Nothing completed yet.'))),
    h('div',{class:'grid'},subs.map(s=>subSection(c,cat,s))),
    h('h3',{class:'subh',style:'margin-top:16px;cursor:default'},'Quick task entry'),
    quickAdd(cat.id+'|'+(p.sub||(subs[0]&&subs[0].id)||''))
  ];
}

// ---------- All tasks: searchable, sortable, filterable table
function matchF(t,c){
  const F=V.F,q=F.q.trim().toLowerCase();
  if(F.cat&&t.cat!==F.cat)return false;
  if(F.date&&(t.done||t.due!==F.date))return false;
  if(q&&(t.text+' '+names(t)+' '+(t.note||'')).toLowerCase().indexOf(q)<0)return false;
  if(F.flag==='noest'&&(t.done||remMin(t)!=null))return false;
  if(F.flag==='star'&&!t.star)return false;
  if(F.dl){const d=dlOf(t);if(F.dl==='week'){if(t.done||!t.due||t.due>c.w1e)return false}else if(d!==F.dl)return false}
  if(F.status==='open')return !t.done;
  return !F.status||status(t)===F.status;
}
function vTasks(c){
  const F=V.F,S=V.sort;
  let list=c.vis.filter(t=>matchF(t,c));if(ui.hideDone&&F.status!=='done')list=list.filter(t=>!t.done);
  const SO=['progress','todo','waiting','hold','done'];
  list.sort((a,b)=>{const d=S.dir;
    if(S.key==='text')return d*a.text.localeCompare(b.text);
    if(S.key==='cat')return d*names(a).localeCompare(names(b))||byDue(a,b);
    if(S.key==='status')return d*(SO.indexOf(status(a))-SO.indexOf(status(b)))||byDue(a,b);
    if(S.key==='est')return d*((a.est||0)-(b.est||0));
    if(S.key==='spent')return d*(spentMin(a.id)-spentMin(b.id));
    return (a.due?0:1)-(b.due?0:1)||d*String(a.due||'').localeCompare(String(b.due||''))||(a.created||0)-(b.created||0)});
  const th=(key,label,cls)=>h('th',{class:cls,'aria-sort':S.key===key?(S.dir>0?'ascending':'descending'):'none'},h('button',{type:'button',onclick:()=>{if(S.key===key)S.dir=-S.dir;else{S.key=key;S.dir=1}render()}},label));
  const tm=timer();
  return [h('h2',{class:'pg'},'All tasks'),
    PHONE.matches?null:quickAdd(),
    h('div',{class:'rowf',style:'margin:12px 0 6px'},
      inp('f-q',F,'q',{type:'search',placeholder:'Search tasks, categories or comments','aria-label':'Search tasks',re:true,class:'grow'}),
      sel('f-cat',F,'cat',[['','All categories'],...cats(ui.ws).map(k=>[k.id,k.name])],{'aria-label':'Category'}),
      sel('f-status',F,'status',[['','Any status'],['open','All open'],['todo','To do'],['progress','In progress'],['waiting','Waiting for response'],['hold','On hold'],['done','Completed']],{'aria-label':'Status'}),
      sel('f-dl',F,'dl',[['','Any deadline'],['overdue','Overdue'],['today','Due today'],['soon','Best by reached'],['week','Done by this week'],['upcoming','Upcoming'],['nodate','No date']],{'aria-label':'Deadline'}),
      sel('f-flag',F,'flag',[['','Everything'],['noest','No estimate'],['star','Priority']],{'aria-label':'More filters'}),
      h('button',{class:'btn',type:'button',onclick:()=>{V.F={q:'',cat:'',status:'',dl:'',date:'',flag:''};render()}},'Clear filters')),
    h('div',{class:'rowf',style:'margin-bottom:8px'},h('span',{class:'lead grow',style:'margin:0'},'Showing '+list.length+' of '+c.vis.length+' tasks'+(F.date?' · done by '+nice(F.date):'')+' · '+fmtMin(sum(list,t=>remMin(t)||0))+' estimated remaining'),
      h('label',{class:'chk'},h('input',{type:'checkbox',checked:ui.hideDone,onchange:e=>{ui.hideDone=e.target.checked;saveUi();render()}}),'Hide done'),
      h('button',{class:'btn',type:'button',onclick:clearDone},'Clear done to archive'),
      h('button',{class:'btn',type:'button',onclick:()=>exportCsv('second-brain-tasks.csv',tasksCsv())},'Export CSV')),
    PHONE.matches?h('section',{class:'panel'},rows(list.slice(0,250),{cat:true},'No tasks match these filters.')):
    h('div',{class:'tw'},h('table',null,
      h('thead',null,h('tr',null,h('th',null,'✓'),th('text','Task'),th('cat','Category'),th('due','Done by'),th('status','Status'),th('est','Est.','num'),th('spent','Spent','num'),h('th',null))),
      h('tbody',null,list.map(t=>{const d=dlOf(t),on=tm&&tm.taskId===t.id;return h('tr',{class:t.done?'done':''},
        h('td',null,h('input',{type:'checkbox',checked:!!t.done,'aria-label':'Done: '+t.text,onchange:e=>toggleDone(t.id,e.target.checked)})),
        h('td',{class:'tx'},h('button',{class:'lnk',type:'button',onclick:()=>openDrawer(t.id)},(t.star?'★ ':'')+t.text),t.note?h('small',null,t.note):null),
        h('td',null,names(t)),
        h('td',null,t.due?[cap1(nice(t.due)),h('small',null,'Best by '+nice(bestBy(t.due)))]:'–'),
        h('td',null,pill(t.done?'done':'s-'+status(t),STL[status(t)]),d&&d!=='upcoming'&&d!=='nodate'?[' ',pill(d,DLL[d])]:null),
        h('td',{class:'num'},t.est?fmtMin(t.est):'–'),
        h('td',{class:'num'},spentMin(t.id)>=1?fmtMin(spentMin(t.id)):'–'),
        h('td',null,t.done?null:h('button',{class:'ic'+(on?' on':''),type:'button','aria-label':'Start timer',onclick:()=>{if(on){if(tm.paused)resumeTimer();else pauseTimer()}else startTimer({taskId:t.id,cat:t.cat,sub:t.sub,label:t.text})}},on&&!tm.paused?'⏸':'▶')))}))),
      list.length?null:h('p',{class:'empty',style:'padding:12px'},'No tasks match these filters.'))];
}
