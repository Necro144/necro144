'use strict';
/* [NS] help bot. No AI service and no keys: it matches the question to the answers below and reads the public live
 * numbers from the stats site. To teach it something, add an entry to ANSWERS. */
const API = 'https://stats.necro144.com/stats/beta/api.php';
const DISCORD = 'https://discord.gg/mkPSgChY3k';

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
  { id: 'vip', words: ['vip', 'free admin', 'perks', 'benefits', 'buy vip', 'get admin'],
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
  { id: 'download', words: ['download', 'fastdl', 'missing map', 'maps download', 'slow download'],
    a: () => `Custom maps, models and sounds download by themselves when you join. You can also get them first from ${link('the map library', 'https://necro144.com/fastdl/')}.` },
  { id: 'language', words: ['language', 'arabic', 'translate', 'translation', 'english', 'setlang'],
    a: () => 'Chat is translated for you. Set your language with /setlang in Counter-Strike, Sven Co-op and Half-Life (for example /setlang ar), or !lang on the other servers.' },
  { id: 'commands', words: ['command', 'commands', 'how to use', 'menu', 'melee', 'rtv', 'vote map', 'change map'],
    a: (s) => 'Useful chat commands: /rank, /me, /daily, /report, /suggest, rtv (vote for another map).' +
      (s && s.live === 'Deathmatch' ? '\nDeathmatch: /guns picks your weapons, /vip opens VIP perks.' : '') +
      (s && s.live === 'NMRiH' ? '\nNMRiH: !tops shows the best survivors, !melee picks your melee from level 5.' : '') },
  { id: 'free', words: ['free', 'price', 'cost', 'pay'], a: () => 'Playing on our servers is free, and VIP is earned by playing.' },
  // ---- playing and technical problems
  { id: 'cantjoin', words: ['cant connect', 'cannot connect', 'cant join', 'cannot join', 'not connecting', 'connection failed', 'connection problem', 'server not responding', 'timed out', 'timeout', 'retrying', 'not working', 'does not work', 'doesnt work', 'server not showing'],
    a: async (s) => 'Try these in order:\n1. Ask me "who is online" to see that the server is up.\n2. Open the console (~) and type connect with the address.\n3. Restart the game and Steam.\n4. Check your firewall or VPN.\nStill stuck? Send a screenshot on ' + link('Discord', DISCORD) + '.' + (s ? '\n\n' + joinText(s) : '') },
  { id: 'lag', words: ['lag', 'lagging', 'laggy', 'ping', 'high ping', 'fps', 'stutter', 'choke', 'loss', 'slow server', 'rates', 'smooth'],
    a: () => 'For lag:\n• Close downloads, streams and VPNs.\n• Use a cable instead of Wi-Fi if you can.\n• In Counter-Strike and Half-Life, try: rate 100000, cl_updaterate 101, cl_cmdrate 101.\nIf everyone lags on one server, tell the admins with /report.' },
  { id: 'crash', words: ['crash', 'crashed', 'crashing', 'freeze', 'frozen', 'game closes', 'black screen', 'error'],
    a: () => `Sorry about that. Verify the game files in Steam (right click the game, Properties, Installed Files, Verify), then join again.\nIf it still crashes, send the server name, the map and the error on ${link('Discord', DISCORD)}, or use ${link('the report page', 'https://report.necro144.com/')}.` },
  { id: 'console', words: ['console', 'open console', 'developer console', 'tilde', 'type connect'],
    a: () => 'The console key is ~ (under Esc). If nothing opens, turn on the developer console in the game\'s Options, under Keyboard then Advanced.' },
  { id: 'favorite', words: ['favorite', 'favourite', 'favorites', 'bookmark', 'save the server', 'server list', 'server browser', 'find the server'],
    a: () => 'In Steam open View, then Game Servers, then Favorites, press "Add a server" and paste the address. Ask me "how do I join" for the addresses.' },
  { id: 'need', words: ['download the game', 'get the game', 'where can i get', 'buy the game', 'do i need steam', 'need steam', 'non steam', 'nonsteam', 'cracked', 'requirements', 'mobile', 'phone', 'android', 'iphone', 'console players', 'xbox', 'playstation', 'ps4', 'ps5'],
    a: () => 'You play on a PC with the game installed.\n• No More Room in Hell is free on Steam.\n• Counter-Strike 1.6 and Half-Life also accept Non-Steam copies.\n• The other games need to be owned on Steam.\nPhones and consoles can\'t join, but you can follow the live numbers and stats from your phone.' },
  { id: 'voice', words: ['voice', 'mic', 'microphone', 'voice chat', 'talk in game', 'hear'],
    a: () => 'Voice chat uses your game\'s voice key (K in Counter-Strike unless you changed it). Check that your microphone is set in Steam and in the game. On No More Room in Hell everyone can hear everyone.' },
  { id: 'mute', words: ['mute', 'block player', 'gag', 'annoying', 'too loud', 'music in mic'],
    a: () => 'Open the scoreboard and click the speaker next to the player to mute them. If they are breaking the rules, type /report and their name.' },
  { id: 'chat', words: ['how to chat', 'team chat', 'type in chat', 'say in chat'],
    a: () => 'Press Y to chat with everyone or U for your team (the usual keys). Commands like /rank go in the same box.' },
  { id: 'stuck', words: ['stuck', 'unstuck', 'cant move', 'cannot move', 'glitched', 'trapped', 'inside a wall'],
    a: () => 'On No More Room in Hell type !stuck in chat and you are moved to a free spot. Type it again if you are still stuck.\nOn the other servers, type /report with the map name so the admins can check that spot.' },
  // ---- gameplay
  { id: 'bots', words: ['bot', 'bots', 'fake players', 'ai players'],
    a: () => 'The Deathmatch server fills with bots when a real player joins, so there is always someone to fight. They make room as more people arrive.' },
  { id: 'weapons', words: ['weapon', 'weapons', 'gun', 'guns', 'awp', 'ak47', 'm4', 'deagle', 'loadout', 'buy menu', 'ammo'],
    a: (s) => s && s.live === 'NMRiH' ? 'On No More Room in Hell you spawn with a starter kit. From level 5, !melee picks your melee weapon. Ammo is scarce, so share it.' : 'On the Deathmatch server type /guns to choose your weapons. On the other servers weapons work as in the game, or as the map gives them.' },
  { id: 'respawn', words: ['respawn', 'died', 'dead', 'revive', 'come back to life', 'join late', 'late join'],
    a: () => 'Deathmatch respawns you right away. On No More Room in Hell you come back after about a minute, and players who join late can get in too.' },
  { id: 'level', words: ['level', 'levels', 'level up', 'xp', 'experience', 'double xp'],
    a: () => 'On No More Room in Hell you gain levels by playing, with double XP on Friday and Saturday. Level 5 unlocks !melee. Type !tops to see the best survivors.' },
  { id: 'skins', words: ['skin', 'skins', 'models', 'knife', 'knives', 'cosmetic'],
    a: () => `Custom models download by themselves where we use them. For requests, type /suggest in game. The NMRiH skin menu is off at the moment.` },
  { id: 'team', words: ['team', 'teams', 'switch team', 'change team', 'team balance', 'unbalanced', 'stacked', 'spectate', 'spectator'],
    a: () => 'Press M to change team or go spectator in most of these games. Teams on Deathmatch balance themselves. If a team is stacked on purpose, use /report.' },
  { id: 'camp', words: ['camp', 'camping', 'camper', 'spawn kill', 'spawnkill', 'spawn camping', 'teamkill', 'team kill', 'friendly fire', 'griefing', 'griefer', 'troll', 'trolling', 'blocking'],
    a: () => 'Don\'t grief, team kill on purpose or ruin the game for others. If someone does it, type /report with their name and what they did.' },
  { id: 'votekick', words: ['vote kick', 'votekick', 'kick player', 'kick him', 'ban him', 'ban someone'],
    a: () => 'Only admins kick and ban. Type /report with the player name and what happened.' },
  { id: 'full', words: ['server full', 'full server', 'no slot', 'slots', 'reserved slot', 'password', 'private server'],
    a: () => 'Our servers are open to everyone and need no password. If one is full, wait a moment or try another one. Ask me "who is online" to check.' },
  { id: 'oldmodes', words: ['jailbreak', 'gungame', 'gun game', 'bhop', 'bunny', 'base builder', 'basebuilder', 'horror', 'ttt', 'trouble in terrorist', 'zombie plague', 'hide and seek', 'hidenseek', 'deathrun', 'kz', 'minecraft', 'css', 'counter strike source', 'tf2', 'team fortress', 'csgo', 'cs2', 'valorant', 'fortnite', 'gta', 'rust'],
    a: () => `That isn't running as one of our servers right now. You can read about our game modes on ${link('the server page', 'https://necro144.com/servers/')}, and ask for one with /suggest or on ${link('Discord', DISCORD)}.` },
  { id: 'maps', words: ['maps', 'map list', 'map rotation', 'nominate', 'next map', 'time left', 'timeleft'],
    a: () => `Type rtv to vote for another map, nominate to propose one, and timeleft to see the time. Map packs are in ${link('the map library', 'https://necro144.com/fastdl/')}.` },
  { id: 'demos', words: ['demo', 'demos', 'recording', 'record a match', 'proof', 'evidence', 'screenshot', 'video'],
    a: () => `For a report, a screenshot or video helps a lot. Post it on ${link('the report page', 'https://report.necro144.com/')} with the server and the time.` },
  { id: 'resetstats', words: ['reset my stats', 'reset rank', 'delete my stats', 'lost my stats', 'stats gone', 'wrong stats', 'stats not saving', 'change my name', 'name change', 'new steam'],
    a: () => `Stats follow your SteamID, so a new name keeps them. A different Steam account or Non-Steam ID starts fresh. For anything wrong with your stats, ask on ${link('Discord', DISCORD)}.` },
  { id: 'steamid', words: ['steamid', 'steam id', 'my id'],
    a: () => 'Type status in the game console: your SteamID is on the line with your name.' },
  // ---- about us
  { id: 'who', words: ['who are you', 'are you a bot', 'are you human', 'are you real', 'your name', 'are you ai'],
    a: () => `I'm the [NS] help bot, an automatic helper, not a person. For a person, join ${link('Discord', DISCORD)}.` },
  { id: 'can', words: ['what can you do', 'what can i ask', 'help', 'help me', 'i need help', 'support', 'question', 'problem', 'issue'],
    a: () => TOPICS },
  { id: 'how', words: ['how are you', 'whats up', "what's up", 'sup'], a: () => 'Doing well, thank you! What can I help you with?' },
  { id: 'about', words: ['what is ns', 'night shift', 'about', 'how old', 'history', 'jordan', 'where are you', 'server location', 'where is the server'],
    a: () => `[NS] Night-Shift is a gaming community run by Necro from Amman, Jordan. The servers are hosted in Europe.\n${link('Community history', 'https://necro144.com/about/gaminghistory')}` },
  { id: 'age', words: ['age', 'how old do i need', 'kids'], a: () => `We don't list an age limit here. Follow the rules of the game and of our servers. You can ask the staff on ${link('Discord', DISCORD)}.` },
  { id: 'donate', words: ['donate', 'donation', 'sponsor', 'support the server', 'partnership', 'advertise my server', 'collab'],
    a: () => `Thank you for asking. Talk to the owner on ${link('Discord', DISCORD)}. Please don't advertise in game, it leads to a ban.` },
  { id: 'privacy', words: ['privacy', 'my data', 'do you save', 'ip logged'],
    a: () => 'This help page does not save what you type. The game servers keep play statistics and chat logs so admins can deal with problems.' },
  { id: 'sorry', words: ['sorry', 'my bad'], a: () => 'No problem at all. What can I help you with?' },
  { id: 'rude', words: ['fuck', 'shit', 'stupid', 'useless', 'idiot', 'noob', 'trash'],
    a: () => `Sorry I wasn't much help. Tell me what you need in a few words, or ask a person on ${link('Discord', DISCORD)}.` },
];

// gamer shorthand is written out first
const SHORT = { u: 'you', ur: 'your', r: 'are', pls: 'please', plz: 'please', srv: 'server', svr: 'server', sv: 'server', wanna: 'want to', gonna: 'going to', hw: 'how', cant: 'cant', "can't": 'cant', "doesn't": 'doesnt', yea: 'yes', yeah: 'yes', yep: 'yes', yup: 'yes', ya: 'yes', nah: 'no', thx: 'thanks', ty: 'thanks', hlp: 'help', conect: 'connect', conncet: 'connect', joni: 'join', jion: 'join', serer: 'server' };
const norm = (t) => ' ' + t.toLowerCase().replace(/[’`]/g, "'").replace(/[^a-z0-9.:'+-]+/g, ' ').replace(/[.:]+(\s|$)/g, ' ').trim().split(' ').map((w) => SHORT[w] || w).join(' ') + ' ';
// one letter wrong, missing, extra or swapped still counts (only for longer words)
function near(a, b) {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1 || Math.min(a.length, b.length) < 5) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || a.slice(i) === b.slice(i + 1) ||
    (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
}
const has = (text, w) => text.includes(' ' + w + ' ') || text.includes(' ' + w + 's ');
const findServer = (text) => SERVERS.find((s) => s.words.some((w) => has(text, w)));

const TOPICS = 'Of course. You can ask me about:\n• joining a server\n• who is playing and on which map\n• VIP, ranks, stats and records\n• bans, reports and rules\n• lag, crashes or not being able to connect\nWhat do you need?';
// words that carry no question of their own: "yes, help me please" is still just asking for help
const FILLER = /\b(yes|sure|ok|okay|please|help|me|i|need|want|to|some|can|could|would|you|a|an|the|with|something|assist|assistance|question|have|got|do|of course|more|else|one|thing)\b/g;

let lastServer = null, lastTopic = null, asked = false;

/** The solver's flow: greet, give the answer, check in, close. Returns {text, checkIn}. */
async function reply(raw) {
  const t = norm(raw), bare = t.trim();
  if (!bare) return { text: TOPICS };
  if (/^(hi+|hello|hey+|yo|salam|salaam|marhaba|hola|good (morning|evening|afternoon|night))( there| bot| all| guys| bro)?$/.test(bare)) return { text: 'Hello! What do you want to know about our servers?' };
  if (/^(no|nope|nothing|that's all|thats all|that is all|no thanks|no thank you|all good|i'm good|im good|bye|goodbye|cya|gg|thanks bye|no that's all|no thats all)$/.test(bare)) return { text: 'You are welcome. See you in game!' };
  if (/^(thanks|thank you|nice|great|cool|good|awesome|perfect|got it|ok thanks|okay thanks)( so much| a lot| bro| man| bot)?$/.test(bare)) return { text: 'You are welcome! Anything else?' };
  const server = findServer(t);
  if (!server && !bare.replace(FILLER, ' ').trim()) {
    const yes = /^(yes|sure|ok|okay|of course)\b/.test(bare);
    return { text: asked && yes && !/help/.test(bare) ? 'Sure, what would you like to know?' : TOPICS };
  }

  let best = null, score = 0;
  const words = bare.split(' ');
  for (const x of ANSWERS) {
    const n = x.words.reduce((sum, w) => {
      const exact = has(t, w), typo = !exact && !w.includes(' ') && words.some((v) => near(v, w));
      if (!exact && !typo) return sum;
      return sum + (1 + w.split(' ').length * w.length / 10) * (typo ? 0.6 : 1);
    }, 0);
    // vague words only win when nothing more exact was said
    const weighed = x.id === 'can' ? n * 0.5 : n;
    if (weighed > score) { best = x; score = weighed; }
  }
  // "and sven?" keeps the last topic; a server name alone means "how do I join it"
  if (server && (!best || best.id === 'can' || /^(and|what about|how about)\b/.test(bare))) {
    best = ANSWERS.find((x) => x.id === (['join', 'online', 'records', 'commands', 'weapons'].includes(lastTopic) ? lastTopic : 'join'));
  }
  if (!best) {
    return { text: `I'm not sure what you mean. Try a few words like "join", "lag", "VIP" or "I was banned".\nFor anything else, ask a person on ${link('Discord', DISCORD)}.` };
  }
  const about = server || (['join', 'online', 'commands'].includes(best.id) && lastTopic === best.id ? lastServer : null);
  lastTopic = best.id;
  if (server) lastServer = server;
  return { text: await best.a(about), checkIn: !['can', 'who', 'how', 'sorry', 'rude'].includes(best.id) };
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
      if (/^(steam:\/\/connect\/[a-z0-9]+\.necro144\.com:\d+|https:\/\/([a-z]+\.)?necro144\.com\/|https:\/\/discord\.gg\/mkPSgChY3k)/.test(m[2])) a.href = m[2];
      box.append(a.href ? a : m[0]);
      at = re.lastIndex;
    }
    box.append(text.slice(at));
  }
  log.append(box);
  toBottom();
}
function toBottom() {
  log.scrollTop = log.scrollHeight;
}

async function ask(q) {
  q = q.trim();
  if (!q) return;
  bubble(q, 'me');
  const r = await reply(q);
  asked = true;
  bubble(r.text, 'bot');
  if (r.checkIn) bubble('Is there anything else I can help you with?', 'bot');
}
// the phone keyboard shrinks the screen: stay on the latest message
window.addEventListener('resize', toBottom);

document.getElementById('form').addEventListener('submit', (e) => {
  e.preventDefault();
  const box = document.getElementById('q');
  ask(box.value);
  box.value = '';
});
for (const c of ['How do I join?', 'Who is online?', 'How do I get VIP?', 'I was banned', 'Report a cheater', "I can't connect", 'I have lag', 'I am stuck', 'Commands']) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = c;
  b.addEventListener('click', () => ask(c));
  document.getElementById('chips').append(b);
}
bubble('Hi, I am the [NS] help bot. Ask me anything about our game servers.', 'bot');
