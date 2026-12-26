// Dimensions (1 unit is about 10 cm), drawer addresses, and every printed fact.
export const COLS = 10,
  ROWS = 7,
  PX = 1.86,
  PY = 1.42;
export const FRONT = { w: 1.66, h: 1.2, d: 0.2 },
  CARD = { w: 1.45, h: 0.87, t: 0.012 };
export const X = (c) => (c - (COLS - 1) / 2) * PX,
  Y = (r) => 10.42 - PY * r;
export const HALF_W = (COLS * PX) / 2 + 0.24,
  TOP = 11.42,
  DEPTH = 5.2,
  WALL_Z = -5.5,
  BASE = 1.0;
// one card in the long drawer stands for 500 companies: 29,184 / 500 and 393,836 / 500, rounded
export const JUNE = 58,
  NOV = 788,
  STEP = 0.0268,
  LONG = NOV * STEP + 1.0;

// the drawers that matter to the story
export const CELL = {
  hero: [6, 1],
  hop1: [4, 2],
  hop2: [2, 2],
  long: [3, 0],
  jam: [8, 1],
  net: [1, 1],
  platform: [0, 3],
  outage: [9, 3],
  safety: [0, 4],
};

const WORDS =
  `Airtable;Alerts;API calls;Aria;Backups;Bots;Breezetake;Captions;Claude API;Claude Code;Companies;Contacts;Copy analysis;CRM;Dashboards;Dedupe;Deploys;DevLens;discord.py;Docker;Documents;EmailBison;Email replies;Dry runs;Facets;GitHub;GoHighLevel;Google Cloud;HubSpot;Imports;Incidents;Leads;LlamaIndex;Logs;Meetings;n8n;Next.js;Notes;OpenAI API;People;Postgres;Python;Queues;Reminders;Replays;Retention;Schedules;Searches;Showdown;Slack API;SMS replies;SQL;Supabase;Sub-workflows;Tests;Tickets;tree-sitter;Triggers;TypeScript;Uptime;Vercel;Webhooks;Workflow notes`.split(
    ';',
  );
const KEY = new Map([
  ['3,0', 'Databank'],
  ['6,1', 'Messages'],
  ['1,1', 'Replies'],
  ['0,3', 'Workflows'],
  ['9,3', 'Outages'],
  ['0,4', 'Retries'],
  ['8,1', 'Files'],
  ['4,2', 'Bookings'],
]);
export const LABELS = (() => {
  let i = 0;
  const out = [];
  for (let c = 0; c < COLS; c++)
    for (let r = 0; r < ROWS; r++) out[r * COLS + c] = KEY.get(`${c},${r}`) ?? WORDS[i++ % WORDS.length];
  return out;
})();

export const PRINT = {
  platform: {
    no: '1',
    head: 'Automation platform',
    big: '136 live n8n workflows',
    rows: ['Counted 21 November 2026', 'Client replies and bookings', 'Owned, documented, watched'],
  },
  outage: {
    no: '3',
    head: 'The 19 GB outage',
    big: 'Down 2 h 45 min',
    rows: ['15 October 2026', 'Repeat on 20 November:', 'about 11 minutes'],
  },
  safety: {
    no: '4',
    head: 'Reply safety net',
    big: '21 workflows covered',
    rows: ['First retry', 'Second retry', 'Third retry'],
  },
  lens: {
    no: '5',
    head: 'DevLens',
    // a real answer, recorded from the live demo
    ask: 'Where does yt-dlp decide the output file name?',
    code: ['yt_dlp/YoutubeDL.py, lines 1257 to 1486', 'YoutubeDL.prepare_outtmpl'],
    foot: 'Answered by the live demo, 26 December 2026',
  },
  red: {
    head: 'Moiz Ali',
    sub: 'AI & Automation Engineer',
    rows: [
      ['Email', 'moizpriv47@gmail.com'],
      ['Call', 'calendly.com/moizpriv47/30min'],
      ['LinkedIn', 'linkedin.com/in/automoiz'],
      ['GitHub', 'github.com/moizali-devs'],
    ],
  },
  small: ['Client reply', 'Booking', 'Reminder', 'Failure alert'],
};
