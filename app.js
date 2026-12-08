'use strict';
let state = load();
const current = () => state.games.find(g=>g.id===state.active);
function notify(message='') {
  $('status').textContent = storageWarning ? `${message} Browser storage unavailable; export before closing.`.trim() : message;
}
function save() {
  try { localStorage.setItem(KEY,JSON.stringify(state)); storageWarning=false; }
  catch(err) { storageWarning=true; }
}
function record(id,type) {
  const game=current();
  const before={...stats(game,id)};
  state.history.push({gameId:game.id,playerId:id,before});
  game.stats[id]={k:before.k+(type==='k'?1:0),e:before.e+(type==='e'?1:0),a:before.a+1};
  save(); updateNumbers(); notify();
}
function undo() {
  const event=state.history.pop();
  if(!event) return;
  const game=state.games.find(g=>g.id===event.gameId);
  if(game) {
    if(event.kind==='reset') game.stats=event.before;
    else if(event.kind==='remove') {
      const replacement = game.players.findIndex(player=>player.profileId===event.player.profileId);
      if(replacement!==-1) {
        delete game.stats[game.players[replacement].id];
        game.players.splice(replacement,1);
      }
      game.players.splice(event.index,0,event.player);
      game.stats[event.player.id]=event.before;
    }
    else {
      game.stats[event.playerId]=event.before;
      if(event.oldName!==undefined) { const p=game.players.find(p=>p.id===event.playerId); if(p && !p.fixed) p.name=event.oldName; }
    }
    state.active=game.id;
  }
  save(); render(); notify('Last action undone.');
}
function updateNumbers() {
  const game=current();
  const total=current().players.reduce((sum,p)=>add(sum,stats(game,p.id)),zero());
  $('team-pct').textContent=displayPct(total);
  for(const key of ['k','e','a']) $('team-'+key).textContent=total[key];
  for(const p of current().players) {
    const card=document.getElementById('player-'+p.id);
    if(!card) continue;
    const s=stats(game,p.id);
    const pct=card.querySelector('.pct');
    pct.textContent=displayPct(s);
    pct.className='pct '+(s.k>s.e?'positive':s.k<s.e?'negative':'');
    for(const key of ['k','e','a']) card.querySelector(`[data-stat="${key}"]`).textContent=s[key];
  }
  $('undo').disabled=!state.history.length;
}
function rosterHasName(name) {
  return current().players.some(player=>player.name.toLowerCase()===name.toLowerCase());
}
function availableProfiles() {
  const rosterProfiles = new Set(current().players.map(player=>player.profileId));
  return state.profiles.filter(profile=>!rosterProfiles.has(profile.id) && !rosterHasName(profile.name));
}
function renderProfiles() {
  const select = $('player-profile');
  const profiles = availableProfiles();
  const options = profiles.map(profile=>{
    const sameName = state.profiles.filter(other=>other.name.toLowerCase()===profile.name.toLowerCase());
    if (sameName.length === 1) return new Option(profile.name,profile.id);
    const game = state.games.find(game=>game.id===profile.gameId);
    const number = sameName.indexOf(profile)+1;
    const label = game ? `${profile.name} (${game.name}, #${number})` : `${profile.name} (#${number})`;
    return new Option(label,profile.id);
  });
  select.replaceChildren(new Option('Select a saved player',''),...options);
  $('profile-form').hidden = profiles.length === 0;
  $('add-profile').disabled = true;
}
function render() {
  $('game').replaceChildren(...state.games.map(g=>new Option(g.name,g.id)));
  $('game').value=state.active;
  $('player-count').textContent=`${current().players.length} players`;
  $('players').replaceChildren();
  if(!current().players.length) {
    const empty=document.createElement('div'); empty.className='empty'; empty.textContent='Add your first player below.'; $('players').append(empty);
  }
  for(const p of current().players) {
    const card=document.createElement('article'); card.className='player'; card.id='player-'+p.id;
    const top=document.createElement('div'); top.className='player-top';
    const name=document.createElement('span'); name.className='player-name'; name.textContent=p.name;
    const pct=document.createElement('span'); pct.className='pct'; pct.setAttribute('aria-label','Hitting percentage');
    const edit=document.createElement('button'); edit.className='edit'; edit.textContent='Edit'; edit.setAttribute('aria-label',`Edit ${p.name} statistics`);
    edit.onclick=()=>openEdit(p.id);
    top.append(name,pct,edit); card.append(top);
    const actions=document.createElement('div'); actions.className='actions';
    for(const [key,label,style] of [['k','Kill','kill'],['e','Error','error'],['a','Attempt','attempt']]) {
      const button=document.createElement('button'); button.className='stat '+style; button.setAttribute('aria-label',`Record ${label.toLowerCase()} for ${p.name}`);
      const count=document.createElement('b'); count.dataset.stat=key;
      const text=document.createElement('span'); text.textContent='+ '+label;
      button.append(count,text);button.onclick=()=>record(p.id,key);actions.append(button);
    }
    card.append(actions);$('players').append(card);
  }
  renderProfiles(); updateNumbers();
}
function addRosterPlayer(profile) {
  current().players.push(rosterPlayer(profile));
  save(); render(); notify(`Added ${profile.name}.`);
}
$('player-form').onsubmit=event=>{
  event.preventDefault(); const input=$('player-name'); const name=input.value.trim();
  if(!name)return;
  if(rosterHasName(name)) {notify('A player with that name already exists.');return;}
  const profile={id:newId(),name,gameId:current().id};
  state.profiles.push(profile);
  input.value='';input.blur();addRosterPlayer(profile);
};
$('player-profile').onchange=()=>{$('add-profile').disabled=!$('player-profile').value;};
$('profile-form').onsubmit=event=>{
  event.preventDefault();
  const profile=availableProfiles().find(profile=>profile.id===$('player-profile').value);
  if(profile) addRosterPlayer(profile);
};
$('add-game').onclick=()=>{
  const name=prompt('Game name or opponent:',`Game ${state.games.length+1}`);
  if(name===null)return;
  const game={id:newId(),name:name.trim().slice(0,80)||`Game ${state.games.length+1}`,players:[enoch()],stats:{}};
  state.games.push(game);state.active=game.id;save();render();notify('New game started.');
};
$('rename-game').onclick=()=>{const name=prompt('Game name:',current().name);if(name?.trim()){current().name=name.trim().slice(0,80);save();render();notify();}};
$('game').onchange=()=>{state.active=$('game').value;save();render();notify();};
$('undo').onclick=undo;
let editing=null;
function openEdit(id) {
  const p=current().players.find(p=>p.id===id), game=current(), s=stats(game,id);
  editing={id,gameId:game.id};
  $('edit-name').value=p.name; $('edit-name').readOnly=!!p.fixed; $('edit-game').textContent=game.name;
  for(const key of ['k','e','a']) $('edit-'+key).value=s[key];
  $('edit-remove').hidden=!!p.fixed;
  $('edit-error').textContent=''; $('edit-dialog').showModal();
}
$('edit-cancel').onclick=()=>$('edit-dialog').close();
$('edit-remove').onclick=()=>{
  const game=state.games.find(g=>g.id===editing.gameId);
  const index=game.players.findIndex(p=>p.id===editing.id);
  const player=game.players[index];
  if(!player || player.fixed) return;
  if(!confirm(`Remove ${player.name} and their stats from ${game.name}?`)) return;
  state.history.push({kind:'remove',gameId:game.id,index,player:{...player},before:{...stats(game,player.id)}});
  game.players.splice(index,1); delete game.stats[player.id];
  $('edit-dialog').close(); save(); render(); notify(`Removed ${player.name}. Use Undo to restore.`);
};
$('edit-form').onsubmit=event=>{
  event.preventDefault();
  const game=state.games.find(g=>g.id===editing.gameId), p=game.players.find(p=>p.id===editing.id);
  const name=p.fixed?'Enoch':$('edit-name').value.trim();
  const next=Object.fromEntries(['k','e','a'].map(key=>[key,$('edit-'+key).valueAsNumber]));
  const fail=message=>$('edit-error').textContent=message;
  if(!name) return fail('Enter a player name.');
  if(game.players.some(other=>other.id!==p.id && other.name.toLowerCase()===name.toLowerCase())) return fail('A player with that name already exists.');
  if(!Object.values(next).every(n=>Number.isSafeInteger(n)&&n>=0)) return fail('Enter nonnegative whole numbers.');
  if(next.a<next.k+next.e) return fail('Attempts must be at least kills + errors.');
  state.history.push({kind:'edit',gameId:game.id,playerId:p.id,before:{...stats(game,p.id)},oldName:p.name});
  p.name=name; game.stats[p.id]=next;
  $('edit-dialog').close(); save(); render(); notify('Player updated.');
};
$('reset').onclick=()=>{
  const game=current();
  if(!confirm(`Reset all player stats in ${game.name}? Other games will not change.`)) return;
  state.history.push({kind:'reset',gameId:game.id,before:game.stats});
  game.stats={}; save(); render(); notify('Game stats reset. Use Undo to restore.');
};
function exportRows(scope) {
  const headers=['Player','Kills','Errors','Attempts','Hitting %'];
  const row=(name,s)=>[name,s.k,s.e,s.a,percentage(s)];
  if(scope==='combined') {
    const grouped=new Map();
    for(const g of state.games) for(const p of g.players) {
      const key=p.name.trim().toLowerCase();
      const entry=grouped.get(key)||[p.name,zero()];
      entry[1]=add(entry[1],stats(g,p.id)); grouped.set(key,entry);
    }
    const values=[...grouped.values()];
    return [headers,...values.map(([name,s])=>row(name,s)),row('Team total',values.reduce((sum,[,s])=>add(sum,s),zero()))];
  }
  const games=scope==='all'?state.games:[current()];
  return [['Game',...headers],...games.flatMap(g=>[[...g.players.map(p=>[g.name,...row(p.name,stats(g,p.id))])],[ [g.name,...row('Team total',g.players.reduce((sum,p)=>add(sum,stats(g,p.id)),zero()))] ]].flat())];
}
// Prevent spreadsheet formula injection in user-entered names.
function safeCell(value) {
  if(typeof value!=='string')return String(value);
  if(/^[-+]?\d+(\.\d+)?$/.test(value))return value;
  const cleaned=value.replace(/[\t\r\n]/g,' ');
  return /^\s*[=+@-]/.test(cleaned)?"'"+cleaned:cleaned;
}
function exportText(csv=false) {
  return exportRows($('export-scope').value).map(row=>row.map(v=>{const s=safeCell(v);return csv?'"'+s.replace(/"/g,'""')+'"':s;}).join(csv?',':'\t')).join(csv?'\r\n':'\n');
}
$('copy').onclick=async()=>{
  const text=exportText(); const fallback=$('fallback');
  try {await navigator.clipboard.writeText(text);fallback.hidden=true;notify('Copied! Paste into Google Sheets.');}
  catch(err){fallback.hidden=false;fallback.value=text;fallback.focus();fallback.select();try{if(document.execCommand('copy')){fallback.hidden=true;notify('Copied! Paste into Google Sheets.');return;}}catch(e){}notify('Select and copy the results manually from the text box.');}
};
$('csv').onclick=()=>{
  const blob=new Blob(['\uFEFF',exportText(true)],{type:'text/csv;charset=utf-8;'});
  const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download=`volleyball-${$('export-scope').value}-${new Date().toISOString().slice(0,10)}.csv`;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);notify('CSV export requested.');
};
render();notify();
