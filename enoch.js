'use strict';

function renderGameLog() {
  const saved = load(() => null);
  const games = saved ? saved.games.slice().reverse() : [];
  const rows = games.map(game => {
    const player = game.players.find(player => player.profileId === enochProfile.id);
    const line = stats(game, player.id);
    const row = document.createElement('tr');
    const name = document.createElement('th');
    name.scope = 'row';
    name.textContent = game.name;
    row.append(name);
    for (const value of [line.k, line.e, line.a, displayPct(line)]) {
      const cell = document.createElement('td');
      cell.textContent = value;
      row.append(cell);
    }
    return row;
  });
  $('game-log-rows').replaceChildren(...rows);
  $('game-log').hidden = !rows.length;
  $('game-count').textContent = rows.length ? `${rows.length} ${rows.length === 1 ? 'game' : 'games'}` : '';
  $('log-status').hidden = !!rows.length;
  $('log-status').textContent = storageWarning ? 'Saved games could not be loaded.' : 'No saved games yet.';
}

window.addEventListener('pageshow', renderGameLog);
