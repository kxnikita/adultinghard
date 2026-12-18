
// ---------- time sessions: rows and the edit form
function taskOpts(c,catId){return [['','No task']].concat(c.vis.filter(t=>!catId||t.cat===catId).sort((a,b)=>(a.done?1:0)-(b.done?1:0)||a.text.localeCompare(b.text)).slice(0,300).map(t=>[t.id,(t.done?'✓ ':'')+t.text.slice(0,70)]))}
function sessRow(s,c,o){
  o=o||{};
  if(V.esId===s.id&&V.es){
    const E=V.es,cid=(E.where||'').split('|')[0];
    return h('form',{class:'panel rowf',autocomplete:'off',style:'margin:6px 0',onsubmit:e=>{e.preventDefault();
        const min=parseDur(E.dur);if(!min){V.refocus='es-dur';render();return}
        const w=(E.where||'').split('|'),tk=E.task&&T(E.task);let start=null,end=null;
        if(E.time){const d=parse(E.date||s.date),p=E.time.split(':');d.setHours(+p[0]||0,+p[1]||0,0,0);start=d.getTime();end=start+min*60000}
        patch('sessions',s.id,{date:E.date||s.date,start,end,dur:min*60,taskId:tk?tk.id:null,cat:tk?tk.cat:(w[0]||null),sub:tk?tk.sub:(w[1]||null),kind:E.kind||'other',note:E.note||''});
        V.esId=null;V.es=null;render()}},
      fl('Date',inp('es-date',E,'date',{type:'date'})),fl('Start (optional)',inp('es-time',E,'time',{type:'time'})),fl('Duration',inp('es-dur',E,'dur',{size:8,placeholder:'45m'})),
      fl('Category',sel('es-where',E,'where',whereOpts(ui.ws,h('option',{value:''},'Unassigned')))),
      fl('Task',sel('es-task',E,'task',taskOpts(c,cid),{style:'max-width:220px'})),
      fl('Type',sel('es-kind',E,'kind',Object.keys(KIND).map(k=>[k,KIND[k]]))),
      fl('Note',inp('es-note',E,'note',{maxlength:300}),'grow'),
      h('button',{class:'btn pri',type:'submit'},'Save'),h('button',{class:'btn',type:'button',onclick:()=>{V.esId=null;V.es=null;render()}},'Cancel'));
  }
  const tk=s.taskId&&T(s.taskId),cid=scat(s);
  return h('div',{class:'sess'},
    h('span',{class:'d'},(o.noDate?'':cap1(nice(s.date))+' · ')+(s.live?'running now':s.start?hm(s.start)+'–'+hm(s.end):'manual entry')),
    h('b',{style:'font-variant-numeric:tabular-nums'},fmtMin(s.dur/60)),
    o.noTask?null:h('span',null,tk?h('button',{class:'lnk',style:'all:unset;cursor:pointer',type:'button',onclick:()=>openDrawer(tk.id)},tk.text):slabel(s),' ',cid?h('small',{style:'color:'+color(cid)},names({cat:cid,sub:ssub(s)})):pill('today','Unassigned')),
    h('span',{class:'n'},(KIND[s.kind]||'')+(s.note?' · '+s.note:'')),
    s.live?null:[h('button',{class:'btn',type:'button',onclick:()=>{V.esId=s.id;V.es={date:s.date,time:s.start?hm(s.start):'',dur:fmtMin(s.dur/60),where:s.cat?s.cat+'|'+(s.sub||''):'',task:s.taskId||'',kind:s.kind||'other',note:s.note||''};render()}},cid?'Edit':'Assign'),
      h('button',{class:'btn danger',type:'button','aria-label':'Delete this time entry',onclick:()=>{del('sessions',s.id);toast('Time entry deleted',()=>put('sessions',s))}},'Delete')]);
}

// ---------- Time tracker
function vTime(c){
  const tm=timer(),L=V.log,M=V.tm;if(!L.date)L.date=c.td;
  const r=V.tr.range,from=r==='today'?c.td:r==='week'?c.w1s:r==='month'?c.td.slice(0,8)+'01':'0000';
  const list=c.sess.filter(s=>s.date>=from).sort((a,b)=>String(b.date).localeCompare(String(a.date))||(b.start||0)-(a.start||0));
  const days=[...new Set(list.map(s=>s.date))];
  return [h('h2',{class:'pg'},'Time tracker'),
    h('div',{class:'grid g2'},
      panel(tm?'Running now':'Start a timer',tm?[
          h('div',{style:'font-weight:500'},tm.taskId&&T(tm.taskId)?T(tm.taskId).text:(tm.label||'Untitled session')),
          h('div',{class:'liveclock',style:'font:600 34px var(--display);color:var(--hud);font-variant-numeric:tabular-nums'},fmtClock(elapsed())),
          h('div',{class:'rowf'},tm.paused?h('button',{class:'btn pri',type:'button',onclick:resumeTimer},'Resume'):h('button',{class:'btn',type:'button',onclick:pauseTimer},'Pause'),h('button',{class:'btn',type:'button',onclick:()=>stopTimer()},'Stop and save')),
          h('div',{class:'rowf',style:'margin-top:8px'},
            tm.taskId?null:fl('Category',h('select',{id:'tm-cat',value:tm.cat?tm.cat+'|'+(tm.sub||''):'',onchange:e=>{const w=e.target.value.split('|');patch('meta','timer',{cat:w[0]||null,sub:w[1]||null})}},whereOpts(ui.ws,h('option',{value:''},'Decide later')))),
            fl('Session note',h('input',{type:'text',id:'tm-note',value:tm.note||'',maxlength:300,placeholder:'What are you working on?',onchange:e=>patch('meta','timer',{note:e.target.value})}),'grow')),
          h('p',{class:'lead',style:'margin:8px 0 0'},'Started '+hm(tm.t0)+'. Paused time is not counted. Only one timer runs at a time.')]
        :h('form',{class:'rowf',autocomplete:'off',onsubmit:e=>{e.preventDefault();const tk=M.task&&T(M.task),w=(M.where||'').split('|');
            startTimer(tk?{taskId:tk.id,cat:tk.cat,sub:tk.sub,label:tk.text}:{label:(M.label||'').trim()||'Untitled session',cat:w[0]||null,sub:w[1]||null});M.label='';M.task=''}},
          fl('On a task',sel('tm-task',M,'task',taskOpts({vis:c.open}),{style:'max-width:260px'})),
          fl('Or just describe it',inp('tm-label',M,'label',{placeholder:'e.g. Clearing email',maxlength:120})),
          fl('Category (optional)',sel('tm-where',M,'where',whereOpts(ui.ws,h('option',{value:''},'Decide later')))),
          h('button',{class:'btn pri',type:'submit'},'▶ Start'))),
      panel('Log time by hand',h('form',{class:'rowf',autocomplete:'off',onsubmit:e=>{e.preventDefault();const min=parseDur(L.dur);if(!min){V.refocus='lg-dur';render();return}
            const tk=L.task&&T(L.task),w=(L.where||'').split('|');
            logTime({min,date:L.date,time:L.time,taskId:tk?tk.id:null,cat:tk?tk.cat:(w[0]||null),sub:tk?tk.sub:(w[1]||null),label:tk?tk.text:(L.label||''),note:L.note});
            L.dur='';L.note='';L.label='';L.time='';render()}},
          fl('Date',inp('lg-date',L,'date',{type:'date'})),fl('Start (optional)',inp('lg-time',L,'time',{type:'time'})),fl('Duration',inp('lg-dur',L,'dur',{size:8,placeholder:'45m, 1h30'})),
          fl('Task (optional)',sel('lg-task',L,'task',taskOpts(c),{style:'max-width:240px'})),
          L.task?null:fl('Category (optional)',sel('lg-where',L,'where',whereOpts(ui.ws,h('option',{value:''},'Assign later')))),
          L.task?null:fl('What was it?',inp('lg-label',L,'label',{maxlength:120})),
          fl('Note',inp('lg-note',L,'note',{maxlength:300})),
          h('button',{class:'btn pri',type:'submit'},'Log time')),'no task needed')),
    h('div',{class:'rowf',style:'margin:14px 0 6px'},h('h3',{class:'subh grow',style:'cursor:default;padding:0'},'Time log · '+fmtMin(mins(list))),
      sel('tr-range',V.tr,'range',[['today','Today'],['week','This week'],['month','This month'],['all','All time']],{'aria-label':'Period'}),
      h('button',{class:'btn',type:'button',onclick:()=>exportCsv('second-brain-time-log.csv',sessionsCsv())},'Export CSV')),
    days.length?days.map(d=>{const ds=list.filter(s=>s.date===d);return panel(cap1(nice(d)),ds.map(s=>sessRow(s,c,{noDate:true})),fmtMin(mins(ds)))}):h('section',{class:'panel'},empty('No time recorded in this period. Start a timer, or log time by hand above.'))];
}

// ---------- Calendar, with this week and next week
function vCalendar(c){
  const C=V.cal,first=C.month+'-01',start=monOf(first),cells=[];
  for(let i=0;i<42;i++)cells.push(addDays(start,i));
  const shift=n=>{const d=parse(first);d.setMonth(d.getMonth()+n);C.month=dstr(d).slice(0,7);render()};
  const byDay=new Map();c.vis.forEach(t=>{if(t.due){if(!byDay.has(t.due))byDay.set(t.due,[]);byDay.get(t.due).push(t)}});
  const logged=groupMin(c.sess,s=>s.date);
  const inWk=(t,a,b)=>t.due&&t.due>=a&&t.due<=b;
  const thisWk=c.open.filter(t=>(t.due&&t.due<=c.w1e)||(t.star&&!inWk(t,c.w2s,c.w2e))).sort(byDue),nextWk=c.open.filter(t=>inWk(t,c.w2s,c.w2e)).sort(byDue);
  const span=(a,b)=>fmtD(a,{day:'numeric',month:a.slice(5,7)===b.slice(5,7)?undefined:'short'})+'–'+fmtD(b,{day:'numeric',month:'short'});
  const sel0=C.day?(byDay.get(C.day)||[]).slice().sort(order):null;
  return [h('div',{class:'rowf'},h('h2',{class:'pg grow'},parse(first).toLocaleDateString('en-GB',{month:'long',year:'numeric'})),
      h('button',{class:'btn',type:'button',onclick:()=>shift(-1)},'‹ Previous'),h('button',{class:'btn',type:'button',onclick:()=>{C.month=c.td.slice(0,7);C.day=c.td;render()}},'Today'),h('button',{class:'btn',type:'button',onclick:()=>shift(1)},'Next ›')),
    h('p',{class:'lead'},'Tasks sit on their done-by date. Select a day to see its tasks.'),
    h('div',{class:'cal'},['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=>h('div',{class:'hd'},d)),
      cells.map(d=>{const l=(byDay.get(d)||[]).slice().sort(order),lg=logged.get(d);
        return h('button',{type:'button',class:'day'+(d.slice(0,7)!==C.month?' out':'')+(d===c.td?' now':'')+(d===C.day?' sel':''),'aria-label':fmtD(d)+': '+l.length+' tasks',onclick:()=>{C.day=d;render()}},
          h('b',null,parse(d).getDate()+(lg?' · '+fmtMin(lg):'')),l.slice(0,3).map(t=>h('span',{class:t.done?'dn':'',style:'--a:'+color(t.cat)},t.text)),l.length>3?h('span',{style:'--a:transparent;color:var(--mute)'},'+'+(l.length-3)+' more'):null)})),
    sel0?panel(cap1(nice(C.day)),rows(sel0,{cat:true},'No tasks are due on this day.'),sel0.length+' due · '+fmtMin(logged.get(C.day)||0)+' logged'):null,
    h('div',{class:'grid g2',style:'margin-top:12px'},
      panel('This week',rows(thisWk,{cat:true},'Nothing to be done by this week. Star a task to pin it here.'),span(c.w1s,c.w1e)),
      panel('Next week',rows(nextWk,{cat:true},'Nothing to be done by next week yet.'),span(c.w2s,c.w2e)))];
}

// ---------- Workload planner
function capEditor(){
  const s=SET(),D7=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],tc=TEACH(),w0=monOf(today()),wk=D7.map((d,i)=>addDays(w0,i));
  const cell=(key,i)=>h('td',null,h('input',{type:'number',id:'cap-'+key+i,min:0,max:24,step:.5,value:s[key][i],'aria-label':D7[i]+({cap:' working hours',teach:' teaching hours',vibe:' Vibe Time hours'})[key],onchange:e=>{const a=SET()[key].slice();a[i]=Math.max(0,+e.target.value||0);setS({[key]:a})}}));
  const hrs=m=>Math.round(m/6)/10+'h';
  return [h('div',{class:'tw'},h('table',{class:'capt'},h('thead',null,h('tr',null,h('th',null),D7.map((d,i)=>h('th',null,d+(tc?' '+parse(wk[i]).getDate():''))),h('th',{class:'num'},'Week'))),
    h('tbody',null,h('tr',null,h('td',null,'Working hours'),D7.map((d,i)=>cell('cap',i)),h('td',{class:'num'},sum(s.cap,x=>+x||0)+'h')),
      tc?h('tr',null,h('td',null,'Scheduled teaching this week'),wk.map(d=>h('td',{class:'num',title:(tc.ev&&tc.ev[d]||[]).join('\n')||'Nothing scheduled'},teachMin(d)?hrs(teachMin(d)):'–')),h('td',{class:'num'},hrs(sum(wk,teachMin))))
        :h('tr',null,h('td',null,'Of which scheduled teaching'),D7.map((d,i)=>cell('teach',i)),h('td',{class:'num'},sum(s.teach,x=>+x||0)+'h')),
      h('tr',null,h('td',null,'Vibe Time',h('small',null,'personal and family')),D7.map((d,i)=>cell('vibe',i)),h('td',{class:'num'},sum(s.vibe,x=>+x||0)+'h')),
      h('tr',null,h('td',null,'Free for prep, marking, admin'),wk.map(d=>h('td',{class:'num'},hrs(avail(d)))),h('td',{class:'num'},hrs(sum(wk,avail))))))),
    tc?h('p',{class:'lead',style:'margin:8px 0 0'},'Teaching hours come from your “'+tc.source+'” artifact, day by day, as copied on '+fmtD(dstr(new Date(tc.syncedAt)),{day:'numeric',month:'short',year:'numeric'})+' (sessions through '+fmtD(tc.to,{day:'numeric',month:'short',year:'numeric'})+'). If that calendar changes, ask Claude to refresh it here.'):null];
}
function capCalendar(c,need){
  const P=V.pc=V.pc||{month:c.td.slice(0,7),day:'',f:{}},first=P.month+'-01',start=monOf(first),cells=[],tc=TEACH();
  for(let i=0;i<42;i++)cells.push(addDays(start,i));
  const shift=n=>{const d=parse(first);d.setMonth(d.getMonth()+n);P.month=dstr(d).slice(0,7);render()};
  const hrs=m=>Math.round(m/6)/10+'h';
  const pick=d=>{const o=dayO(d)||{};P.day=d;P.f={cap:o.cap!=null?String(o.cap):'',vibe:o.vibe!=null?String(o.vibe):'',label:o.label||''};V.refocus='pc-vibe';render()};
  const save=clear=>{const all={...(SET().dates||{})},e={},F=P.f;
    if(!clear){if(String(F.cap).trim()!=='')e.cap=Math.max(0,Math.min(24,+F.cap||0));if(String(F.vibe).trim()!=='')e.vibe=Math.max(0,Math.min(24,+F.vibe||0));if((F.label||'').trim())e.label=F.label.trim().slice(0,60)}
    if(Object.keys(e).length)all[P.day]=e;else delete all[P.day];
    setS({dates:all});if(clear)P.f={cap:'',vibe:'',label:''};toast(clear?'Back to the weekly pattern':'Saved for '+fmtD(P.day))};
  const d0=P.day,wd=d0?SET():null;
  return panel('Capacity by date',[
    h('div',{class:'rowf',style:'margin-bottom:8px'},h('b',{class:'grow',style:'font:600 16px var(--display)'},parse(first).toLocaleDateString('en-GB',{month:'long',year:'numeric'})),
      h('button',{class:'btn',type:'button',onclick:()=>shift(-1)},'‹ Previous'),h('button',{class:'btn',type:'button',onclick:()=>{P.month=c.td.slice(0,7);render()}},'This month'),h('button',{class:'btn',type:'button',onclick:()=>shift(1)},'Next ›')),
    h('div',{class:'tw',style:'border:0;background:none'},h('div',{class:'cal',style:'min-width:620px'},['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=>h('div',{class:'hd'},d)),
      cells.map(d=>{const o=dayO(d),t=teachMin(d),v=vibeMin(d),f=avail(d),n=d>=c.td?(need.get(d)||0):0;
        return h('button',{type:'button',class:'day pcd'+(d.slice(0,7)!==P.month?' out':'')+(d===c.td?' now':'')+(d===P.day?' sel':'')+(o?' set':''),'aria-label':fmtD(d)+': '+hrs(f)+' free'+(v?', '+hrs(v)+' Vibe Time':'')+(t?', '+hrs(t)+' teaching':''),onclick:()=>pick(d)},
          h('b',null,parse(d).getDate()+(o&&o.label?' · '+o.label:'')),t?h('span',null,'Teach '+hrs(t)):null,v?h('span',{class:'vb'},'Vibe '+hrs(v)):null,h('span',{class:'fr'},'Free '+hrs(f)),n?h('span',{class:n>f?'ov':''},'Need '+hrs(n)):null)}))),
    d0?h('form',{class:'rowf',autocomplete:'off',style:'margin-top:10px;border-top:1px solid var(--line);padding-top:10px',onsubmit:e=>{e.preventDefault();save(false)}},
        h('b',{style:'flex-basis:100%'},fmtD(d0,{weekday:'long',day:'numeric',month:'long',year:'numeric'})),
        fl('Vibe Time (hours)',inp('pc-vibe',P.f,'vibe',{type:'number',min:0,max:24,step:.5,placeholder:'usual: '+(+(wd.vibe||[])[dow(d0)]||0),style:'width:120px'})),
        fl('Working hours',inp('pc-cap',P.f,'cap',{type:'number',min:0,max:24,step:.5,placeholder:'usual: '+(+wd.cap[dow(d0)]||0),style:'width:120px'})),
        fl('Label (optional)',inp('pc-label',P.f,'label',{placeholder:'e.g. Family day',maxlength:60})),
        h('button',{class:'btn pri',type:'submit'},'Save for this date'),dayO(d0)?h('button',{class:'btn',type:'button',onclick:()=>save(true)},'Use the weekly pattern'):null,
        tc&&tc.ev&&tc.ev[d0]?h('p',{class:'lead',style:'flex-basis:100%;margin:0'},'Teaching: '+tc.ev[d0].join(' · ')):null)
      :h('p',{class:'lead',style:'margin:8px 0 0'},'Select a date to set Vibe Time or working hours for that day only, such as a family day or a day off. Dates you’ve set are outlined in green.')],
    'set one-off days');
}
function vPlanner(c){
  const plan=loadPlan(c,14),wk=x=>x.d<=c.w1e,w1=plan.days.filter(wk),w2=plan.days.filter(x=>x.d>=c.w2s&&x.d<=c.w2e);
  const tot=a=>({need:sum(a,x=>x.need),avail:sum(a,x=>x.avail)}),t1=tot(w1),t2=tot(w2);
  const over=plan.days.filter(x=>x.need>x.avail&&x.need>0);
  const bySchool=cats(ui.ws).map(k=>{const o=c.open.filter(t=>t.cat===k.id);return {label:k.name,color:k.color,value:sum(o,t=>remMin(t)||0),text:fmtMin(sum(o,t=>remMin(t)||0))+' · '+o.filter(t=>remMin(t)==null).length+' no est.',fn:()=>goTasks({cat:k.id,status:'open'})}});
  // longer tasks: walk back from the best-by day through free hours to find when to start
  const starts=c.open.filter(t=>t.due&&remMin(t)>=90&&status(t)!=='hold').map(t=>{let need=remMin(t),d=bestBy(t.due)<c.td?c.td:bestBy(t.due),n=0;
    while(n++<120){need-=avail(d);if(need<=0||d<=c.td)break;d=addDays(d,-1)}
    return {t,start:d,late:need>0}}).sort((a,b)=>a.start.localeCompare(b.start)).slice(0,8);
  const weekCard=(label,t)=>card(label,fmtMin(t.need),t.need>t.avail?'Over by '+fmtMin(t.need-t.avail)+' · '+fmtMin(t.avail)+' free':fmtMin(t.avail)+' free · '+fmtMin(t.avail-t.need)+' to spare',null,t.need>t.avail?'bad':'ok');
  return [h('h2',{class:'pg'},'Workload planner'),
    h('p',{class:'lead'},'Each task’s remaining estimate is placed on its best-by day and compared with your free working hours. Teaching hours and Vibe Time are taken out first so they aren’t counted twice. Tasks on hold are left out.'),
    h('div',{class:'grid cards'},weekCard('Needed this week',t1),weekCard('Needed next week',t2),
      card('Overloaded days',over.length,over.length?over.slice(0,3).map(x=>fmtD(x.d,{weekday:'short',day:'numeric'})).join(', '):'none in the next 14 days',null,over.length?'bad':'ok'),
      card('No estimate',plan.noEst.length,'open tasks not counted',()=>goTasks({flag:'noest'}),plan.noEst.length?'amb':''),
      card('Undated work',fmtMin(plan.undated),'estimated, no done-by date',()=>goTasks({dl:'nodate'}))),
    panel('Your working capacity',[capEditor(),h('p',{class:'lead',style:'margin:8px 0 0'},'Hours per day. Vibe Time is protected time for yourself and family: like teaching, it is taken out of your working hours before anything is planned. Change any figure and everything on this page recalculates.')]),
    capCalendar(c,plan.m),
    h('div',{class:'grid g2',style:'margin-top:10px'},
      panel('Next 14 days',h('div',{class:'tw',style:'border:0'},h('table',null,h('thead',null,h('tr',null,h('th',null,'Day'),h('th',{class:'num'},'Teaching'),h('th',{class:'num'},'Vibe'),h('th',{class:'num'},'Free'),h('th',{class:'num'},'Needed'),h('th',null))),
        h('tbody',null,plan.days.map(x=>h('tr',null,h('td',null,h('button',{class:'lnk',type:'button',onclick:()=>goTasks({date:addDays(x.d,1)})},cap1(nice(x.d))+(dayO(x.d)&&dayO(x.d).label?' · '+dayO(x.d).label:'')),TEACH()&&TEACH().ev&&TEACH().ev[x.d]?h('small',null,TEACH().ev[x.d].join(' · ')):null),h('td',{class:'num'},teachMin(x.d)?fmtMin(teachMin(x.d)):'–'),h('td',{class:'num'},vibeMin(x.d)?fmtMin(vibeMin(x.d)):'–'),h('td',{class:'num'},fmtMin(x.avail)),h('td',{class:'num'},x.need?fmtMin(x.need):'–'),
          h('td',null,x.need>x.avail?pill('overdue','Over by '+fmtMin(x.need-x.avail)):x.need?pill('done','Fits'):null))))))),
      panel('Outstanding workload by '+(ui.ws==='work'?'school':'category'),hbars(bySchool,fmtMin)),
      panel('When to start longer tasks',starts.length?starts.map(o=>h('div',{class:'trow'},h('button',{class:'tmain',type:'button',onclick:()=>openDrawer(o.t.id)},h('span',{class:'tt'},o.t.text),h('span',{class:'tm'},fmtMin(remMin(o.t))+' left · done by '+nice(o.t.due)+' · '+names(o.t))),
          pill(o.late?'overdue':o.start<=c.td?'today':'soon',o.late?'Not enough free time':o.start<=c.td?'Start today':'Start by '+nice(o.start)))):empty('No open tasks with 1h30 or more left and a done-by date.'),'1h30 or more remaining'),
      panel('Tasks without a time estimate',plan.noEst.length?plan.noEst.sort(byDue).slice(0,10).map(t=>{const sg=similarEst(t);return h('div',{class:'trow'},h('button',{class:'tmain',type:'button',onclick:()=>openDrawer(t.id)},h('span',{class:'tt'},t.text),h('span',{class:'tm'},names(t)+(t.due?' · done by '+nice(t.due):''))),
          sg?h('button',{class:'btn',type:'button',title:'Median of '+sg.n+' completed tasks in this sub-category',onclick:()=>patch('tasks',t.id,{est:sg.min})},'Use '+fmtMin(sg.min)):null)}):empty('Every open task has an estimate.'),plan.noEst.length>10?'first 10 of '+plan.noEst.length:''))];
}

// ---------- Analytics
function rangeOf(a,c){
  const td=c.td,s=SET(),m0=td.slice(0,8)+'01';
  const pm=()=>{const d=parse(m0);d.setMonth(d.getMonth()-1);const f=dstr(d);d.setMonth(d.getMonth()+1);d.setDate(0);return [f,dstr(d)]};
  switch(a.range){
    case 'today':return [td,td];case 'week':return [c.w1s,c.w1e];case 'lastweek':return [addDays(c.w1s,-7),addDays(c.w1s,-1)];
    case 'month':{const d=parse(m0);d.setMonth(d.getMonth()+1);d.setDate(0);return [m0,dstr(d)]}
    case 'lastmonth':return pm();
    case 'semester':if(s.semStart&&s.semEnd)return [s.semStart,s.semEnd];return +td.slice(5,7)<=6?[td.slice(0,4)+'-01-01',td.slice(0,4)+'-06-30']:[td.slice(0,4)+'-07-01',td.slice(0,4)+'-12-31'];
    case 'custom':return [a.from||'0000-01-01',a.to||'9999-12-31'];
    default:return ['0000-01-01','9999-12-31'];
  }
}
function vAnalytics(c){
  const A=V.an,[from,to]=rangeOf(A,c);
  if(A.cat&&!catOf(A.cat))A.cat='';
  const inF=(cid,sid,tid)=>(!A.cat||cid===A.cat)&&(!A.sub||sid===A.sub)&&(!A.task||tid===A.task);
  const sess=c.sess.filter(s=>s.date>=from&&s.date<=to&&inF(scat(s),ssub(s),s.taskId));
  const doneT=c.all.filter(t=>t.done&&t.doneAt&&inF(t.cat,t.sub,t.id)&&dstr(new Date(t.doneAt))>=from&&dstr(new Date(t.doneAt))<=to);
  const total=mins(sess);
  // time and completions per day / week / month
  const keyOf=d=>A.group==='month'?d.slice(0,7):A.group==='week'?monOf(d):d;
  const lab=k=>A.group==='month'?parse(k+'-01').toLocaleDateString('en-GB',{month:'short'}):A.group==='week'?fmtD(k,{day:'numeric',month:'short'}):fmtD(k,{day:'numeric'});
  const full=k=>A.group==='month'?parse(k+'-01').toLocaleDateString('en-GB',{month:'long',year:'numeric'}):A.group==='week'?'Week of '+fmtD(k):cap1(nice(k));
  const dates=[...sess.map(s=>s.date),...doneT.map(t=>dstr(new Date(t.doneAt)))].sort();
  let keys=[];
  if(dates.length){let a=from<dates[0]?dates[0]:from,b=to>c.td?(dates[dates.length-1]>c.td?dates[dates.length-1]:c.td):to;if(a>b)a=b;
    for(let d=a,n=0;d<=b&&n<800;d=addDays(d,1),n++){const k=keyOf(d);if(keys[keys.length-1]!==k)keys.push(k)}
    if(keys.length>62)keys=keys.slice(-62)}
  const perT=groupMin(sess,s=>keyOf(s.date)),perC=new Map();doneT.forEach(t=>{const k=keyOf(dstr(new Date(t.doneAt)));perC.set(k,(perC.get(k)||0)+1)});
  const bySchool=groupMin(sess,s=>scat(s)||''),bySub=groupMin(sess,s=>(scat(s)||'')+'|'+(ssub(s)||'')),byTask=groupMin(sess.filter(s=>s.taskId&&T(s.taskId)),s=>s.taskId);
  const both=doneT.filter(t=>t.est&&spentMin(t.id)>=1),est=sum(both,t=>t.est),act=sum(both,t=>spentMin(t.id));
  const types=new Map();doneT.forEach(t=>{const m=spentMin(t.id);if(m<1)return;const k=subName(t.cat,t.sub);if(!types.has(k))types.set(k,[]);types.get(k).push(m)});
  // weekday by hour heatmap, from sessions that have clock times
  const heat=Array.from({length:7},()=>new Array(24).fill(0));let hmax=0;
  sess.forEach(s=>{if(!s.start||!s.end||s.end<=s.start)return;const scale=(s.dur*1000)/(s.end-s.start);let t=s.start,n=0;
    while(t<s.end&&n++<200){const d=new Date(t),nx=new Date(d);nx.setMinutes(60,0,0);const e=Math.min(+nx,s.end),v=(e-t)/60000*scale,r=(d.getDay()+6)%7;heat[r][d.getHours()]+=v;if(heat[r][d.getHours()]>hmax)hmax=heat[r][d.getHours()];t=e}});
  const h0=hmax?Math.min(...heat.map(r=>{const i=r.findIndex(v=>v>0);return i<0?24:i})):8,h1=hmax?Math.max(...heat.map(r=>{let i=23;while(i>=0&&!r[i])i--;return i})):18;
  const hA=Math.min(h0,8),hB=Math.max(h1,19);
  // recurring tasks: time per occurrence
  const series=new Map();c.all.forEach(t=>{if(t.series&&inF(t.cat,t.sub,null)){if(!series.has(t.series))series.set(t.series,[]);series.get(t.series).push(t)}});
  const trends=[...series.values()].map(l=>l.filter(t=>t.done&&spentMin(t.id)>=1).sort((a,b)=>(a.doneAt||0)-(b.doneAt||0))).filter(l=>l.length>=2);
  // optional earnings
  const comps=[...D.comp.values()].filter(x=>wsOf(x.cat)===ui.ws&&(!A.cat||x.cat===A.cat)&&x.date>=from&&x.date<=to),F2=V.cf;if(!F2.date)F2.date=c.td;if(!F2.cat||!catOf(F2.cat))F2.cat=(cats(ui.ws)[0]||{}).id||'';
  const money=n=>'$'+(Math.round(n*100)/100).toLocaleString('en-SG');
  const earn=cats(ui.ws,true).map(k=>{const cs=comps.filter(x=>x.cat===k.id),ss=sess.filter(s=>scat(s)===k.id);return {k,pay:sum(cs,x=>+x.amount||0),min:mins(ss),kinds:groupMin(ss,s=>s.kind||'other'),n:cs.length}}).filter(e=>e.n);
  const none=t=>empty(t||'No time recorded in this range yet.');
  return [h('h2',{class:'pg'},'Analytics'),
    h('div',{class:'rowf',style:'margin:8px 0 12px'},
      fl('Period',sel('an-range',A,'range',[['today','Today'],['week','This week'],['lastweek','Last week'],['month','This month'],['lastmonth','Last month'],['semester','This semester'],['all','All time'],['custom','Custom range']])),
      A.range==='custom'?[fl('From',inp('an-from',A,'from',{type:'date',re:true})),fl('To',inp('an-to',A,'to',{type:'date',re:true}))]:null,
      fl(ui.ws==='work'?'School':'Category',h('select',{id:'an-cat',value:A.cat,onchange:e=>{A.cat=e.target.value;A.sub='';A.task='';render()}},h('option',{value:''},'All'),cats(ui.ws,true).map(k=>h('option',{value:k.id},k.name)))),
      A.cat?fl('Sub-category',sel('an-sub',A,'sub',[['','All'],...subsOf(catOf(A.cat),true).map(s=>[s.id,s.name])])):null,
      fl('Task',sel('an-task',A,'task',[['','All tasks'],...c.all.filter(t=>spentMin(t.id)>=1&&(!A.cat||t.cat===A.cat)).map(t=>[t.id,t.text.slice(0,60)])],{style:'max-width:220px'})),
      fl('Group by',sel('an-group',A,'group',[['day','Day'],['week','Week'],['month','Month']]))),
    h('p',{class:'lead'},A.range==='all'?'All recorded time':fmtD(from<'1900'?c.td:from,{day:'numeric',month:'short',year:'numeric'})+' to '+fmtD(to>'2999'?c.td:to,{day:'numeric',month:'short',year:'numeric'})),
    h('div',{class:'grid cards'},card('Time recorded',fmtMin(total),sess.length+' sessions'),card('Tasks completed',doneT.length,'in this period'),
      card('Average per working day',fmtMin(total/Math.max(1,new Set(sess.map(s=>s.date)).size)),'days with any time logged'),
      card('Estimate accuracy',both.length?Math.round(act/est*100)+'%':'–',both.length?fmtMin(act)+' actual vs '+fmtMin(est)+' estimated':'needs completed tasks with both',null,both.length&&act>est*1.15?'amb':'')),
    h('div',{class:'grid g2'},
      panel('Working hours',keys.length&&total?vbars(keys.map(k=>({label:lab(k),value:perT.get(k)||0,now:k===keyOf(c.td),desc:full(k)+': '+fmtMin(perT.get(k)||0)})),{time:true,hint:'Point at a bar for the figure.'}):none(),'by '+A.group),
      panel('Completed tasks over time',keys.length&&doneT.length?vbars(keys.map(k=>({label:lab(k),value:perC.get(k)||0,now:k===keyOf(c.td),desc:full(k)+': '+(perC.get(k)||0)+' completed'})),{hint:'Point at a bar for the figure.'}):none('No tasks were completed in this range.'),'by '+A.group),
      panel('Time by '+(ui.ws==='work'?'school':'category'),total?hbars([...bySchool].sort((a,b)=>b[1]-a[1]).map(x=>({label:x[0]?catName(x[0]):'Unassigned',color:x[0]?color(x[0]):null,value:x[1],text:fmtMin(x[1])+' · '+Math.round(x[1]/total*100)+'%'})),fmtMin):none()),
      panel('Time by sub-category',total?hbars([...bySub].sort((a,b)=>b[1]-a[1]).slice(0,10).map(x=>{const p=x[0].split('|');return {label:p[0]?names({cat:p[0],sub:p[1]}):'Unassigned',color:p[0]?color(p[0]):null,value:x[1],text:fmtMin(x[1])+' · '+Math.round(x[1]/total*100)+'%'}}),fmtMin):none()),
      panel('Most time-consuming tasks',byTask.size?hbars([...byTask].sort((a,b)=>b[1]-a[1]).slice(0,10).map(x=>({label:T(x[0]).text,value:x[1],fn:()=>openDrawer(x[0])})),fmtMin):none('No time has been logged against a task in this range.')),
      panel('Average time per task type',types.size?hbars([...types].map(x=>({label:x[0],value:sum(x[1])/x[1].length,text:fmtMin(sum(x[1])/x[1].length)+' · '+x[1].length+' task'+(x[1].length===1?'':'s')})).sort((a,b)=>b.value-a.value),fmtMin):none('Needs completed tasks with time logged.'),'completed tasks, by sub-category'),
      panel('Estimated vs actual',both.length?h('div',{class:'tw',style:'border:0'},h('table',null,h('thead',null,h('tr',null,h('th',null,'Task'),h('th',{class:'num'},'Est.'),h('th',{class:'num'},'Actual'),h('th',{class:'num'},'Difference'))),
        h('tbody',null,both.sort((a,b)=>Math.abs(spentMin(b.id)-b.est)-Math.abs(spentMin(a.id)-a.est)).slice(0,8).map(t=>{const d=spentMin(t.id)-t.est;return h('tr',null,h('td',null,h('button',{class:'lnk',type:'button',onclick:()=>openDrawer(t.id)},t.text)),h('td',{class:'num'},fmtMin(t.est)),h('td',{class:'num'},fmtMin(spentMin(t.id))),h('td',{class:'num',style:d>0?'color:var(--amber)':'color:var(--good)'},(d>0?'+':'−')+fmtMin(Math.abs(d))))})))):none('Needs completed tasks that have both an estimate and logged time.'),'completed tasks'),
      panel('Working hours heatmap',hmax?h('div',{class:'heat',style:'grid-template-columns:34px repeat('+(hB-hA+1)+',minmax(0,1fr))'},h('span'),Array.from({length:hB-hA+1},(x,i)=>h('span',{style:'text-align:center'},hA+i)),
        ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((d,r)=>[h('span',null,d),heat[r].slice(hA,hB+1).map((v,i)=>h('i',{style:'opacity:'+(v?0.18+0.82*v/hmax:0.06),title:d+' '+pad(hA+i)+':00 · '+fmtMin(v)}))])):none('Needs timed sessions. Manual entries without a start time aren’t placed on the clock.'),'weekday by hour of day'),
      panel('Recurring task durations',trends.length?trends.slice(0,6).map(l=>h('div',{style:'margin-bottom:8px'},h('div',{style:'font-size:13px'},l[0].text),hbars(l.slice(-6).map(t=>({label:fmtD(dstr(new Date(t.doneAt)),{day:'numeric',month:'short'}),value:spentMin(t.id)})),fmtMin))):none('Needs a repeating task completed at least twice with time logged each time.')),
      panel('Earnings (optional)',[
        earn.length?h('div',{class:'tw',style:'border:0'},h('table',null,h('thead',null,h('tr',null,h('th',null,'School'),h('th',{class:'num'},'Paid'),h('th',{class:'num'},'All hours'),h('th',{class:'num'},'Per hour'),h('th',null,'Hours by type'))),
          h('tbody',null,earn.map(e=>h('tr',null,h('td',null,e.k.name),h('td',{class:'num'},money(e.pay)),h('td',{class:'num'},fmtMin(e.min)),h('td',{class:'num'},e.min?money(e.pay/(e.min/60)):'–'),h('td',null,h('small',null,[...e.kinds].map(x=>KIND[x[0]]+' '+fmtMin(x[1])).join(' · ')||'No time logged'))))))):empty('Add a payment to see effective hourly earnings: what you were paid divided by every hour you logged for that school in this period.'),
        comps.length?comps.sort((a,b)=>b.date.localeCompare(a.date)).map(x=>h('div',{class:'sess'},h('span',{class:'d'},fmtD(x.date)+' · '+catName(x.cat)),h('b',null,money(+x.amount||0)),h('span',{class:'n'},x.label||''),h('button',{class:'btn danger',type:'button',onclick:()=>{del('comp',x.id);toast('Payment removed',()=>put('comp',x))}},'Remove'))):null,
        h('form',{class:'rowf',autocomplete:'off',style:'margin-top:8px',onsubmit:e=>{e.preventDefault();const amt=parseFloat(F2.amount);if(!(amt>0)||!F2.cat){V.refocus='cf-amt';render();return}put('comp',{id:uid(),cat:F2.cat,date:F2.date||c.td,amount:amt,label:F2.label||''});F2.amount='';F2.label='';render()}},
          fl('School',sel('cf-cat',F2,'cat',cats(ui.ws,true).map(k=>[k.id,k.name]))),fl('Date paid',inp('cf-date',F2,'date',{type:'date'})),fl('Amount',inp('cf-amt',F2,'amount',{size:8,inputmode:'decimal',placeholder:'0.00'})),fl('For',inp('cf-label',F2,'label',{placeholder:'e.g. December teaching',maxlength:120})),h('button',{class:'btn',type:'submit'},'Add payment'))],'only for schools you add payments to')),
    h('div',{class:'rowf',style:'margin-top:12px'},h('button',{class:'btn',type:'button',onclick:()=>exportCsv('second-brain-time-log.csv',sessionsCsv())},'Export time log CSV'),h('button',{class:'btn',type:'button',onclick:()=>exportCsv('second-brain-tasks.csv',tasksCsv())},'Export tasks CSV'))];
}

// ---------- Completed archive
function vArchive(c){
  const q=V.ar.q.trim().toLowerCase(),list=c.all.filter(t=>t.done&&(!q||(t.text+' '+names(t)+' '+(t.note||'')).toLowerCase().indexOf(q)>=0)).sort((a,b)=>(b.doneAt||0)-(a.doneAt||0));
  return [h('h2',{class:'pg'},'Completed archive'),h('p',{class:'lead'},'Every completed task and its time, including ones cleared from your lists. Nothing here is deleted by Clear done or Hide done.'),
    h('div',{class:'rowf',style:'margin-bottom:8px'},inp('ar-q',V.ar,'q',{type:'search',placeholder:'Search completed tasks','aria-label':'Search completed tasks',re:true,class:'grow'}),h('span',{class:'lead',style:'margin:0'},list.length+' tasks · '+fmtMin(sum(list,t=>spentMin(t.id)))+' logged')),
    h('div',{class:'tw'},h('table',null,h('thead',null,h('tr',null,h('th',null,'Task'),h('th',null,'Category'),h('th',null,'Completed'),h('th',{class:'num'},'Est.'),h('th',{class:'num'},'Spent'),h('th',null))),
      h('tbody',null,list.slice(0,400).map(t=>h('tr',null,h('td',null,h('button',{class:'lnk',type:'button',onclick:()=>openDrawer(t.id)},t.text),t.note?h('small',null,t.note):null,t.wasRepeat?h('small',null,'↻ '+REP[t.wasRepeat]):null),
        h('td',null,names(t)),h('td',null,t.doneAt?fmtD(dstr(new Date(t.doneAt)),{day:'numeric',month:'short',year:'numeric'}):'–'),h('td',{class:'num'},t.est?fmtMin(t.est):'–'),h('td',{class:'num'},spentMin(t.id)>=1?fmtMin(spentMin(t.id)):'–'),
        h('td',null,h('button',{class:'btn',type:'button',onclick:()=>setDone(t.id,false)},'Reopen')))))),
      list.length?null:h('p',{class:'empty',style:'padding:12px'},q?'No completed tasks match that search.':'Nothing completed yet.'))];
}

// ---------- AI quick capture
const isTask=a=>a.kind!=='note'&&a.kind!=='sleep';
function actLabel(a){if(a.kind==='note')return 'Keep in mind';if(a.kind==='sleep')return 'Log sleep';const t=a.taskId&&T(a.taskId);
  if(t)return a.status==='done'?'Complete existing task':(a.due&&a.due!==t.due&&!a.logMin?'Reschedule existing task':'Update existing task');
  return a.status==='done'?'Create completed task':'Create task'}
function actDetail(a){const p=[];if(a.kind==='note')return 'Not a task. It goes on your Keep in mind list.';if(a.kind==='sleep')return [a.sleepMin?fmtMin(a.sleepMin)+' slept':'',a.bed&&a.wake?a.bed+' to '+a.wake:'',a.out?'up at '+a.out:'',a.quality?'quality '+a.quality+'/5':'','filed under '+nice(a.date)].filter(Boolean).join(' · ');if(a.logMin)p.push('+'+fmtMin(a.logMin)+' logged'+(a.logDate&&a.logDate!==today()?' on '+nice(a.logDate):''));if(a.remainingMin!=null)p.push(fmtMin(a.remainingMin)+' remaining');
  if(a.due)p.push('Done by '+fmtD(a.due,{day:'numeric',month:'short'}));if(a.status&&a.status!=='done'&&a.status!=='todo')p.push(STL[a.status]);if(a.priority)p.push('Priority');if(a.note)p.push('“'+a.note+'”');return p.join(' · ')}
async function analyse(){
  const C=V.cap,text=(C.text||'').trim();if(!text||!ai||C.busy)return;
  C.busy=true;C.err='';C.actions=null;render();
  const open=[...D.tasks.values()].filter(t=>!t.done&&!t.archived).sort(byDue).slice(0,160),idx=new Map();
  const lines=open.map((t,i)=>{idx.set('T'+(i+1),t.id);return JSON.stringify({id:'T'+(i+1),text:t.text,cat:t.cat,sub:t.sub,due:t.due||null,status:status(t)})});
  const hier=allCats().cats.filter(k=>!k.archived).map(k=>k.id+' = '+k.name+' ['+wsName(k.ws)+' workspace] subs: '+subsOf(k).map(s=>s.id+' = '+s.name).join('; ')).join('\n');
  const td=today(),tc=TEACH(),free=[];
  for(let i=0;i<10;i++){const d=addDays(td,i);free.push(d+' '+fmtD(d,{weekday:'short'})+': '+fmtMin(avail(d))+' free'+(vibeMin(d)?' ('+fmtMin(vibeMin(d))+' kept for personal time)':'')+(tc&&tc.ev&&tc.ev[d]?' (teaching '+tc.ev[d].map(x=>x.split(' ')[0]).join(', ')+')':''))}
  const prompt='You organise one person’s task list and time log. Today is '+parse(td).toLocaleDateString('en-GB',{weekday:'long'})+' '+td+', and it is now '+hm(Date.now())+'. Weeks run Monday to Sunday.\n'+
    'They wrote a brain dump. Split it into separate actions, one for each distinct piece of work, reminder or idea. Match an action to an EXISTING open task when it clearly refers to one (names may be abbreviated or informal); otherwise create a new item in the best-fitting category and sub-category. Ideas and loose notes go to the Second Brain workspace if it exists.\n\n'+
    'Categories (id = name), with their sub-categories:\n'+hier+'\n\nOpen tasks, one JSON object per line:\n'+lines.join('\n')+'\n\nFree working time on the coming days (after teaching):\n'+free.join('\n')+'\n\n'+
    'Reply with ONLY a JSON array. Each element: {"kind": "task", "note" or "sleep", "taskId": an id like "T3" from the list or null for a new item, "title": short task title (for new items; sentence case, no trailing full stop), "cat": category id, "sub": sub-category id, "status": "todo"|"progress"|"waiting"|"hold"|"done", "due": "YYYY-MM-DD" or null, "logMin": minutes of work the text says were spent or null, "logDate": "YYYY-MM-DD" the day that work happened (today unless stated), "remainingMin": minutes still needed if stated else null, "estimateMin": estimated total minutes for new work if stated else null, "priority": true or false, "note": short comment worth keeping or null, "suggestMin": your best estimate in minutes of the work still to do, "doOn": "YYYY-MM-DD" the day you suggest doing it, "order": 1, 2, 3… the order to tackle the items still to do, "why": at most 12 words on the timing}\n'+
    'Rules: use ids exactly as given. "finished", "done", "completed" mean status "done". "still need", "another hour" mean status "progress" with remainingMin. "waiting for", "pending reply" mean status "waiting". Only set "due" when the text gives or changes a date (it is the done-by date); resolve words like tomorrow or Friday from today’s date. Never invent time: logMin is null unless a duration is stated. Do not merge separate pieces of work. For every item still to do (status not "done"), always give suggestMin, doOn and order: choose doOn no earlier than today, no later than the day before its done-by date when it has one, and on a day with enough free time; order them most urgent first. Items that are done get null for those three. Use kind "note" only for something to remember or keep in mind that is not an action to do (a fact, a rule, a heads-up): put the wording in "title", set "cat" to the related category id or null, and leave the other fields null. Use kind "sleep" when they report how they slept: give "date" (the morning they woke up, YYYY-MM-DD; today for last night), "sleepMin" (minutes slept, if stated or computable), "bed", "wake" and "out" (when they got out of bed) as HH:MM in 24-hour time if stated, and "quality" 1 to 5 only if they describe it; never guess numbers that were not given. Use kind \"sleep\" when they report how they slept: give \"date\" (the morning they woke up, YYYY-MM-DD; today for last night), \"sleepMin\" (minutes slept, if stated or computable), \"bed\" and \"wake\" as HH:MM in 24-hour time if stated, and \"quality\" 1 to 5 only if they describe it; never guess numbers that were not given.\n\nBrain dump:\n"""\n'+text.slice(0,6000)+'\n"""';
  try{
    const out=await ai.json(prompt,{cache:false});
    const arr=Array.isArray(out)?out:(out&&Array.isArray(out.actions)?out.actions:[]),num=v=>{v=Math.round(+v);return v>0?v:null};
    C.actions=arr.map(a=>{
      if(!a||typeof a!=='object')return null;
      if(a.kind==='sleep'){const hmv=v=>/^([01]?\d|2[0-3]):[0-5]\d$/.test(v||'')?(v.length===4?'0'+v:v):null,bd=hmv(a.bed),wk=hmv(a.wake),ot=hmv(a.out),sm=num(a.sleepMin)||sleepCalc(bd,wk),ql=+a.quality>=1&&+a.quality<=5?Math.round(+a.quality):null;
        return sm||ql?{on:true,kind:'sleep',title:'Sleep',date:/^\d{4}-\d\d-\d\d$/.test(a.date||'')&&a.date<=td?a.date:td,sleepMin:sm&&sm<=1440?sm:null,bed:bd,wake:wk,out:ot,quality:ql}:null}
      if(a.kind==='note'){const nt=String(a.title||a.note||'').trim().slice(0,300);return nt?{on:true,kind:'note',title:nt,cat:catOf(String(a.cat||''))?String(a.cat):null}:null}
      const id=idx.get(String(a.taskId||''))||null,t=id&&T(id);let cat=t?t.cat:String(a.cat||''),sub=t?t.sub:String(a.sub||''),unsure=false;
      if(!t){const k=catOf(cat);if(!k||k.archived){const f=cats(ui.ws)[0];cat=f?f.id:'';sub=f&&subsOf(f)[0]?subsOf(f)[0].id:'';unsure=true}else if(!subsOf(k).some(s=>s.id===sub)){sub=subsOf(k)[0]?subsOf(k)[0].id:'';unsure=true}}
      const title=t?t.text:String(a.title||'').trim().slice(0,300);if(!title||!cat)return null;
      return {on:true,taskId:id,title,cat,sub,unsure,status:STL[a.status]?a.status:null,due:/^\d{4}-\d\d-\d\d$/.test(a.due||'')?a.due:null,logMin:num(a.logMin),logDate:/^\d{4}-\d\d-\d\d$/.test(a.logDate||'')?a.logDate:td,
        remainingMin:a.remainingMin==null||a.remainingMin===''?null:Math.max(0,Math.round(+a.remainingMin)||0),estimateMin:num(a.estimateMin),priority:a.priority===true,note:a.note?String(a.note).slice(0,300):null,
        doOn:a.status!=='done'&&/^\d{4}-\d\d-\d\d$/.test(a.doOn||'')&&a.doOn>=td?a.doOn:'',order:+a.order||99,why:a.why?String(a.why).slice(0,120):'',
        estIn:a.status!=='done'&&(num(a.remainingMin)||num(a.estimateMin)||(t&&t.est)||num(a.suggestMin))?fmtMin(num(a.remainingMin)||num(a.estimateMin)||(t&&t.est)||num(a.suggestMin)):''};
    }).filter(Boolean);
    const later=a=>!isTask(a)||a.status==='done'?1:0;
    C.actions.sort((x,y)=>later(x)-later(y)||(x.order||99)-(y.order||99));
    if(!C.actions.length){C.actions=null;C.err='I couldn’t find anything to act on in that. Try naming the task and what happened.'}
  }catch(e){
    const code=e&&e.code;
    C.err=code==='not_granted'||code==='sampling_disabled'?'AI capture needs permission to ask Claude, and that was declined. Use quick task entry instead.':code==='rate_limited'?'Claude is busy or you’ve reached a usage limit. Try again in a little while.':code==='cancelled'?'':'That didn’t work this time. Your text is still here, so you can try again.';
  }
  C.busy=false;render();
}
function applyCapture(){
  const C=V.cap,list=(C.actions||[]).filter(a=>a.on);if(!list.length)return;
  let rank=0;
  list.forEach(a=>{
    if(a.kind==='note'){addNote(a.title,a.cat);return}
    if(a.kind==='sleep'){const hp={};if(a.sleepMin)hp.sleepMin=a.sleepMin;if(a.bed){hp.bed=a.bed;hp.bedDate=bedDateFor(a.date,a.bed)}if(a.wake)hp.wake=a.wake;if(a.out){hp.out=a.out;const li=lieIn(a.wake,a.out);if(a.sleepMin&&li!=null)hp.inBedMin=a.sleepMin+li}if(a.quality)hp.quality=a.quality;saveHealth(a.date,hp);return}
    const todo=a.status!=='done',est=todo?parseDur(a.estIn):null;if(todo)rank++;
    let id=a.taskId,t=id&&T(id);
    if(!t){t=addTask({text:a.title,cat:a.cat,sub:a.sub,due:a.due,est:a.estimateMin||est,note:a.note,star:a.priority,status:a.status&&a.status!=='done'?a.status:'todo'});id=t.id}
    else{const p={};if(a.due&&a.due!==t.due)p.due=a.due;if(a.note)p.note=t.note?t.note+' · '+a.note:a.note;if(!t.est&&(a.estimateMin||est))p.est=a.estimateMin||est;if(a.priority&&!t.star)p.star=true;if(Object.keys(p).length)patch('tasks',id,p)}
    if(a.logMin)logTime({min:a.logMin,date:a.logDate,taskId:id,cat:t.cat,sub:t.sub,label:t.text});
    if(a.remainingMin!=null)patch('tasks',id,{rem:a.remainingMin});
    if(todo)patch('tasks',id,{doOn:a.doOn||null,rank});
    if(a.status==='done')setDone(id,true);else if(a.status&&a.status!==status(T(id)))setStatus(id,a.status);
  });
  put('captures',{id:uid(),at:Date.now(),text:C.text,actions:list.map(a=>(a.kind==='note'?'Keep in mind':a.kind==='sleep'?'Health':names(a))+' · '+a.title+' · '+actLabel(a)+(actDetail(a)?' · '+actDetail(a):'')+(a.doOn&&a.status!=='done'&&isTask(a)?' · do '+a.doOn:''))});
  V.cap={text:''};toast(list.length+' action'+(list.length===1?'':'s')+' applied');render();
}
function capturePanel(){
  const C=V.cap,acts=C.actions;
  const body=[h('p',{class:'lead',style:'margin:0 0 8px'},'Tasks, finished work, time spent, reminders, ideas. Type it the way you’d tell an assistant, several things at once.'),
    h('textarea',{id:'cap-text',class:'live',placeholder:'e.g. Finished marking the LSBF L04 quiz, took 45 minutes. Spent 2 hours on TKC Day 3 slides but still need another hour. Need to reply to Yew Tree tomorrow.',value:C.text||'','aria-label':'Brain dump',oninput:e=>{C.text=e.target.value}}),
    h('div',{class:'rowf',style:'margin-top:8px'},h('span',{class:'lead grow',style:'margin:0'},ai?(C.busy?'Thinking… this can take up to a minute.':C.err||'Nothing is changed until you confirm.'):aiWait?'Connecting to Claude…':'AI capture isn’t available in this view. Open the artifact in Claude to use it; quick task entry below still works.'),
      h('a',{class:'btn',href:'#inbox'},'History'),
      h('button',{class:'btn pri',type:'button',disabled:!ai||C.busy,onclick:analyse},'✦ Analyse & organise'))];
  if(acts){
    const on=acts.filter(a=>a.on);
    body.push(h('h3',{style:'margin-top:14px'},on.length+' suggested action'+(on.length===1?'':'s')),
      acts.map((a,i)=>{
        const todo=isTask(a)&&a.status!=='done',n=todo?acts.slice(0,i+1).filter(x=>isTask(x)&&x.status!=='done').length:0;
        const mv=d=>{const j=i+d;if(j<0||j>=acts.length||!isTask(acts[j])||acts[j].status==='done')return;acts[i]=acts[j];acts[j]=a;render()};
        return h('div',{class:'act',style:'--a:'+color(a.cat)+(a.on?'':';opacity:.45')},
        h('input',{type:'checkbox',checked:a.on,'aria-label':'Include: '+a.title,style:'margin-top:3px',onchange:e=>{a.on=e.target.checked;render()}}),
        h('div',null,h('div',{class:'bc'},(todo?'#'+n+' · ':'')+(a.kind==='note'?(a.cat?catName(a.cat):'General'):a.kind==='sleep'?'Health':names(a))),h('div',{class:'ti'},a.title),h('div',{class:'wh'},actLabel(a)),h('div',{class:'dt'},actDetail(a)),
          todo?h('div',{class:'rowf',style:'margin-top:5px;font-size:13px'},'Do on',inp('cap-do'+i,a,'doOn',{type:'date','aria-label':'Suggested day for '+a.title,style:'font-size:13px;padding:4px 6px'}),'· takes',inp('cap-est'+i,a,'estIn',{size:7,placeholder:'e.g. 45m','aria-label':'Estimated time for '+a.title,style:'font-size:13px;padding:4px 6px'}),
            h('button',{class:'btn',type:'button','aria-label':'Do earlier',onclick:()=>mv(-1)},'↑'),h('button',{class:'btn',type:'button','aria-label':'Do later',onclick:()=>mv(1)},'↓')):null,
          todo&&a.why?h('div',{class:'dt'},'Suggested timing: '+a.why):null,
          a.taskId||!isTask(a)?null:h('select',{id:'cap-w'+i,'aria-label':'File under',style:'margin-top:4px;font-size:13px',value:a.cat+'|'+a.sub,onchange:e=>{const w=e.target.value.split('|');a.cat=w[0];a.sub=w[1];a.unsure=false;render()}},allCats().cats.filter(k=>!k.archived).map(k=>h('optgroup',{label:wsName(k.ws)+' · '+k.name},subsOf(k).map(s=>h('option',{value:k.id+'|'+s.id},k.name+' › '+s.name))))),
          a.unsure?h('div',{class:'dt',style:'color:var(--amber)'},'I wasn’t sure where this belongs. Check the category.'):null))}),
      h('p',{class:'lead',style:'margin:8px 0 0'},'The order, days and durations are suggestions. Change any of them before you confirm; the numbers show the order to tackle them in.'),
      h('div',{class:'grid cards',style:'margin:10px 0'},card('Time to log',fmtMin(sum(on,a=>a.logMin||0))),card('Completed',on.filter(a=>isTask(a)&&a.status==='done').length),card('In progress',on.filter(a=>isTask(a)&&a.status==='progress').length),card('New tasks',on.filter(a=>!a.taskId&&isTask(a)).length),card('Still to do',fmtMin(sum(on.filter(a=>isTask(a)&&a.status!=='done'),a=>parseDur(a.estIn)||0)),'suggested time')),
      h('div',{class:'rowf'},h('button',{class:'btn pri',type:'button',disabled:!on.length,onclick:applyCapture},'Confirm '+on.length+' action'+(on.length===1?'':'s')),h('button',{class:'btn',type:'button',onclick:()=>{C.actions=null;render()}},'Discard suggestions')));
  }
  return h('section',{class:'panel hero',id:'cap'},h('h3',null,'✦ AI quick capture'),body);
}
function vInbox(c){
  const list=[...D.captures.values()].sort((a,b)=>b.at-a.at);
  return [h('h2',{class:'pg'},'AI inbox'),capturePanel(),h('h3',{class:'subh',style:'margin-top:16px;cursor:default'},'Capture history'),
    list.length?list.slice(0,60).map(x=>panel(new Date(x.at).toLocaleString('en-GB',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}),[h('p',{style:'margin:0 0 6px;white-space:pre-wrap;overflow-wrap:anywhere'},x.text),(x.actions||[]).map(a=>h('div',{class:'lead',style:'margin:0'},'→ '+a))],(x.actions||[]).length+' actions')):h('section',{class:'panel'},empty('Nothing captured yet. Your confirmed brain dumps will be kept here.'))];
}

// ---------- Settings: categories, capacity, reminders, export
function vSettings(c){
  const s=SET(),ws=ui.ws,list=allCats().cats.filter(k=>k.ws===ws);
  const mutCat=(id,f)=>saveHier(H=>{const k=H.cats.find(x=>x.id===id);if(k)f(k,H)});
  const move=(arr,i,d)=>{const j=i+d;if(j<0||j>=arr.length)return;const x=arr[i];arr[i]=arr[j];arr[j]=x};
  const NC=V.newCat,NS=V.newSub;
  return [h('h2',{class:'pg'},'Settings'),
    h('div',{class:'grid g2'},
      panel('You',h('div',{class:'rowf'},fl('Name for the greeting',h('input',{type:'text',id:'st-name',value:s.name,maxlength:40,onchange:e=>setS({name:e.target.value.trim()})})),
        fl('Idle reminder after (minutes, 0 = off)',h('input',{type:'number',id:'st-idle',min:0,max:240,value:s.idleMin,style:'width:90px',onchange:e=>setS({idleMin:Math.max(0,+e.target.value||0)})})),
        fl('Semester starts',h('input',{type:'date',id:'st-s1',value:s.semStart,onchange:e=>setS({semStart:e.target.value})})),fl('Semester ends',h('input',{type:'date',id:'st-s2',value:s.semEnd,onchange:e=>setS({semEnd:e.target.value})})))),
      panel('Export',[h('p',{class:'lead'},'Download everything as CSV: all workspaces, including archived tasks.'),h('div',{class:'rowf'},h('button',{class:'btn',type:'button',onclick:()=>exportCsv('second-brain-tasks.csv',tasksCsv())},'Tasks CSV'),h('button',{class:'btn',type:'button',onclick:()=>exportCsv('second-brain-time-log.csv',sessionsCsv())},'Time log CSV')),
        h('p',{class:'lead',style:'margin:10px 0 0'},D.tasks.size+' tasks · '+D.sessions.size+' time entries · '+D.captures.size+' captures stored.')])),
    panel('Working capacity',capEditor()),
    h('h3',{class:'subh',style:'margin-top:16px;cursor:default'},wsName(ws)+': categories and sub-categories'),
    h('p',{class:'lead'},'Rename, recolour, reorder, archive or add. Archiving hides a category from lists and pickers; its tasks and time stay in the archive and analytics.'),
    list.map((k,i)=>h('section',{class:'panel subp',style:'--a:'+k.color+';margin-bottom:10px'+(k.archived?';opacity:.6':'')},
      k.virtual?h('p',{class:'lead'},'“'+k.name+'” is used by existing tasks but isn’t in your list. Saving any change below will add it.'):null,
      h('div',{class:'rowf'},h('input',{type:'color',id:'hc-col-'+k.id,value:k.color,'aria-label':'Colour for '+k.name,style:'width:38px;height:32px;padding:2px;border:1px solid var(--line);background:none',onchange:e=>saveHier(H=>{let x=H.cats.find(y=>y.id===k.id);if(!x){x={id:k.id,name:k.name,ws:k.ws,color:k.color,subs:k.subs.map(z=>({id:z.id,name:z.name}))};H.cats.push(x)}x.color=e.target.value})}),
        h('input',{type:'text',id:'hc-name-'+k.id,class:'grow',value:k.name,maxlength:40,'aria-label':'Category name',onchange:e=>{const v=e.target.value.trim();if(v)saveHier(H=>{let x=H.cats.find(y=>y.id===k.id);if(!x){x={id:k.id,name:v,ws:k.ws,color:k.color,subs:k.subs.map(z=>({id:z.id,name:z.name}))};H.cats.push(x)}x.name=v})}}),
        k.virtual?null:[h('button',{class:'btn',type:'button','aria-label':'Move '+k.name+' up',onclick:()=>saveHier(H=>{const a=H.cats.filter(x=>x.ws===ws),o=a.map(x=>x.id);move(o,o.indexOf(k.id),-1);H.cats=H.cats.filter(x=>x.ws!==ws).concat(o.map(id=>a.find(x=>x.id===id)))})},'↑'),
          h('button',{class:'btn',type:'button','aria-label':'Move '+k.name+' down',onclick:()=>saveHier(H=>{const a=H.cats.filter(x=>x.ws===ws),o=a.map(x=>x.id);move(o,o.indexOf(k.id),1);H.cats=H.cats.filter(x=>x.ws!==ws).concat(o.map(id=>a.find(x=>x.id===id)))})},'↓'),
          h('button',{class:'btn',type:'button',onclick:()=>mutCat(k.id,x=>{x.archived=!x.archived})},k.archived?'Restore':'Archive')]),
      k.virtual?null:[k.subs.map((sb,j)=>h('div',{class:'rowf',style:'margin-top:6px;padding-left:46px'+(sb.archived?';opacity:.6':'')},
          h('input',{type:'text',id:'hs-'+k.id+'-'+sb.id,class:'grow',value:sb.name,maxlength:40,'aria-label':'Sub-category name',onchange:e=>{const v=e.target.value.trim();if(v)mutCat(k.id,x=>{let y=x.subs.find(z=>z.id===sb.id);if(!y){y={id:sb.id,name:v};x.subs.push(y)}y.name=v})}}),
          h('button',{class:'btn',type:'button','aria-label':'Move '+sb.name+' up',onclick:()=>mutCat(k.id,x=>move(x.subs,x.subs.findIndex(z=>z.id===sb.id),-1))},'↑'),h('button',{class:'btn',type:'button','aria-label':'Move '+sb.name+' down',onclick:()=>mutCat(k.id,x=>move(x.subs,x.subs.findIndex(z=>z.id===sb.id),1))},'↓'),
          h('button',{class:'btn',type:'button',onclick:()=>mutCat(k.id,x=>{let y=x.subs.find(z=>z.id===sb.id);if(!y){y={id:sb.id,name:sb.name};x.subs.push(y)}y.archived=!y.archived})},sb.archived?'Restore':'Archive'))),
        h('form',{class:'rowf',autocomplete:'off',style:'margin-top:8px;padding-left:46px',onsubmit:e=>{e.preventDefault();const v=(NS[k.id]||'').trim();if(!v)return;mutCat(k.id,x=>{let id=slug(v),n=2;while(x.subs.some(z=>z.id===id))id=slug(v)+'-'+n++;x.subs.push({id,name:v})});NS[k.id]='';V.refocus='ns-'+k.id;render()}},
          inp('ns-'+k.id,NS,k.id,{placeholder:'New sub-category',maxlength:40,class:'grow'}),h('button',{class:'btn',type:'submit'},'Add sub-category'))])),
    h('form',{class:'panel rowf',autocomplete:'off',onsubmit:e=>{e.preventDefault();const v=(NC.name||'').trim();if(!v)return;saveHier(H=>{let id=slug(v),n=2;while(H.cats.some(z=>z.id===id)||id.indexOf('--')>=0)id=slug(v).replace(/--+/g,'-')+'-'+n++;H.cats.push({id,name:v,ws,color:PAL[H.cats.length%PAL.length],subs:[{id:'general',name:'General'}]})});NC.name='';render()}},
      inp('nc-name',NC,'name',{placeholder:'New '+(ws==='work'?'school or business':'category'),maxlength:40,class:'grow'}),h('button',{class:'btn pri',type:'submit'},'Add category'))];
}

// ---------- task detail panel
function openDrawer(id){V.drawer=id;V.dt={date:today()};V.esId=null;V.es=null;render()}
function closeDrawer(){V.drawer=null;render()}
function drawDrawer(c){
  const el=$('#drawer'),t=V.drawer&&T(V.drawer);
  if(!t){el.hidden=true;V.drawer=null;return}
  const a=document.activeElement;
  if(!el.hidden&&el.contains(a)&&(a.tagName==='INPUT'||a.tagName==='TEXTAREA')&&a.type!=='checkbox'&&!a.classList.contains('live')&&a.value!==a.defaultValue)return;
  const st=status(t),sp=spentMin(t.id),rem=remMin(t),tm=timer(),on=tm&&tm.taskId===t.id,X=V.dt,sg=!t.est?similarEst(t):null;
  const sess=[...D.sessions.values()].filter(s=>s.taskId===t.id).sort((x,y)=>String(y.date).localeCompare(String(x.date))||(y.start||0)-(x.start||0));
  const cm=(id,attrs,fn)=>h(attrs.tag||'input',{type:attrs.tag?null:'text',...attrs,tag:null,id,onchange:e=>fn(e.target.value,e)});
  el.hidden=false;el.textContent='';
  add(el,[h('div',{class:'rowf'},h('span',{class:'grow',style:'font:600 11px var(--display);letter-spacing:.1em;text-transform:uppercase;color:'+color(t.cat)},names(t)),
      h('button',{class:'ic star',type:'button','aria-pressed':String(!!t.star),'aria-label':'Priority',onclick:()=>patch('tasks',t.id,{star:!t.star})},t.star?'★':'☆'),h('button',{class:'btn',type:'button',onclick:closeDrawer},'Close ✕')),
    cm('d-text',{tag:'textarea',rows:2,value:t.text,'aria-label':'Task',style:'margin-top:8px;font-size:17px',maxlength:300},v=>{v=v.trim();if(v)patch('tasks',t.id,{text:v})}),
    h('div',{class:'dg',style:'margin-top:8px'},
      fl('Status',h('select',{id:'d-status',value:st,onchange:e=>setStatus(t.id,e.target.value)},Object.keys(STL).map(k=>h('option',{value:k},STL[k])))),
      fl('Filed under',h('select',{id:'d-where',value:t.cat+'|'+t.sub,onchange:e=>{const w=e.target.value.split('|');patch('tasks',t.id,{cat:w[0],sub:w[1]})}},allCats().cats.filter(k=>!k.archived||k.id===t.cat).map(k=>h('optgroup',{label:wsName(k.ws)+' · '+k.name},subsOf(k,true).filter(s=>!s.archived||s.id===t.sub).map(s=>h('option',{value:k.id+'|'+s.id},k.name+' › '+s.name)))))),
      fl('Done by',cm('d-due',{type:'date',value:t.due||''},v=>{if(v&&(v<'2000-01-01'||v>'2100-12-31'))return;patch('tasks',t.id,v?{due:v}:{due:null,repeat:null,from:null})})),
      fl('Repeats',h('select',{id:'d-rep',value:t.repeat||'',disabled:!t.due,onchange:e=>patch('tasks',t.id,{repeat:e.target.value||null,from:e.target.value?t.from||null:null})},REPO.map(o=>h('option',{value:o[0]},o[1])))),
      fl('Estimated time',cm('d-est',{value:t.est?fmtMin(t.est):'',placeholder:'e.g. 1h30'},v=>patch('tasks',t.id,{est:parseDur(v)}))),
      fl('Remaining (override)',cm('d-rem',{value:t.rem!=null?fmtMin(t.rem):'',placeholder:rem!=null?'auto: '+fmtMin(rem):'set an estimate first'},v=>patch('tasks',t.id,{rem:v.trim()===''?null:parseDur(v)}))),
      fl('Planned day to do it',cm('d-doon',{type:'date',value:t.doOn||''},v=>{if(v&&(v<'2000-01-01'||v>'2100-12-31'))return;patch('tasks',t.id,{doOn:v||null})})),
      h('div',{class:'rowf full'},h('span',{class:'lead',style:'margin:0'},'Move done-by to'),
        [['Today',0,0],['Tomorrow',1,0],['+1 day',1,1],['+1 week',7,1]].map(x=>h('button',{class:'chip',type:'button',style:'padding:5px 11px;font-size:13px',onclick:()=>{const cur=T(t.id),td=today(),base=x[2]&&cur&&cur.due&&cur.due>=td?cur.due:td;patch('tasks',t.id,{due:addDays(base,x[1])})}},x[0])),
        t.due?h('button',{class:'chip',type:'button',style:'padding:5px 11px;font-size:13px',onclick:()=>patch('tasks',t.id,{due:null,repeat:null,from:null})},'No date'):null),
      REP[t.repeat]?h('label',{class:'chk full'},h('input',{type:'checkbox',id:'d-from',checked:t.from==='done',onchange:e=>patch('tasks',t.id,{from:e.target.checked?'done':null})}),'Count the next one from the day I tick it'):null,
      h('p',{class:'lead full',style:'margin:0'},t.due?'Best by '+nice(bestBy(t.due))+' · done by '+nice(t.due)+(REP[t.repeat]?' · '+(t.from==='done'?'next one counted from completion':'then again done by '+nice(nextDue(t.due,t.repeat))):''):'No done-by date. Best by is always the day before it.'),
      h('label',{class:'f full'},'Comment',cm('d-note',{tag:'textarea',rows:2,value:t.note||'',maxlength:500},v=>patch('tasks',t.id,{note:v.trim()||null})))),
    sg?h('p',{class:'lead',style:'margin:8px 0 0'},'Similar tasks took about '+fmtMin(sg.min)+' (median of '+sg.n+'). ',h('button',{class:'btn',type:'button',onclick:()=>patch('tasks',t.id,{est:sg.min})},'Use '+fmtMin(sg.min))):null,
    h('h3',null,'Time'),
    h('div',{class:'grid',style:'grid-template-columns:repeat(3,1fr)'},card('Spent',fmtMin(sp),sess.length+' session'+(sess.length===1?'':'s')),card('Estimate',t.est?fmtMin(t.est):'–',''),card('Remaining',rem!=null?fmtMin(rem):'–',t.rem!=null?'set by you':'')),
    t.est?[h('div',{class:'meter'+(sp>t.est?' over':'')},h('i',{style:'width:'+Math.min(100,sp/t.est*100)+'%'})),h('p',{class:'lead',style:'margin:0'},Math.round(sp/t.est*100)+'% of the estimated time used'+(sp>t.est?', '+fmtMin(sp-t.est)+' over':'')+'. This measures time, not how finished the task is.')]:null,
    t.done?null:h('div',{class:'rowf',style:'margin-top:8px'},on?[h('span',{class:'liveclock',style:'font:600 20px var(--display);color:var(--hud)'},fmtClock(elapsed())),tm.paused?h('button',{class:'btn pri',type:'button',onclick:resumeTimer},'Resume'):h('button',{class:'btn',type:'button',onclick:pauseTimer},'Pause'),h('button',{class:'btn',type:'button',onclick:()=>stopTimer()},'Stop')]
      :h('button',{class:'btn pri',type:'button',onclick:()=>startTimer({taskId:t.id,cat:t.cat,sub:t.sub,label:t.text})},'▶ Start timer'),
      st==='waiting'||st==='hold'?h('span',{class:'lead',style:'margin:0'},'Starting the timer moves this to In progress.'):null),
    h('form',{class:'rowf',autocomplete:'off',style:'margin-top:10px',onsubmit:e=>{e.preventDefault();const min=parseDur(X.dur);if(!min){V.refocus='dl-dur';render();return}logTime({min,date:X.date,time:X.time,taskId:t.id,cat:t.cat,sub:t.sub,label:t.text,note:X.note});X.dur='';X.note='';X.time='';render()}},
      fl('Date',inp('dl-date',X,'date',{type:'date'})),fl('Start',inp('dl-time',X,'time',{type:'time'})),fl('Duration',inp('dl-dur',X,'dur',{size:7,placeholder:'45m'})),fl('Note',inp('dl-note',X,'note',{size:14,maxlength:300})),h('button',{class:'btn',type:'submit'},'Add time')),
    h('h3',null,'Time log'),
    sess.length?sess.map(s=>sessRow(s,c,{noTask:true})):empty('No time logged on this task yet.'),
    h('p',{class:'lead',style:'margin:14px 0 8px'},'Added '+(t.created?fmtD(dstr(new Date(t.created)),{day:'numeric',month:'short',year:'numeric'}):'earlier')+(t.doneAt?' · completed '+fmtD(dstr(new Date(t.doneAt)),{day:'numeric',month:'short',year:'numeric'}):'')+(t.archived?' · cleared to the archive':'')),
    h('div',{class:'rowf'},t.done?h('button',{class:'btn',type:'button',onclick:()=>setDone(t.id,false)},'Reopen task'):h('button',{class:'btn',type:'button',onclick:()=>toggleDone(t.id,true)},'✓ Mark completed'),
      h('button',{class:'btn danger',type:'button',onclick:()=>removeTask(t.id)},'Delete task'))]);
}

// ---------- after ticking a task: optional comment, time and follow-up
function drawAfter(){
  const el=$('#after'),A=V.after,t=A&&T(A.id);
  if(!t){el.hidden=true;V.after=null;return}
  if(!el.hidden&&el.contains(document.activeElement)&&el.dataset.id===A.id)return;
  el.hidden=false;el.dataset.id=A.id;el.textContent='';
  const close=()=>{V.after=null;el.hidden=true;render()};
  const save=m=>{
    const note=(A.note||'').trim(),min=m||parseDur(A.time);
    if(note!==(t.note||''))patch('tasks',t.id,{note:note||null});
    if(min)logTime({min,taskId:t.id,cat:t.cat,sub:t.sub,label:t.text});
    if(A.fu&&(A.futext||'').trim())addTask({text:A.futext,cat:t.cat,sub:t.sub,due:A.fudue});
    if(min)toast('Logged '+fmtMin(min));
    close()};
  add(el,[h('p',null,'Done: ',h('b',null,t.text),'. Add anything? All optional.'),
    inp('af-note',A,'note',{placeholder:'Comment, e.g. emailed, waiting for reply',maxlength:300,'aria-label':'Comment'}),
    h('div',{class:'rowf'},inp('af-time',A,'time',{placeholder:'Time it took, e.g. 45m',size:20,'aria-label':'Time spent'}),
      h('label',{class:'chk'},h('input',{type:'checkbox',id:'af-fu',checked:A.fu,onchange:e=>{A.fu=e.target.checked;if(A.fu&&!A.futext)A.futext='Follow up: '+t.text;el.dataset.id='';render()}}),'Add a follow-up task')),
    A.fu?h('div',{class:'rowf'},inp('af-futext',A,'futext',{class:'grow',maxlength:300,'aria-label':'Follow-up task'}),h('label',{class:'chk'},'Done by',inp('af-fudue',A,'fudue',{type:'date'}))):null,
    h('div',{class:'rowf'},h('span',{class:'lead',style:'margin:0'},'Took:'),[15,30,45,60,120].map(n=>h('button',{class:'chip',type:'button',onclick:()=>save(n)},fmtMin(n)))),
    h('div',{class:'rowf'},h('button',{class:'btn pri',type:'button',onclick:()=>save()},'Save'),h('button',{class:'btn',type:'button',onclick:close},'Skip'))]);
}

// ---------- phone sheet: add a task or log time in a couple of taps
function drawSheet(c){
  const el=$('#sheet'),S=V.sh;
  if(!S||!S.open){el.hidden=true;return}
  el.hidden=false;el.textContent='';
  const first=cats(ui.ws)[0],wc=(S.where||'').split('|')[0];
  if(!S.where||!catOf(wc)||wsOf(wc)!==ui.ws)S.where=first&&subsOf(first)[0]?first.id+'|'+subsOf(first)[0].id:'';
  const chip=(label,on,fn)=>h('button',{type:'button',class:'chip'+(on?' on':''),'aria-pressed':String(!!on),onclick:fn},label);
  const close=()=>{S.open=false;render()};
  add(el,h('div',{class:'rowf'},chip('Add task',S.mode!=='log'&&S.mode!=='mind'&&S.mode!=='sleep',()=>{S.mode='add';V.refocus='sh-text';render()}),chip('Log time',S.mode==='log',()=>{S.mode='log';render()}),
    chip('Keep in mind',S.mode==='mind',()=>{S.mode='mind';V.refocus='sh-mind';render()}),chip('Sleep',S.mode==='sleep',()=>{S.mode='sleep';const e=D.health.get(c.td)||{};S.bed=e.bed||'';S.wake=e.wake||'';S.out=e.out||'';S.q=e.quality||0;render()}),chip('Brain dump',false,()=>{S.open=false;V.refocus='cap-text';go('inbox')}),h('span',{class:'grow'}),h('button',{class:'btn',type:'button',onclick:close},'Close')));
  if(S.mode==='sleep'){
    const bd=bedDateFor(c.td,S.bed),m=sleepSpan(bd,S.bed,c.td,S.wake),lie=lieIn(S.wake,S.out);
    const line=(t,id,key)=>h('label',{class:'chk',style:'justify-content:space-between;font-size:15px'},t,inp(id,S,key,{type:'time',re:true,style:'width:150px'}));
    add(el,h('form',{class:'grid',autocomplete:'off',onsubmit:e=>{e.preventDefault();if(!m&&!S.q)return;const old=D.health.get(c.td)||{};
        saveHealth(c.td,{bedDate:S.bed?bd:null,bed:S.bed||null,wake:S.wake||null,out:S.out||null,sleepMin:m||old.sleepMin||null,inBedMin:m&&lie!=null?m+lie:null,quality:S.q||null});toast(m?'Logged '+fmtMin(m)+' of sleep':'Saved');S.open=false;render()}},
      h('span',{class:'sl'},'Last night'+(m?' · asleep '+fmtMin(m)+(lie!=null?' · '+fmtMin(m+lie)+' in bed':''):'')),
      line('1. Went to bed'+(S.bed?' ('+fmtD(bd,{weekday:'short'})+')':''),'sh-bed','bed'),line('2. Woke up (today)','sh-wake','wake'),line('3. Got out of bed','sh-out','out'),
      h('span',{class:'sl'},'Quality · 1 poor, 5 great'),h('div',{class:'rowf'},[1,2,3,4,5].map(n=>chip(String(n),S.q===n,()=>{S.q=S.q===n?0:n;render()}))),
      h('button',{class:'btn pri',type:'submit',style:'padding:12px'},'Save sleep'),
      h('a',{href:'#health',class:'lead',style:'margin:0;color:var(--hud)',onclick:()=>{S.open=false}},'A different night? Open Health')));
  }else if(S.mode==='mind'){
    add(el,h('form',{class:'grid',autocomplete:'off',onsubmit:e=>{e.preventDefault();if(addNote(S.mind,S.mcat)){S.mind='';toast('Kept in mind');V.refocus='sh-mind';render()}}},
      inp('sh-mind',S,'mind',{placeholder:'Something to keep in mind',maxlength:300,enterkeyhint:'done','aria-label':'Something to keep in mind'}),
      sel('sh-mcat',S,'mcat',[['','General'],...cats(ui.ws).map(k=>[k.id,'About '+k.name])],{'aria-label':'About'}),
      h('button',{class:'btn pri',type:'submit',style:'padding:12px'},'Keep in mind')));
  }else if(S.mode!=='log'){
    add(el,h('form',{class:'grid',autocomplete:'off',onsubmit:e=>{e.preventDefault();const w=(S.where||'').split('|');
        if(w[0]&&addTask({text:S.text,cat:w[0],sub:w[1],due:S.due,est:parseDur(S.est)})){S.text='';S.est='';toast('Task added');V.refocus='sh-text';render()}}},
      inp('sh-text',S,'text',{placeholder:'What needs doing?',maxlength:300,enterkeyhint:'done','aria-label':'New task'}),
      sel('sh-where',S,'where',whereOpts(ui.ws),{'aria-label':'Category and sub-category'}),
      h('span',{class:'sl'},'Done by'+(S.due?' '+nice(S.due)+' · best by '+nice(bestBy(S.due)):'')),
      h('div',{class:'rowf'},chip('No date',!S.due,()=>{S.due='';render()}),chip('Today',S.due===c.td,()=>{S.due=c.td;render()}),chip('Tomorrow',S.due===addDays(c.td,1),()=>{S.due=addDays(c.td,1);render()}),
        chip(fmtD(c.w1e,{weekday:'short'}),S.due===c.w1e&&c.w1e>addDays(c.td,1),()=>{S.due=c.w1e;render()}),inp('sh-due',S,'due',{type:'date',re:true,'aria-label':'Pick a date',style:'width:auto;flex:1'})),
      inp('sh-est',S,'est',{placeholder:'How long? e.g. 45m (optional)','aria-label':'Estimated time'}),
      h('button',{class:'btn pri',type:'submit',style:'padding:12px'},'Add task')));
  }else{
    const q=(S.q||'').trim().toLowerCase(),tm=timer();
    const cand=c.open.filter(t=>!q||(t.text+' '+names(t)).toLowerCase().indexOf(q)>=0).sort((a,b)=>(status(b)==='progress'?1:0)-(status(a)==='progress'?1:0)||byDue(a,b)).slice(0,5);
    if(S.task&&!T(S.task))S.task='';
    const min=parseDur(S.dur)||S.min||0,tk=S.task&&T(S.task);
    add(el,[inp('sh-q',S,'q',{type:'search',placeholder:'Which task? Type to search','aria-label':'Find a task',re:true}),
      h('div',{class:'grid',style:'gap:6px'},tk&&!cand.includes(tk)?h('button',{type:'button',class:'pick on'},tk.text,h('small',null,names(tk))):null,
        cand.map(t=>h('button',{type:'button',class:'pick'+(S.task===t.id?' on':''),'aria-pressed':String(S.task===t.id),onclick:()=>{S.task=S.task===t.id?'':t.id;render()}},t.text,h('small',null,names(t)+(t.due?' · done by '+nice(t.due):'')))),
        cand.length?null:empty('No open task matches. Log it without a task and assign it later.')),
      h('span',{class:'sl'},tk?'Time spent on it':'Time spent (no task chosen: it goes to Unassigned)'),
      h('div',{class:'rowf'},[15,30,45,60,90,120].map(n=>chip(fmtMin(n),!S.dur&&S.min===n,()=>{S.min=n;S.dur='';render()})),inp('sh-dur',S,'dur',{placeholder:'or type, e.g. 1h10',re:true,'aria-label':'Other duration',style:'width:auto;flex:1'})),
      tk?h('label',{class:'chk',style:'font-size:15px'},h('input',{type:'checkbox',id:'sh-done',checked:!!S.done,style:'width:22px;height:22px',onchange:e=>{S.done=e.target.checked}}),'It’s finished. Mark it completed too'):null,
      h('button',{class:'btn pri',type:'button',disabled:!min,style:'padding:12px',onclick:()=>{
          logTime({min,taskId:tk?tk.id:null,cat:tk?tk.cat:null,sub:tk?tk.sub:null,label:tk?tk.text:(S.q||'Untitled session')});
          if(tk&&S.done)setDone(tk.id,true);
          toast('Logged '+fmtMin(min)+(tk&&S.done?' and completed':''));V.sh={mode:'log',open:false};render()}},min?'Log '+fmtMin(min):'Pick a duration'),
      tm?null:h('button',{class:'btn',type:'button',disabled:!tk,onclick:()=>{startTimer({taskId:tk.id,cat:tk.cat,sub:tk.sub,label:tk.text});close()}},'▶ Or start a timer on it')]);
  }
}

// ---------- drawing
let raf=0,lastDateKey=0,dateWait=0;
const isDateField=e=>e&&e.tagName==='INPUT'&&(e.type==='date'||e.type==='time');
document.addEventListener('input',e=>{if(isDateField(e.target))lastDateKey=Date.now()},true);
document.addEventListener('keydown',e=>{if(isDateField(e.target))lastDateKey=Date.now()},true);
let drawing=false; // removing a focused field while redrawing fires focusout: that must not ask for another redraw
document.addEventListener('focusout',e=>{if(!drawing&&isDateField(e.target)){lastDateKey=0;render()}},true);
// never rebuild the page between pressing and releasing: the button under the pointer would be replaced and the click lost
let pressing=false,pressT=0,drawDue=false;
const release=()=>{clearTimeout(pressT);pressT=setTimeout(()=>{pressing=false;if(drawDue){drawDue=false;render()}},40)};
document.addEventListener('pointerdown',()=>{pressing=true;clearTimeout(pressT);pressT=setTimeout(release,1500)},true);
['pointerup','pointercancel'].forEach(ev=>document.addEventListener(ev,release,true));
window.addEventListener('blur',release);
function render(){if(raf)return;raf=requestAnimationFrame(()=>{raf=0;draw()})}
function draw(){
  if(pressing){drawDue=true;return}
  drawing=true;try{drawNow()}finally{drawing=false}
}
function drawNow(){
  // a date typed on the keyboard arrives one segment at a time: wait until the typing pauses, or the field is left
  if(isDateField(document.activeElement)&&Date.now()-lastDateKey<1500){clearTimeout(dateWait);dateWait=setTimeout(render,1550-(Date.now()-lastDateKey));return}
  HC=null;SP=null;
  const a=document.activeElement,keep=a&&a.id&&a!==document.body?a.id:null;let s0=null,s1=null;try{s0=a.selectionStart;s1=a.selectionEnd}catch(e){}
  const p=parseRoute(V.route);
  if(p.page==='cat'&&!catOf(p.cat)){V.route='overview'}
  const c=mk();
  $('#app').classList.toggle('nosb',!!ui.nosb);
  drawSide();drawCrumb();
  $$('#mnav a').forEach(x=>{if(x.dataset.r===V.route)x.setAttribute('aria-current','page');else x.removeAttribute('aria-current')});
  const view=$('#view'),pg=parseRoute(V.route);
  let kids;
  try{kids=({overview:vOverview,inbox:vInbox,tasks:vTasks,time:vTime,calendar:vCalendar,planner:vPlanner,analytics:vAnalytics,health:vHealth,archive:vArchive,settings:vSettings,cat:vCat}[pg.page])(c,pg)}
  catch(e){console.error(e);kids=[h('p',{class:'empty'},'This page hit a problem and couldn’t be drawn. Your data is safe; try another page or reload.')]}
  view.textContent='';add(view,kids);
  drawTimer();drawDrawer(c);drawAfter();drawSheet(c);
  const f=V.refocus||keep;V.refocus=null;
  if(f){const el=document.getElementById(f);if(el&&el!==document.activeElement){try{el.focus({preventScroll:f===keep})}catch(e){}if(f===keep&&s0!=null)try{el.setSelectionRange(s0,s1)}catch(e){}}}
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('#modal').hidden)$('#modal').hidden=true;else if(V.sh&&V.sh.open){V.sh.open=false;render()}else if(V.after){V.after=null;render()}else if(V.drawer)closeDrawer()}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)render()});

// ---------- start: show what this device has, then connect
COLS.forEach(c=>lsLoad(c).forEach(o=>D[c].set(o.id,o)));
V.route=readRoute();
const loadTimer=setTimeout(()=>{if($('#sync').textContent.indexOf('Loading')===0)setSync('local')},10000);
draw();
connect();
})();
