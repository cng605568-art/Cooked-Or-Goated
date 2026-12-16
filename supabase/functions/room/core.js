// Generated from index.html by tools/sync-core.mjs. Edit it there, not here.
/* <core> */
const VOTE_MS = 12000;      // length of a round
const SETTLE_MS = 700;      // pause after the last vote so "6/6 voted" lands
const REVEAL_MS = 1500;     // drumroll before the receipt shows
const BOT_GAP = [800, 2200]; // each bot votes this long after the one before it
const MAX_PLAYERS = 10;
const LOOK_COUNT = 12;      // faces to hand out
const STALE_MS = 90000;     // a player this quiet has crashed or lost signal
const AWAY_MS = 4000;       // grace period so a page refresh keeps your seat

const rand = (min, max) => min + Math.random() * (max - min);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const shuffle = (list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const curly = (s) => String(s).replace(/(^|[\s(])"/g, '$1\u201C').replace(/"/g, '\u201D').replace(/(^|[\s(])'/g, '$1\u2018').replace(/'/g, '\u2019');

function makeCode() {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const digits = '23456789';
  return pick(letters) + pick(letters) + pick(digits) + pick(digits);
}
const cleanCode = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
const cleanName = (s) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 12).trim();

/* ==================================================================
   PROMPT DECK
================================================================== */
const DECK = [
  ['cooked', 'Who is most likely to peak in 10th grade?'],
  ['cooked', 'Who has the most terrifying camera roll in this room?'],
  ['cooked', 'Who is getting kicked out of prom first?'],
  ['cooked', 'Who would survive 0 seconds in a zombie apocalypse?'],
  ['cooked', 'Who lies about their screen time?'],
  ['cooked', 'Who says "on my way" while still in the shower?'],
  ['cooked', 'Who starts the group project at 11:52 the night it is due?'],
  ['cooked', 'Who would fall for "hey it\'s mom, this is my new number"?'],
  ['cooked', 'Who has 47,000 unread emails and feels nothing?'],
  ['cooked', 'Who would accidentally like their crush\'s post from 2019?'],
  ['cooked', 'Who sends voice memos that should have been a podcast?'],
  ['cooked', 'Who is tripping on stage at graduation?'],
  ['cooked', 'Who has Googled "is it illegal to" this week?'],
  ['cooked', 'Who drives like the GPS personally insulted them?'],
  ['cooked', 'Who turns every story into a story about themselves?'],
  ['cooked', 'Who would lose a debate to a fourth grader?'],
  ['cooked', 'Who says "I\'m not hungry" and then eats all your fries?'],
  ['cooked', 'Who is going viral for the worst possible reason?'],
  ['cooked', 'Who owes this group money and is acting normal about it?'],
  ['cooked', 'Who types "LMAOOO" with a completely straight face?'],
  ['cooked', 'Who gets lost in their own neighborhood at 2% battery?'],
  ['cooked', 'Who would reply-all to the entire school by accident?'],
  ['cooked', 'Who leaves you on read and then posts a story?'],
  ['cooked', 'Who folds first when a teacher asks "who did this?"'],
  ['cooked', 'Who still has their ex\'s streaming password?'],
  ['cooked', 'Who would get banned from a trampoline park?'],
  ['cooked', 'Who practices arguments in the shower and still loses them?'],
  ['goated', 'Who is secretly carrying this entire friend group?'],
  ['goated', 'Who could talk their way out of literally any detention?'],
  ['goated', 'Who would actually win a reality show?'],
  ['goated', 'Who gives advice so good it should come with an invoice?'],
  ['goated', 'Who shows up in five minutes when you text "I need help"?'],
  ['goated', 'Who is getting a standing ovation at graduation?'],
  ['goated', 'Who aces the test after "not studying at all"?'],
  ['goated', 'Who deserves aux privileges for life?'],
  ['goated', 'Who survives the zombie apocalypse and starts a government?'],
  ['goated', 'Who gets famous and still answers our texts?'],
  ['goated', 'Who makes the worst class of the day worth going to?'],
  ['goated', 'Who would you call from an airport at 2 AM?'],
  ['goated', 'Who wins a fight against a goose?'],
  ['goated', 'Who could run this school better than the principal?'],
  ['goated', 'Who is thanking us in their Oscars speech?'],
  ['goated', 'Who would you trust to order for the whole table?'],
  ['goated', 'Who has never once missed with a caption?'],
].map(([kind, text]) => ({ kind, text: curly(text) }));

/* ==================================================================
   BOTS
   {w} is the round's winner, {u} is whoever the bot is talking to.
================================================================== */
const BOTS = [
  { name: 'Tyler', look: 0, lines: {
    join: ['yo'],
    vote: ['this one is free', 'bro i know EXACTLY who', 'voted in 0.2 seconds', 'if yall say me im leaving'],
    cooked: ['{w} bro 😭', '{w} got sent to the shadow realm', 'not even close LMAO', 'bro {w} go home'],
    goated: ['W {w}', 'ok {w} i see you', '{w} carried fr'],
    selfCooked: ['who voted for me', 'this app is broken', 'nah run it back'],
    selfGoated: ['told yall', 'light work', 'finally some respect'],
    tie: ['a TIE?? run it back'],
    reply: ['bro', 'real', 'lmaoo ok {u}'],
    rage: ['LMAOOO {u} LEFT', '{u} will be back in 4 seconds'] } },
  { name: 'Chloe', look: 1, lines: {
    join: ['HIIII'],
    vote: ['STOP this is so targeted', 'im SCREAMING who wrote this', 'ok im not saying names but', 'wait this one is actually hard'],
    cooked: ['{w} IM SO SORRY (im not)', 'STOPPP {w}', 'i voted {w} and id do it again', 'the way i KNEW it was {w}'],
    goated: ['{w} I LOVE YOU', 'as you SHOULD {w}', 'ok wait im emotional'],
    selfCooked: ['WHO SAID ME', 'im blocking all of you', 'this is defamation'],
    selfGoated: ['IM CRYING thank you', 'ok i take back everything i said'],
    tie: ['yall are COWARDS pick one'],
    reply: ['{u} PLEASE', 'omg', 'HELLO??'],
    rage: ['{u} COME BACK you forgot your charger', 'the DRAMA'] } },
  { name: 'Jayden', look: 2, lines: {
    join: ['who added me'],
    vote: ['nah 💀', 'didnt even read the rest', 'we all thinking the same person', 'easiest vote of my life'],
    cooked: ['{w} 💀💀💀', 'medium well', 'rip {w}', 'thats crazy {w}'],
    goated: ['{w} valid', 'nobody else was close', 'goat behavior'],
    selfCooked: ['...', 'bet', 'yall foul 💀'],
    selfGoated: ['obviously', '👑'],
    tie: ['thats so mid'],
    reply: ['💀', 'say less'],
    rage: ['and nobody stopped them', 'peace'] } },
  { name: 'Maya', look: 3, lines: {
    join: ['Good evening.'],
    vote: ['I have a spreadsheet for this.', 'I voted with evidence.', 'No further comment.', 'Interesting question. Concerning answers.'],
    cooked: ['{w}, the data does not lie.', 'Saving this for {w}\'s wedding.', 'Statistically fair.'],
    goated: ['Correct.', '{w} earned it. I checked.', 'A rare good decision from this group.'],
    selfCooked: ['I would like to see the methodology.', 'Noted. All of you. Noted.'],
    selfGoated: ['I know.', 'Thank you. I voted for me.'],
    tie: ['Inconclusive. Embarrassing.'],
    reply: ['Okay, {u}.', 'Bold.'],
    rage: ['{u} has done this three times today.', 'Predictable.'] } },
  { name: 'Marcus', look: 4, lines: {
    join: ['present'],
    vote: ['objection, leading question', 'respectfully it\'s not close', 'my lawyer said don\'t type in here', 'requesting a recount in advance'],
    cooked: ['thoughts and prayers to {w}', 'the court has spoken {w}', '{w} i defended you for as long as i could'],
    goated: ['{w} thank you for your service', 'standing up and clapping rn', 'put {w} on the money'],
    selfCooked: ['i will be appealing', 'i was told this was a safe space'],
    selfGoated: ['id like to thank my mom', 'speech coming in 5 min'],
    tie: ['hung jury'],
    reply: ['sustained', '{u} thats going in the record'],
    rage: ['let the record show {u} fled', 'the defense rests'] } },
];
const botByName = (name) => BOTS.find((b) => b.name === name);

/* ---------- rules: plain functions that change a room record ---------- */
const Rules = {
  blank: (code) => ({
    code, rev: 0, phase: 'waiting', round: 0, deal: 0, players: [], roster: [], votes: {},
    host: '', locked: false, out: [],
    prompt: null, deck: [], queue: [], agenda: [], chat: [], chatSeq: 0, tally: {},
    startedAt: 0, deadline: 0, closeAt: 0, pausedAt: 0, result: null, fx: null,
  }),

  seat(r, { id, name, bot = false, look }) {
    const already = r.players.find((p) => p.id === id);
    if (already) { already.away = 0; return already; }
    if (r.players.length >= MAX_PLAYERS) return null;
    const taken = new Set(r.players.map((p) => p.name.toLowerCase()));
    let label = name;
    for (let n = 2; taken.has(label.toLowerCase()); n++) label = `${name.slice(0, 10)} ${n}`;
    const used = new Set(r.players.map((p) => p.look));
    const order = bot ? [look] : [5, 6, 7, 8, 9, 10, 11, 0, 1, 2, 3, 4];
    const face = order.find((i) => !used.has(i)) ?? Array.from({ length: LOOK_COUNT }, (_, i) => i).find((i) => !used.has(i));
    const player = { id, name: label, look: face, bot, away: 0 };
    r.players.push(player);
    if (!bot && !r.host) r.host = id;
    return player;
  },

  unseat(r, id) {
    const gone = r.players.find((p) => p.id === id);
    r.players = r.players.filter((p) => p.id !== id);
    r.agenda = r.agenda.filter((a) => a.id !== id);
    if (r.host === id) r.host = r.players.find((p) => !p.bot)?.id ?? '';
    return gone;
  },

  say(r, who, text, kind = 'msg', t = 0) {
    r.chat.push({ n: ++r.chatSeq, t, id: who?.id ?? '', name: who?.name ?? '', look: who?.look ?? 0, text, kind });
    r.chat = r.chat.slice(-60);
  },

  plan(r, at, job) { r.agenda.push({ at, ...job }); },

  addBots(r, now) {
    const here = new Set(r.players.map((p) => p.name));
    const free = BOTS.filter((b) => !here.has(b.name) && !r.agenda.some((a) => a.job === 'join' && a.bot === b.name))
      .slice(0, MAX_PLAYERS - r.players.length);
    free.forEach((b, i) => Rules.plan(r, now + 260 + i * 330, { job: 'join', bot: b.name }));
    const greeter = pick(free.length ? free : BOTS);
    if (free.length) Rules.plan(r, now + 900 + free.length * 330, { job: 'say', bot: greeter.name, text: greeter.lines.join[0] });
    return free.length > 0;
  },

  nextPrompt(r) {
    if (r.queue.length) return r.queue.shift();
    if (!r.deck.length) r.deck = shuffle(DECK.map((_, i) => i));
    return DECK[r.deck.pop()];
  },

  deal(r, now, { prompt, sameRound = false } = {}) {
    if (!sameRound) r.round++;
    r.deal++;
    r.phase = 'voting';
    r.prompt = prompt || Rules.nextPrompt(r);
    r.roster = r.players.filter((p) => !p.away).map(({ id, name, look, bot }) => ({ id, name, look, bot }));
    r.votes = {};
    r.startedAt = now;
    r.deadline = now + VOTE_MS;
    r.closeAt = 0;
    r.pausedAt = 0;
    r.result = null;
    r.agenda = r.agenda.filter((a) => a.job === 'join');

    // Bots lean toward one favourite per question, so most rounds have a clear loser.
    const bots = shuffle(r.roster.filter((p) => p.bot));
    const crowd = shuffle(r.roster.map((p) => p.id));
    const weight = Object.fromEntries(crowd.map((id, i) => [id, i === 0 ? 3.4 : i === 1 ? 1.9 : 1]));
    const lanes = Math.max(1, Math.ceil(bots.length / 5));
    const clock = Array(lanes).fill(now);
    bots.forEach((b, i) => {
      const lane = i % lanes;
      clock[lane] += rand(...BOT_GAP);
      const options = r.roster.map((p) => [p.id, p.id === b.id ? 0.15 : weight[p.id]]);
      let roll = Math.random() * options.reduce((sum, o) => sum + o[1], 0);
      const target = options.find((o) => (roll -= o[1]) <= 0) ?? options[0];
      Rules.plan(r, clock[lane], { job: 'vote', id: b.id, target: target[0] });
    });
    if (bots.length && Math.random() < 0.6) {
      const b = pick(bots);
      Rules.plan(r, now + rand(1500, 5200), { job: 'say', id: b.id, text: pick(botByName(b.name).lines.vote) });
    }
  },

  vote(r, now, id, target) {
    if (r.phase !== 'voting' || r.votes[id]) return false;
    if (!r.roster.some((p) => p.id === id) || !r.roster.some((p) => p.id === target)) return false;
    r.votes[id] = target;
    Rules.checkClose(r, now);
    return true;
  },

  name: (r, id) => r.players.find((p) => p.id === id)?.name ?? 'Someone',
  voters: (r) => r.roster.filter((p) => r.players.some((q) => q.id === p.id)),

  checkClose(r, now) {
    if (r.phase === 'voting' && !r.closeAt && Rules.voters(r).every((p) => r.votes[p.id])) r.closeAt = now + SETTLE_MS;
  },

  finish(r, now) {
    const total = Object.keys(r.votes).length;
    const rows = r.roster.map((p) => {
      const votes = Object.values(r.votes).filter((t) => t === p.id).length;
      return { ...p, votes, pct: total ? Math.round((votes / total) * 1000) / 10 : 0 };
    }).sort((a, b) => b.votes - a.votes);
    const winners = total ? rows.filter((p) => p.votes === rows[0].votes) : [];
    const kind = total ? r.prompt.kind : 'mistrial';
    winners.forEach((w) => {
      const t = (r.tally[w.id] ||= { cooked: 0, goated: 0 });
      t[kind]++;
    });
    r.phase = 'verdict';
    r.agenda = r.agenda.filter((a) => a.job === 'join');
    r.result = { at: now, kind, total, rows, winners: winners.map((w) => w.id) };
    r.votes = {}; // counted, so forget who picked who

    const bots = shuffle(r.players.filter((p) => p.bot));
    const solo = winners.length === 1 ? winners[0] : null;
    let at = now + REVEAL_MS + 1100;
    const speak = (b, key) => {
      const text = pick(botByName(b.name).lines[key]).replaceAll('{w}', solo?.name ?? '');
      Rules.plan(r, at, { job: 'say', id: b.id, text });
      at += rand(900, 2100);
    };
    const accused = solo && bots.find((b) => b.id === solo.id);
    const crowd = bots.filter((b) => b !== accused);
    if (bots.length && total) {
      if (crowd[0]) speak(crowd[0], solo ? kind : 'tie');
      if (accused) speak(accused, kind === 'cooked' ? 'selfCooked' : 'selfGoated');
      if (solo && crowd[1] && Math.random() < 0.55) speak(crowd[1], kind);
    }
  },

  lastSeen: () => 0, // replaced by whoever is running the room

  /* anything whose time has come */
  isDue(r, now) {
    if (r.players.some((p) => Rules.gone(r, p, now))) return true;
    if (r.pausedAt) return false;
    if (r.agenda.some((a) => a.at <= now)) return true;
    return r.phase === 'voting' && now >= Math.min(r.deadline, r.closeAt || Infinity);
  },
  gone(r, p, now) {
    if (p.bot) return false;
    if (p.away) return now - p.away > AWAY_MS;
    const seen = Rules.lastSeen(r, p.id);
    return seen > 0 && now - seen > STALE_MS;
  },
  advance(r, now) {
    if (!Rules.isDue(r, now)) return false;
    r.players.filter((p) => Rules.gone(r, p, now)).forEach((p) => {
      Rules.unseat(r, p.id);
      Rules.say(r, null, `${p.name} left the room`, 'sys');
    });
    Rules.checkClose(r, now);
    if (r.pausedAt) return true;
    const due = r.agenda.filter((a) => a.at <= now).sort((a, b) => a.at - b.at);
    r.agenda = r.agenda.filter((a) => a.at > now);
    due.forEach((a) => {
      if (a.job === 'join') {
        const b = botByName(a.bot);
        Rules.seat(r, { id: `bot-${b.name.toLowerCase()}`, name: b.name, bot: true, look: b.look });
      } else if (a.job === 'vote') {
        Rules.vote(r, now, a.id, a.target);
      } else if (a.job === 'say') {
        const who = r.players.find((p) => p.id === a.id || (a.bot && p.name === a.bot && p.bot));
        if (who) Rules.say(r, who, a.text);
      } else if (a.job === 'note') {
        Rules.say(r, null, a.text, 'sys');
      }
    });
    if (r.phase === 'voting' && now >= Math.min(r.deadline, r.closeAt || Infinity)) Rules.finish(r, now);
    return true;
  },

  /* opening the study notes while playing alone stops the clock */
  pause(r, now) {
    const people = r.players.filter((p) => !p.bot && !p.away);
    if (r.pausedAt || r.phase !== 'voting' || people.length !== 1) return false;
    r.pausedAt = now;
    return true;
  },
  resume(r, now) {
    if (!r.pausedAt) return false;
    const gap = now - r.pausedAt;
    r.agenda.forEach((a) => { a.at += gap; });
    r.startedAt += gap;
    r.deadline += gap;
    if (r.closeAt) r.closeAt += gap;
    r.pausedAt = 0;
    return true;
  },
};

/* ---------- everything a player can do ----------
   (room, now, player id, arguments) => false when nothing changed.
   The same functions run in the browser for same-browser rooms and on
   the server for online rooms, so a modified page can't cheat. */
const clip_ = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const Ops = {
  bots: (r, now) => Rules.addBots(r, now),
  start(r, now) {
    if (r.phase !== 'waiting' || r.players.length < 2) return false;
    Rules.deal(r, now);
  },
  vote(r, now, id, { deal, target }) {
    return r.deal === deal && Rules.vote(r, now, id, target);
  },
  skip(r, now, id, { deal }) {
    if (r.phase !== 'voting' || r.deal !== deal || r.closeAt) return false;
    Rules.say(r, null, `${Rules.name(r, id)} skipped that one`, 'sys');
    r.deck = shuffle(r.deck);
    Rules.deal(r, now, { sameRound: true });
  },
  next(r, now, id, { deal }) {
    if (r.phase !== 'verdict' || r.deal !== deal) return false;
    if (r.players.filter((p) => !p.away).length < 2) r.phase = 'waiting';
    else Rules.deal(r, now);
  },
  ask(r, now, id, { text, kind, when }) {
    const prompt = { text: curly(clip_(text, 110)), kind: kind === 'goated' ? 'goated' : 'cooked', by: Rules.name(r, id) };
    if (prompt.text.length < 4) return false;
    if (when === 'next') {
      if (r.queue.length >= 10) return false;
      r.queue.push(prompt);
      Rules.say(r, null, `${prompt.by} saved a question for next round`, 'sys');
    } else {
      if (r.phase === 'waiting' || r.players.length < 2) return false;
      Rules.say(r, null, `${prompt.by} wrote a question`, 'sys');
      Rules.deal(r, now, { prompt, sameRound: r.phase === 'voting' });
    }
  },
  chat(r, now, id, { text }) {
    const who = r.players.find((p) => p.id === id);
    const line = clip_(text, 120);
    if (!who || !line || r.chat.filter((m) => m.id === id && now - m.t < 4000).length >= 8) return false;
    Rules.say(r, who, line, 'msg', now);
    const bots = r.players.filter((p) => p.bot);
    if (bots.length && Math.random() < 0.6) {
      const b = pick(bots);
      Rules.plan(r, now + rand(...BOT_GAP), { job: 'say', id: b.id, text: pick(botByName(b.name).lines.reply).replaceAll('{u}', who.name) });
    }
  },
  rage(r, now, id) {
    const who = r.players.find((p) => p.id === id);
    if (!who || now - (r.fx?.at ?? 0) < 1500) return false;
    r.fx = { n: (r.fx?.n ?? 0) + 1, name: who.name, at: now };
    Rules.say(r, null, `${who.name} left the chat`, 'sys');
    Rules.plan(r, now + 4000, { job: 'note', text: `${who.name} came back 4 seconds later` });
    const bots = r.players.filter((p) => p.bot);
    if (bots.length) {
      const b = pick(bots);
      Rules.plan(r, now + rand(1500, 2600), { job: 'say', id: b.id, text: pick(botByName(b.name).lines.rage).replaceAll('{u}', who.name) });
    }
  },
  pause: (r, now) => Rules.pause(r, now),
  resume: (r, now) => Rules.resume(r, now),
  leave(r, now, id) {
    const gone = Rules.unseat(r, id);
    if (!gone) return false;
    Rules.say(r, null, `${gone.name} left the room`, 'sys');
    Rules.checkClose(r, now);
  },
  away(r, now, id) {
    const p = r.players.find((q) => q.id === id);
    if (!p) return false;
    p.away = now;
  },
  /* host only */
  kick(r, now, id, { target }) {
    if (r.host !== id || target === id) return false;
    const gone = Rules.unseat(r, target);
    if (!gone) return false;
    if (!gone.bot) r.out = [...r.out, target].slice(-40);
    Rules.say(r, null, `${gone.name} was removed`, 'sys');
    Rules.checkClose(r, now);
  },
  lock(r, now, id, { on }) {
    if (r.host !== id || r.locked === !!on) return false;
    r.locked = !!on;
    Rules.say(r, null, on ? 'The room is locked' : 'The room is open again', 'sys');
  },
};

/* what other people's devices are allowed to see: who has voted but not
   for whom, and nothing about upcoming bot votes, questions or the deck */
function publicView(r) {
  const { deck, votes, queue, agenda, ...rest } = r;
  return {
    ...rest,
    deck: [],
    votes: Object.fromEntries(Object.keys(votes).map((id) => [id, 1])),
    queue: queue.map((q) => ({ by: q.by })),
    agenda: agenda.map((a) => ({ at: a.at, job: a.job })),
  };
}

export { cleanCode, cleanName, MAX_PLAYERS, Ops, publicView, Rules };
