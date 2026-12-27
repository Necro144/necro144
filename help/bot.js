'use strict';
/* [NS] help bot. No AI service and no keys: it matches the question to the answers below and reads the public live
 * numbers from the stats site. To teach it something, add an entry to ANSWERS. */
const API = 'https://stats.necro144.com/stats/beta/api.php';
const DISCORD = 'https://discord.gg/w8nrqPb8vG';

const SERVERS = [
  { live: 'Deathmatch', name: 'Deathmatch Old School', game: 'Counter-Strike 1.6', ip: 'dm.necro144.com:27015', nosteam: true,
    words: ['deathmatch', 'death match', 'dm', 'cs', 'cs16', 'cs 1.6', '1.6', 'counter strike', 'counterstrike', 'surf'] },
  { live: 'Sven Co-op', name: 'Sven Co-op', game: 'Sven Co-op', ip: 'sven.necro144.com:27017', words: ['sven', 'coop', 'co-op'] },
  { live: 'Half-Life', name: 'Half-Life Crossfire', game: 'Half-Life', ip: 'hl.necro144.com:27018', nosteam: true,
    words: ['half life', 'half-life', 'halflife', 'hl', 'crossfire'] },
  { live: 'NMRiH', name: 'No More Room in Hell', game: 'No More Room in Hell (free on Steam)', ip: 'nmrih.necro144.com:27016',
    words: ['nmrih', 'no more room', 'zombie', 'zombies'] },
  { live: 'DoD:S', name: 'Day of Defeat: Source', game: 'Day of Defeat: Source', ip: 'dods.necro144.com:27019',
    words: ['dod', 'dods', 'day of defeat'] },
  { live: 'L4D2 Hardcore', name: 'Left 4 Dead 2 Hardcore', game: 'Left 4 Dead 2', ip: 'l4d2.necro144.com:27020',
    words: ['l4d', 'l4d2', 'left 4 dead', 'left for dead'] },
];

// text with [label](address) links
const link = (label, url) => `[${label}](${url})`;
const joinText = (s) => `${s.name} (${s.game})\nAddress: ${s.ip}\nOpen the console (~) and type: connect ${s.ip}\nOr ${link('join through Steam', 'steam://connect/' + s.ip)}.` +
  (s.nosteam ? '\nNon-Steam copies can join too.' : '');

let live = null, liveAt = 0;
async function getLive() {
  if (live && Date.now() - liveAt < 30000) return live;
  const r = await fetch(API + '?live=1', { cache: 'no-store' });
  if (!r.ok) throw new Error('live');
  live = await r.json();
  liveAt = Date.now();
  return live;
}
const unsure = () => `I can't read the live numbers right now. Try the ${link('live status page', 'https://necro144.com/play/')}.`;

async function whoIsOn(server) {
  try {
    const d = await getLive();
    const list = server ? [server] : SERVERS;
    const lines = list.map((s) => {
      const q = d.servers.find((x) => x.name === s.live);
      if (!q || !q.up) return `${s.name}: not answering right now`;
      const names = d.online.filter((p) => p.server === s.live).slice(0, 8).map((p) => p.name);
      return `${s.name}: ${q.players}/${q.max} on ${q.map}` + (names.length ? `\n   ${names.join(', ')}` : '');
    });
    return lines.join('\n');
  } catch (e) { return unsure(); }
}

async function records(server) {
  try {
    const r = await fetch(API + '?records=1');
    const groups = await r.json();
    const want = server && groups.find((g) => server.words.concat(server.name.toLowerCase(), server.live.toLowerCase()).includes(g.game.toLowerCase()));
    const g = want || groups[0];
    return `${g.game} records:\n` + g.items.slice(0, 5).map((i) => `${i.title}: ${i.value} (${i.name})`).join('\n') +
      `\n${link('All records', 'https://stats.necro144.com/stats/beta/?x=records')}`;
  } catch (e) { return `See ${link('the records board', 'https://stats.necro144.com/stats/beta/?x=records')}.`; }
}

// each entry: words that point to it (longer phrases count more) and the answer (text, or a function of the server named)
const ANSWERS = [
  { id: 'join', words: ['join', 'connect', 'ip', 'address', 'how to play', 'how do i play', 'enter', 'server ip'],
    a: (s) => (s ? joinText(s) : 'Which game? We have:\n' + SERVERS.map((x) => `${x.name}: ${x.ip}`).join('\n')) },
  { id: 'online', words: ['online', 'playing', 'players', 'who is on', "who's on", 'anyone', 'empty', 'map', 'status', 'server up', 'server down', 'offline', 'is it up'],
    a: (s) => whoIsOn(s) },
  { id: 'list', words: ['servers', 'what games', 'which games', 'list of servers', 'what do you have'],
    a: () => 'We run six servers:\n' + SERVERS.map((x) => `• ${x.name}: ${x.ip}`).join('\n') + `\n${link('Server page', 'https://necro144.com/servers/')}` },
  { id: 'vip', words: ['vip', 'free admin', 'perks', 'benefits', 'donate', 'buy vip'],
    a: () => `VIP is free and automatic: play 100 hours in total on our servers and you get VIP for 100 days.\nYou can also win VIP days with daily streaks, weekly challenges and the monthly season.\nIn Counter-Strike type /vip to see your perks menu or how close you are.` },
  { id: 'stats', words: ['stats', 'rank', 'kills', 'my score', 'profile', 'hours', 'play time', 'playtime'],
    a: () => `Type /rank in game chat (/me shows your play time).\nYour full profile is at ${link('stats.necro144.com', 'https://stats.necro144.com/')}: search your name or SteamID.` },
  { id: 'records', words: ['record', 'records', 'best player', 'top player', 'leaderboard', 'top 10', 'tops'], a: (s) => records(s) },
  { id: 'daily', words: ['daily', 'challenge', 'streak', 'season', 'reward', 'invite', 'points'],
    a: () => 'Type /daily in game to see today\'s challenge.\nPlaying days in a row gives VIP days (3, 7, 14 and 30 days). The top 3 of each monthly season win VIP days too.\nTo invite a friend: /mycode shows your code, and they type /invite <code>.' },
  { id: 'event', words: ['event', 'friday', 'tonight', 'survival night'],
    a: async () => {
      try {
        const e = (await getLive()).event;
        return `${e.name} on ${e.game}: ${new Date(e.start * 1000).toLocaleString([], { weekday: 'long', hour: '2-digit', minute: '2-digit' })} (your time).` +
          `\nPlay ${e.minutes} minutes for +${e.pts} season points.`;
      } catch (err) { return 'There is an event every Friday night, 8 to 11 PM Jordan time.'; }
    } },
  { id: 'report', words: ['report', 'cheater', 'hacker', 'cheating', 'bug', 'broken', 'complain', 'abuse'],
    a: () => `In game, type /report and what happened (for example: /report Ali is using a wallhack). The admins read every one.\nOutside the game, use ${link('the report page', 'https://report.necro144.com/')} or ${link('Discord', DISCORD)}.` },
  { id: 'suggest', words: ['suggest', 'suggestion', 'idea', 'request', 'add map', 'new map', 'can you add'],
    a: () => `In game, type /suggest and your idea. You can also post it on ${link('Discord', DISCORD)}.` },
  { id: 'ban', words: ['ban', 'banned', 'unban', 'appeal', 'kicked', 'why was i'],
    a: () => `Check ${link('the ban list', 'https://necro144.com/bans/')} to see the reason and when it ends.\nTo appeal, open ${link('the report page', 'https://report.necro144.com/')} or ask on ${link('Discord', DISCORD)} with your game name and SteamID. I can't lift bans myself.` },
  { id: 'rules', words: ['rule', 'rules', 'allowed', 'insult', 'swear', 'spam', 'advertise'],
    a: () => 'The main rules:\n• No cheating.\n• No insults: 5 strikes lead to a ban that gets longer each time.\n• No advertising or spam: two warnings, then a permanent ban.\n• Respect other players.' },
  { id: 'admin', words: ['admin', 'apply', 'moderator', 'staff', 'owner', 'who runs'],
    a: () => `${link('Who runs the servers', 'https://necro144.com/community/admins')}\nWant to help? Use the ${link('admin application', 'https://necro144.com/community/admin-application')} or ask on ${link('Discord', DISCORD)}.` },
  { id: 'discord', words: ['discord', 'community', 'chat with', 'contact', 'talk to', 'human'],
    a: () => `Join our ${link('Discord', DISCORD)}. That is the place to talk to the owner and the admins.` },
  { id: 'clan', words: ['clan', 'join ns', 'member', 'become a member'], a: () => `Here is how to ${link('join the clan', 'https://necro144.com/community/JoinUs')}.` },
  { id: 'download', words: ['download', 'fastdl', 'missing map', 'maps download', 'models', 'slow download'],
    a: () => `Custom maps, models and sounds download by themselves when you join. You can also get them first from ${link('the map library', 'https://necro144.com/fastdl/')}.` },
  { id: 'language', words: ['language', 'arabic', 'translate', 'translation', 'english', 'setlang'],
    a: () => 'Chat is translated for you. Set your language with /setlang in Counter-Strike, Sven Co-op and Half-Life (for example /setlang ar), or !lang on the other servers.' },
  { id: 'commands', words: ['command', 'commands', 'how to use', 'menu', 'guns', 'weapon', 'melee', 'rtv', 'vote map', 'change map'],
    a: (s) => 'Useful chat commands: /rank, /me, /daily, /report, /suggest, rtv (vote for another map).' +
      (s && s.live === 'Deathmatch' ? '\nDeathmatch: /guns picks your weapons, /vip opens VIP perks.' : '') +
      (s && s.live === 'NMRiH' ? '\nNMRiH: !tops shows the best survivors, !melee picks your melee from level 5.' : '') },
  { id: 'free', words: ['free', 'price', 'cost', 'pay'], a: () => 'Playing on our servers is free, and VIP is earned by playing.' },
];

const norm = (t) => ' ' + t.toLowerCase().replace(/[^a-z0-9.:'+-]+/g, ' ').replace(/[.:]+(\s|$)/g, ' ') + ' ';
const has = (text, w) => text.includes(' ' + w + ' ') || text.includes(' ' + w + 's ');
const findServer = (text) => SERVERS.find((s) => s.words.some((w) => has(text, w)));

let lastServer = null, lastTopic = null;

/** The solver's flow: greet, give the answer, check in, close. Returns {text, checkIn, server}. */
async function reply(raw) {
  const t = norm(raw);
  if (/^ (hi|hello|hey|yo|salam|marhaba|good (morning|evening|afternoon))\b.{0,12} $/.test(t)) return { text: 'Hello! What do you want to know about our servers?' };
  if (/^ (no|nope|nothing|that's all|thats all|no thanks|no thank you|bye|goodbye|thanks bye) $/.test(t)) return { text: 'You are welcome. See you in game!' };
  if (/^ (thanks|thank you|thx|ty|nice|great|ok|okay|cool) .{0,10}$/.test(t)) return { text: 'You are welcome! Anything else?' };

  const server = findServer(t);
  let best = null, score = 0;
  for (const x of ANSWERS) {
    const n = x.words.reduce((sum, w) => sum + (has(t, w) ? 1 + w.split(' ').length * w.length / 10 : 0), 0);
    if (n > score) { best = x; score = n; }
  }
  // "and sven?" keeps the last topic; a server name alone means "how do I join it"
  if (!best && server) best = ANSWERS.find((x) => x.id === (['join', 'online', 'records', 'commands'].includes(lastTopic) ? lastTopic : 'join'));
  if (!best) {
    return { text: `I don't know that one. Ask me how to join, who is playing, VIP, stats, bans or commands, or ask a person on ${link('Discord', DISCORD)}.` };
  }
  const about = server || (['join', 'online', 'commands'].includes(best.id) && lastTopic === best.id ? lastServer : null);
  lastTopic = best.id;
  if (server) lastServer = server;
  return { text: await best.a(about), checkIn: true };
}

// ---------------------------------------------------------------- the page
const log = document.getElementById('log');
// only [label](address) becomes a link; everything else (player names included) stays plain text
function bubble(text, who) {
  const box = document.createElement('div');
  box.className = 'msg ' + who;
  if (who === 'me') box.textContent = text;
  else {
    const re = /\[([^\[\]\n]+)\]\(((?:https|steam):\/\/[^\s()]+)\)/g;
    let at = 0, m;
    while ((m = re.exec(text))) {
      box.append(text.slice(at, m.index));
      const a = document.createElement('a');
      a.textContent = m[1];
      // links are only ever our own: a player name shaped like a link stays text
      if (/^(steam:\/\/connect\/[a-z0-9]+\.necro144\.com:\d+|https:\/\/([a-z]+\.)?necro144\.com\/|https:\/\/discord\.gg\/w8nrqPb8vG)/.test(m[2])) a.href = m[2];
      box.append(a.href ? a : m[0]);
      at = re.lastIndex;
    }
    box.append(text.slice(at));
  }
  log.append(box);
  box.scrollIntoView({ block: 'nearest' });
}

async function ask(q) {
  q = q.trim();
  if (!q) return;
  bubble(q, 'me');
  const r = await reply(q);
  bubble(r.text, 'bot');
  if (r.checkIn) bubble('Is there anything else I can help you with?', 'bot');
}

document.getElementById('form').addEventListener('submit', (e) => {
  e.preventDefault();
  const box = document.getElementById('q');
  ask(box.value);
  box.value = '';
});
for (const c of ['How do I join?', 'Who is online?', 'How do I get VIP?', 'I was banned', 'Report a cheater']) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = c;
  b.addEventListener('click', () => ask(c));
  document.getElementById('chips').append(b);
}
bubble('Hi, I am the [NS] help bot. Ask me anything about our game servers.', 'bot');
