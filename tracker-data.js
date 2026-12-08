'use strict';
const KEY = 'volleyball-tracker-v1';
const $ = id => document.getElementById(id);
const zero = () => ({k:0,e:0,a:0});
const newId = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
const enochProfile = {id:'enoch',name:'Enoch'};
const rosterPlayer = profile => ({id:newId(),profileId:profile.id,name:profile.name});
const enoch = () => ({...rosterPlayer(enochProfile),fixed:true});
function initialState() {
  const id = newId();
  return {games:[{id,name:'Game 1',players:[enoch()],stats:{}}], active:id, history:[], profiles:[enochProfile]};
}
function migrateProfiles(saved) {
  if (Array.isArray(saved.profiles)) return;
  const profiles = new Map([[enochProfile.id,enochProfile]]);
  function linkPlayer(player,gameId) {
    const id = player.fixed && player.name === enochProfile.name ? enochProfile.id : `legacy-${player.id}`;
    player.profileId = id;
    if (!profiles.has(id)) profiles.set(id,{id,name:player.name,gameId});
  }
  for (const game of saved.games) {
    for (const player of game.players) linkPlayer(player,game.id);
  }
  for (const event of saved.history) {
    if (event.kind === 'remove' && event.player) linkPlayer(event.player,event.gameId);
  }
  saved.profiles = [...profiles.values()];
}
let storageWarning = false;
function load(fallback = initialState) {
  storageWarning = false;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      if (Array.isArray(saved.games) && saved.games.some(g=>g.id===saved.active)) {
        saved.history = Array.isArray(saved.history) ? saved.history : [];
        for (const g of saved.games) {
          if (!Array.isArray(g.players)) g.players = (saved.players || []).map(p=>({...p}));
          let first = g.players.find(p=>p.name.trim().toLowerCase()==='enoch');
          if (!first) first=enoch();
          first.name='Enoch'; first.fixed=true; first.profileId=enochProfile.id;
          g.players=[first,...g.players.filter(p=>p.id!==first.id)];
        }
        delete saved.players;
        migrateProfiles(saved);
        return saved;
      }
    }
  } catch (err) { storageWarning = true; }
  return fallback();
}
const stats = (game,id) => game.stats[id] || zero();
const add = (a,b) => ({k:a.k+b.k,e:a.e+b.e,a:a.a+b.a});
const percentage = s => s.a ? ((s.k-s.e)/s.a).toFixed(3) : '';
const displayPct = s => percentage(s) || '—';
