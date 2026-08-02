import fs from 'fs/promises';
import path from 'path';

const API_KEY = process.env.FOOTBALL_DATA_API_KEY;
const SEASON = process.env.SEASON ? Number(process.env.SEASON) : 2026;
const COMPETITION_ID = process.env.COMPETITION_ID ? Number(process.env.COMPETITION_ID) : null;
const OUT_FILE = path.join(process.cwd(), 'data', 'allsvenskan.json');

if (!API_KEY) {
  console.error('Saknar miljövariabel FOOTBALL_DATA_API_KEY.');
  console.error('Registrera dig gratis på https://www.football-data.org/ och lägg till nyckeln som GitHub Secret.');
  process.exit(1);
}

const headers = { 'X-Auth-Token': API_KEY };

async function getJson(url) {
  const res = await fetch(url, { headers });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`${url} -> HTTP ${res.status}: ${body.slice(0, 200)}`);
  }
  return res.json();
}

async function findCompetitionId() {
  if (COMPETITION_ID) return COMPETITION_ID;

  console.log('Söker efter Allsvenskan bland tävlingar...');
  const data = await getJson('https://api.football-data.org/v4/competitions');
  const comp = data.competitions.find(
    c => /allsvenskan/i.test(c.name) && /sweden/i.test(c.area?.name || '')
  );

  if (comp) {
    console.log('Hittade:', comp.name, `(id ${comp.id})`);
    return comp.id;
  }

  console.warn('Kunde inte hitta Allsvenskan automatiskt. Försöker med id 2103.');
  return 2103;
}

async function build() {
  const compId = await findCompetitionId();
  console.log(`Hämtar data för säsong ${SEASON}, tävling ${compId}...`);

  const [standingsRes, matchesRes, scorersRes] = await Promise.all([
    getJson(`https://api.football-data.org/v4/competitions/${compId}/standings?season=${SEASON}`),
    getJson(`https://api.football-data.org/v4/competitions/${compId}/matches?season=${SEASON}`),
    getJson(`https://api.football-data.org/v4/competitions/${compId}/scorers?season=${SEASON}`),
  ]);

  const matches = matchesRes.matches || [];
  const scorers = scorersRes.scorers || [];
  const table = (standingsRes.standings?.[0]?.table || []);

  const teamMap = new Map();

  table.forEach(entry => {
    teamMap.set(entry.team.id, {
      id: entry.team.id,
      name: entry.team.name,
      shortName: entry.team.shortName || entry.team.tla || entry.team.name,
      played: entry.playedGames || 0,
      wins: entry.won || 0,
      draws: entry.draw || 0,
      losses: entry.lost || 0,
      goalsFor: entry.goalsFor || 0,
      goalsAgainst: entry.goalsAgainst || 0,
      home: { played: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0 },
      away: { played: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0 },
      form: [],
    });
  });

  matches.forEach(m => {
    if (m.status !== 'FINISHED') return;

    const homeId = m.homeTeam.id;
    const awayId = m.awayTeam.id;
    const homeScore = m.score?.fullTime?.home ?? 0;
    const awayScore = m.score?.fullTime?.away ?? 0;

    [homeId, awayId].forEach(id => {
      if (!teamMap.has(id)) {
        teamMap.set(id, {
          id,
          name: id === homeId ? m.homeTeam.name : m.awayTeam.name,
          shortName: id === homeId ? (m.homeTeam.shortName || m.homeTeam.name) : (m.awayTeam.shortName || m.awayTeam.name),
          played: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0,
          home: { played: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0 },
          away: { played: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0 },
          form: [],
        });
      }
    });

    const home = teamMap.get(homeId);
    const away = teamMap.get(awayId);

    home.played++; away.played++;
    home.goalsFor += homeScore; home.goalsAgainst += awayScore;
    away.goalsFor += awayScore; away.goalsAgainst += homeScore;

    home.home.played++; away.away.played++;
    home.home.goalsFor += homeScore; home.home.goalsAgainst += awayScore;
    away.away.goalsFor += awayScore; away.away.goalsAgainst += homeScore;

    if (homeScore > awayScore) {
      home.wins++; away.losses++;
      home.home.wins++; away.away.losses++;
      home.form.push('W'); away.form.push('L');
    } else if (homeScore < awayScore) {
      away.wins++; home.losses++;
      away.away.wins++; home.home.losses++;
      away.form.push('W'); home.form.push('L');
    } else {
      home.draws++; away.draws++;
      home.home.draws++; away.away.draws++;
      home.form.push('D'); away.form.push('D');
    }
  });

  const teams = Array.from(teamMap.values()).sort((a, b) => {
    const pa = a.wins * 3 + a.draws;
    const pb = b.wins * 3 + b.draws;
    if (pb !== pa) return pb - pa;
    const ga = a.goalsFor - a.goalsAgainst;
    const gb = b.goalsFor - b.goalsAgainst;
    if (gb !== ga) return gb - ga;
    return b.goalsFor - a.goalsFor;
  });

  const output = {
    season: SEASON,
    round: Math.max(...matches.map(m => m.matchday || 1), 1),
    updated: new Date().toISOString(),
    source: 'football-data.org',
    teams,
    matches: matches.map(m => ({
      round: m.matchday,
      date: m.utcDate,
      homeTeam: m.homeTeam.name,
      awayTeam: m.awayTeam.name,
      homeScore: m.status === 'FINISHED' ? (m.score?.fullTime?.home ?? null) : null,
      awayScore: m.status === 'FINISHED' ? (m.score?.fullTime?.away ?? null) : null,
      attendance: m.attendance || null,
      status: m.status === 'FINISHED' ? 'finished' : 'upcoming',
    })),
    scorers: scorers.map(s => ({
      player: s.player.name,
      team: s.team.name,
      goals: s.goals,
      penalties: s.penalties || 0,
    })).sort((a, b) => b.goals - a.goals),
  };

  await fs.mkdir(path.dirname(OUT_FILE), { recursive: true });
  await fs.writeFile(OUT_FILE, JSON.stringify(output, null, 2));
  console.log(`Sparade ${output.teams.length} lag, ${output.matches.length} matcher, ${output.scorers.length} skyttar.`);
  console.log('Fil:', OUT_FILE);
}

build().catch(err => {
  console.error('Bygget misslyckades:', err.message);
  process.exit(1);
});
