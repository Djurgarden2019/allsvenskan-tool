const App = {
  data: null,
  currentTable: 'total',

  async init() {
    this.bindEvents();
    this.data = await DataStore.load();
    this.render();
    document.getElementById('data-source').textContent = `Datakälla: ${this.data.source}`;
  },

  bindEvents() {
    document.querySelectorAll('.table-tabs .tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.table-tabs .tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.currentTable = btn.dataset.table;
        this.renderStandings();
      });
    });

    document.getElementById('round-filter').addEventListener('change', () => this.renderResults());

    document.querySelector('.menu-toggle').addEventListener('click', () => {
      const nav = document.querySelector('.main-nav');
      nav.style.display = nav.style.display === 'flex' ? 'none' : 'flex';
    });
  },

  render() {
    document.getElementById('round-pill').textContent = `Omgång ${this.data.round}`;
    document.getElementById('updated-pill').textContent = `Uppdaterad ${this.formatDate(this.data.updated)}`;
    this.renderStandings();
    this.populateRoundFilter();
    this.renderResults();
    this.renderUpcoming();
    this.renderTeamStats();
    this.renderAttendance();
    this.renderScorers();
  },

  renderStandings() {
    const tbody = document.querySelector('#standings-table tbody');
    tbody.innerHTML = '';

    const teams = [...this.data.teams];
    if (this.currentTable === 'home') teams.sort((a, b) => this.compareSide(a, b, 'home'));
    if (this.currentTable === 'away') teams.sort((a, b) => this.compareSide(a, b, 'away'));
    if (this.currentTable === 'form') teams.sort((a, b) => (b.points || 0) - (a.points || 0));

    teams.forEach((team, index) => {
      const stats = this.currentTable === 'home' ? team.home : this.currentTable === 'away' ? team.away : team;
      const row = document.createElement('tr');
      const rank = index + 1;
      row.className = rank === 1 ? 'rank-1' : rank === 2 ? 'rank-2' : rank === 3 ? 'rank-3' : rank > teams.length - 3 ? 'relegation' : '';

      row.innerHTML = `
        <td>${rank}</td>
        <td>
          <div class="team-cell">
            <div class="team-badge">${this.initials(team.shortName || team.name)}</div>
            ${team.name}
          </div>
        </td>
        <td>${stats.played || 0}</td>
        <td>${stats.wins || 0}</td>
        <td>${stats.draws || 0}</td>
        <td>${stats.losses || 0}</td>
        <td>${stats.goalsFor || 0}</td>
        <td>${stats.goalsAgainst || 0}</td>
        <td>${(stats.goalsFor || 0) - (stats.goalsAgainst || 0) > 0 ? '+' : ''}${(stats.goalsFor || 0) - (stats.goalsAgainst || 0)}</td>
        <td><strong>${team.points || 0}</strong></td>
        <td>${this.renderForm(team.form)}</td>
      `;
      tbody.appendChild(row);
    });
  },

  compareSide(a, b, side) {
    const sa = a[side] || {}, sb = b[side] || {};
    const pa = (sa.wins || 0) * 3 + (sa.draws || 0);
    const pb = (sb.wins || 0) * 3 + (sb.draws || 0);
    if (pb !== pa) return pb - pa;
    const ga = (sa.goalsFor || 0) - (sa.goalsAgainst || 0);
    const gb = (sb.goalsFor || 0) - (sb.goalsAgainst || 0);
    if (gb !== ga) return gb - ga;
    return (sb.goalsFor || 0) - (sa.goalsFor || 0);
  },

  renderForm(form = []) {
    const recent = form.slice(-CONFIG.FORM_LENGTH).reverse();
    if (!recent.length) return '<span class="form-dots">-</span>';
    return `<div class="form-dots">${recent.map(r => `<span class="form-dot form-${r.toLowerCase()}"></span>`).join('')}</div>`;
  },

  populateRoundFilter() {
    const select = document.getElementById('round-filter');
    const rounds = [...new Set(this.data.matches.map(m => m.round))].sort((a, b) => a - b);
    select.innerHTML = '<option value="all">Alla omgångar</option>';
    rounds.forEach(r => {
      const opt = document.createElement('option');
      opt.value = r;
      opt.textContent = `Omgång ${r}`;
      select.appendChild(opt);
    });
  },

  renderResults() {
    const container = document.getElementById('results-list');
    const selectedRound = document.getElementById('round-filter').value;
    const matches = this.data.finishedMatches.filter(m => selectedRound === 'all' || String(m.round) === selectedRound);

    if (!matches.length) {
      container.innerHTML = '<div class="empty">Inga resultat att visa.</div>';
      return;
    }

    container.innerHTML = matches.map(m => this.matchCard(m, true)).join('');
  },

  renderUpcoming() {
    const container = document.getElementById('upcoming-list');
    const matches = this.data.upcomingMatches.slice(0, CONFIG.UPCOMING_LIMIT);

    if (!matches.length) {
      container.innerHTML = '<div class="empty">Inga kommande matcher.</div>';
      return;
    }

    container.innerHTML = matches.map(m => this.matchCard(m, false)).join('');
  },

  matchCard(m, finished) {
    const date = this.formatDateTime(m.date);
    if (finished) {
      return `
        <article class="match-card">
          <div class="match-teams">
            <div class="match-team"><div class="team-badge">${this.initials(m.homeTeam)}</div> ${m.homeTeam}</div>
            <div class="match-team away"><div class="team-badge">${this.initials(m.awayTeam)}</div> ${m.awayTeam}</div>
          </div>
          <div class="match-score">
            <div class="score-box">${m.homeScore} – ${m.awayScore}</div>
          </div>
          <div class="match-meta">
            <span>Omgång ${m.round}</span>
            <span>${date.date} ${date.time}</span>
            <span>${m.attendance ? `${m.attendance.toLocaleString('sv-SE')} åskådare` : ''}</span>
          </div>
        </article>
      `;
    }
    return `
      <article class="match-card upcoming">
        <div class="match-teams">
          <div class="match-team"><div class="team-badge">${this.initials(m.homeTeam)}</div> ${m.homeTeam}</div>
          <div class="match-team away"><div class="team-badge">${this.initials(m.awayTeam)}</div> ${m.awayTeam}</div>
        </div>
        <div class="match-meta">
          <span class="match-date-large">${date.date}</span>
          <span class="match-time-large">${date.time}</span>
          <span>Omgång ${m.round}</span>
        </div>
      </article>
    `;
  },

  renderTeamStats() {
    const container = document.getElementById('team-stats');
    const teams = [...this.data.teams].filter(t => t.played > 0);

    const topScoring = [...teams].sort((a, b) => (b.goalsFor || 0) - (a.goalsFor || 0)).slice(0, 5);
    const bestDefense = [...teams].sort((a, b) => (a.goalsAgainst || 0) - (b.goalsAgainst || 0)).slice(0, 5);
    const mostWins = [...teams].sort((a, b) => (b.wins || 0) - (a.wins || 0)).slice(0, 5);
    const bestForm = [...teams].sort((a, b) => this.formPoints(b.form) - this.formPoints(a.form)).slice(0, 5);

    container.innerHTML = [
      this.statCard('Flest gjorda mål', topScoring, 'goalsFor'),
      this.statCard('Minst insläppta mål', bestDefense, 'goalsAgainst', true),
      this.statCard('Flest vinster', mostWins, 'wins'),
      this.statCard('Bäst form (senaste 5)', bestForm, 'formPoints'),
    ].join('');
  },

  statCard(title, teams, key, invert = false) {
    return `
      <div class="stat-card">
        <h3>${title}</h3>
        ${teams.map((t, i) => `
          <div class="stat-row">
            <span>${i + 1}. ${t.name}</span>
            <span class="stat-value">${key === 'formPoints' ? this.formPoints(t.form) : t[key] || 0}</span>
          </div>
        `).join('')}
      </div>
    `;
  },

  formPoints(form = []) {
    return form.slice(-5).reduce((sum, r) => sum + (r === 'W' ? 3 : r === 'D' ? 1 : 0), 0);
  },

  renderAttendance() {
    const container = document.getElementById('attendance-stats');
    const matches = this.data.finishedMatches.filter(m => m.attendance);

    if (!matches.length) {
      container.innerHTML = '<div class="empty card">Ingen publikdata tillgänglig.</div>';
      return;
    }

    const total = matches.reduce((sum, m) => sum + m.attendance, 0);
    const avg = Math.round(total / matches.length);
    const highest = [...matches].sort((a, b) => b.attendance - a.attendance).slice(0, 5);

    const teamAttendance = {};
    matches.forEach(m => {
      [m.homeTeam, m.awayTeam].forEach(team => {
        if (!teamAttendance[team]) teamAttendance[team] = { total: 0, count: 0 };
        teamAttendance[team].total += m.attendance;
        teamAttendance[team].count += 1;
      });
    });

    const topHomeAvg = Object.entries(teamAttendance)
      .map(([name, { total, count }]) => ({ name, avg: Math.round(total / count) }))
      .sort((a, b) => b.avg - a.avg)
      .slice(0, 5);

    container.innerHTML = `
      <div class="stat-card">
        <h3>Sammanlagt & snitt</h3>
        <div class="stat-row"><span>Totalt antal åskådare</span><span class="stat-value">${total.toLocaleString('sv-SE')}</span></div>
        <div class="stat-row"><span>Snitt per match</span><span class="stat-value">${avg.toLocaleString('sv-SE')}</span></div>
        <div class="stat-row"><span>Matcher med publiksiffror</span><span class="stat-value">${matches.length}</span></div>
      </div>
      <div class="stat-card">
        <h3>Högst publik</h3>
        ${highest.map((m, i) => `
          <div class="stat-row">
            <span>${i + 1}. ${m.homeTeam}–${m.awayTeam}</span>
            <span class="stat-value">${m.attendance.toLocaleString('sv-SE')}</span>
          </div>
        `).join('')}
      </div>
      <div class="stat-card">
        <h3>Högst snittpublik per lag</h3>
        ${topHomeAvg.map((t, i) => `
          <div class="stat-row">
            <span>${i + 1}. ${t.name}</span>
            <span class="stat-value">${t.avg.toLocaleString('sv-SE')}</span>
          </div>
        `).join('')}
      </div>
    `;
  },

  renderScorers() {
    const tbody = document.querySelector('#scorers-table tbody');
    tbody.innerHTML = '';

    if (!this.data.scorers.length) {
      tbody.innerHTML = '<tr><td colspan="5" class="empty">Ingen skytteligadata tillgänglig.</td></tr>';
      return;
    }

    this.data.scorers.forEach((s, i) => {
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${i + 1}</td>
        <td><strong>${s.player}</strong></td>
        <td>${s.team}</td>
        <td>${s.goals}</td>
        <td>${s.penalties || 0}</td>
      `;
      tbody.appendChild(row);
    });
  },

  formatDate(iso) {
    const d = new Date(iso);
    return d.toLocaleDateString('sv-SE', { year: 'numeric', month: 'short', day: 'numeric' });
  },

  formatDateTime(iso) {
    const d = new Date(iso);
    return {
      date: d.toLocaleDateString('sv-SE', { month: 'short', day: 'numeric' }),
      time: d.toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' }),
    };
  },

  initials(name = '') {
    return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  },
};

document.addEventListener('DOMContentLoaded', () => App.init());
