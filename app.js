
'use strict';
const el=id=>document.getElementById(id);
const esc=value=>String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const show=html=>{el('result').innerHTML=html;};
const fail=error=>show('<p role="alert" class="error">'+esc(error.message)+'</p>');
function cards(items) {
  return '<div class="cards">'+items.map(([k,v])=>'<div><span>'+esc(k)+'</span><strong>'+esc(v)+'</strong></div>').join('')+'</div>';
}
function table(headers,rows,empty) {
  if(!rows.length) return '<p>'+esc(empty)+'</p>';
  return '<div class="scroll"><table><thead><tr>'+headers.map(h=>'<th scope="col">'+esc(h)+'</th>').join('')+
    '</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
function utc(value) {
  if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(value))return NaN;
  const time=Date.parse(value);
  return Number.isFinite(time)&&new Date(time).toISOString().replace('.000Z','Z')===value?time:NaN;
}
function recall(key,fallback) {
  try {const data=localStorage.getItem(key);if(data!==null)return JSON.parse(data);}
  catch(error) {}
  return structuredClone(fallback);
}
function remember(key,data) {
  try {localStorage.setItem(key,JSON.stringify(data));}
  catch(error) {}
}

const alerts=[
 ['2025-06-12T09:00:00Z','alex','WORK-01','Sign-in anomaly'],
 ['2025-06-12T09:12:00Z','alex','WORK-01','Endpoint alert'],
 ['2025-06-12T09:19:00Z','alex','WORK-03','Device change'],
 ['2025-06-12T09:23:00Z','lee','WORK-02','Account policy alert'],
 ['2025-06-12T11:02:00Z','alex','WORK-01','Unusual sign-in']
];
const dispositions=['Open','Investigating','Closed'];
const storeKey='incident-desk-v1';
let notes=recall(storeKey,{});
function group(records) {
  const groups=[];
  for(const record of [...records].sort((a,b)=>a[0].localeCompare(b[0]))) {
    const [stamp,user,device]=record, time=utc(stamp);
    const matches=groups.filter(g=>time-g.start<=30*60000 && g.events.some(e=>e[1]===user||e[2]===device));
    if(!matches.length) groups.push({start:time,events:[record]});
    else matches[0].events.push(record);
  }
  return groups;
}
const groups=group(alerts);
function render() {
  const closed=groups.map((g,i)=>notes[i]).filter(n=>n?.status==='Closed');
  const minutes=closed.map(n=>(n.closed-n.started)/60000);
  show(cards([['Alerts',alerts.length],['Open cases',groups.length-closed.length],
    ['Average review time',minutes.length?(minutes.reduce((a,b)=>a+b,0)/minutes.length).toFixed(2)+' min':'—']])+
    groups.map((g,i)=>{
      const entry=notes[i]||{status:'Open',note:''};
      return '<article><h3>Case '+(i+1)+' · '+esc(g.events[0][1])+'</h3>'+
        table(['UTC time','User','Device','Alert'],g.events,'')+
        '<form class="fields" data-case="'+i+'"><label>Status<select name="status">'+dispositions.map(s=>'<option'+(s===entry.status?' selected':'')+'>'+s+'</option>').join('')+
        '</select></label><label>Analyst note<input name="note" maxlength="500" value="'+esc(entry.note)+'"></label><button>Save decision</button></form></article>';
    }).join(''));
  for(const form of el('result').querySelectorAll('form')) form.onsubmit=event=>{
    event.preventDefault();
    const id=form.dataset.case, now=Date.now(), previous=notes[id];
    const status=form.elements.status.value;
    notes[id]={status,note:form.elements.note.value.trim(),started:previous?.started??now,closed:status==='Closed'?(previous?.closed??now):null};
    remember(storeKey,notes); render();
  };
}
el('reset').onclick=()=>{notes={};remember(storeKey,notes);render();};render();
