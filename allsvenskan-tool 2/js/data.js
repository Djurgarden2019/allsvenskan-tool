const DataStore = {
  cache: null,
  cachedAt: 0,

  async load() {
    const now = Date.now();
    if (this.cache && (now - this.cachedAt) < CONFIG.CACHE_TTL) {
      return this.cache;
    }

    try {
      const response = await fetch(CONFIG.DATA_URL, {
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      this.cache = this.normalize(data);
      this.cachedAt = now;
      return this.cache;
    } catch (err) {
      console.warn('Kunde inte hämta data, använder exempeldata:', err);
      const fallback = await fetch('data/sample.json').then(r => r.json());
      this.cache = this.normalize(fallback);
      this.cachedAt = now;
      return this.cache;
    }
  },

  normalize(raw) {
    const data = {
      season: raw.season || CONFIG.SEASON,
      round: raw.round || 1,
      updated: raw.updated || new Date().toISOString(),
      source: raw.source || 'Exempeldata',
      teams: raw.teams || [],
      matches: raw.matches || [],
      scorers: raw.scorers || [],
    };

    data.matches.sort((a, b) => new Date(a.date) - new Date(b.date));
    data.scorers.sort((a, b) => b.goals - a.goals);

    if (!data.teams.length && data.matches.length) {
      data.teams = this.buildTeamsFromMatches(data.matches);
    }

    data.teams.forEach(t => {
      t.goalDifference = (t.goalsFor || 0) - (t.goalsAgainst || 0);
      t.points = (t.wins || 0) * 3 + (t.draws || 0);
    });

    data.teams.sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (b.goalDifference !== a.goalDifference) return b.goalDifference - a.goalDifference;
      return (b.goalsFor || 0) - (a.goalsFor || 0);
    });

    data.finishedMatches = data.matches.filter(m => m.status === 'finished');
    data.upcomingMatches = data.matches.filter(m => m.status !== 'finished');

    return data;
  },

  buildTeamsFromMatches(matches) {
    const map = new Map();
    matches.forEach(m => {
      if (!map.has(m.homeTeam)) map.set(m.homeTeam, { name: m.homeTeam, shortName: m.homeTeam, played: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0, home: {}, away: {}, form: [] });
      if (!map.has(m.awayTeam)) map.set(m.awayTeam, { name: m.awayTeam, shortName: m.awayTeam, played: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0, home: {}, away: {}, form: [] });

      if (m.status !== 'finished') return;

      const home = map.get(m.homeTeam);
      const away = map.get(m.awayTeam);

      home.played++; away.played++;
      home.goalsFor += m.homeScore; home.goalsAgainst += m.awayScore;
      away.goalsFor += m.awayScore; away.goalsAgainst += m.homeScore;

      ['home', 'away'].forEach(side => {
        const team = side === 'home' ? home : away;
        const key = side;
        if (!team[key].played) team[key] = { played: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0 };
        team[key].played++;
        team[key].goalsFor += side === 'home' ? m.homeScore : m.awayScore;
        team[key].goalsAgainst += side === 'home' ? m.awayScore : m.homeScore;
      });

      if (m.homeScore > m.awayScore) { home.wins++; away.losses++; home.home.wins++; away.away.losses++; home.form.push('W'); away.form.push('L'); }
      else if (m.homeScore < m.awayScore) { away.wins++; home.losses++; away.away.wins++; home.home.losses++; away.form.push('W'); home.form.push('L'); }
      else { home.draws++; away.draws++; home.home.draws++; away.away.draws++; home.form.push('D'); away.form.push('D'); }
    });

    return Array.from(map.values());
  },
};
