import { randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { config } from '../config.js';
import { createDb } from './index.js';

export const USERS = [
  { id: 'u-maps', name: 'Maria Paula Suarez', email: 'paula.suarez@example.com', role: 'CREATOR', avatar_color: '#0057B8' },
  { id: 'u-juli', name: 'Maria Juliana Cerquera', email: 'juliana.cerquera@example.com', role: 'CREATOR', avatar_color: '#7A28CB' },
  { id: 'u-lau', name: 'Laura Ceron', email: 'laura.ceron@example.com', role: 'APPROVER', avatar_color: '#1F9254' },
  { id: 'u-juan', name: 'Juan Pablo Castaño', email: 'juan.castano@example.com', role: 'APPROVER', avatar_color: '#C2410C' },
];

export const MARKETS = [
  { code: 'LATAM', name: 'Latin America' },
  { code: 'EMEA', name: 'Europe, Middle East & Africa' },
  { code: 'NAM', name: 'North America' },
  { code: 'APAC', name: 'Asia-Pacific' },
];

//Offset in days from today, formatted as YYYY-MM-DD
function dateOffset(days) {
  const fecha = new Date();
  fecha.setUTCDate(fecha.getUTCDate() + days);
  return fecha.toISOString().slice(0, 10);
}

//Timestamp N days ago, in the same format SQLite's `datetime('now')` uses.
function timestampAgo(days) {
  return new Date(Date.now() - days * 86_400_000).toISOString().replace('T', ' ').slice(0, 19);
}

const ASSET_POOL = [
  { type: 'IMAGE', name: 'key-visual.jpg', url: 'https://assets.example.com/key-visual.jpg' },
  { type: 'IMAGE', name: 'packshot-01.png', url: 'https://assets.example.com/packshot-01.png' },
  { type: 'VIDEO', name: 'teaser-15s.mp4', url: 'https://assets.example.com/teaser-15s.mp4' },
  { type: 'DOC', name: 'creative-brief.pdf', url: 'https://assets.example.com/creative-brief.pdf' },
  { type: 'LINK', name: 'Campaign landing page', url: 'https://example.com/campaigns/drop' },
];

/*Catalog of seeded launches.
 `days` is the launch date's offset from today, chosen consistently with the status: nothing PUBLISHED with a future date, nothing APPROVED with a
 date too far in the past, because the `dateHasArrived` and `hasFutureDate` guards would make that status impossible in the system's real life.
 */
const LAUNCHES = [
  { name: 'Ultraboost 25 · Drop LATAM', market: 'LATAM', owner: 'u-maps', status: 'IN_REVIEW', days: 16, assets: 4 },
  { name: 'Samba OG · EMEA Capsule', market: 'EMEA', owner: 'u-juli', status: 'DRAFT', days: 24, assets: 2 },
  { name: 'Predator Elite · Federation Series', market: 'APAC', owner: 'u-juli', status: 'APPROVED', days: 34, assets: 5 },
  { name: 'Gazelle Bold · Studio Collaboration', market: 'EMEA', owner: 'u-maps', status: 'IN_REVIEW', days: 9, assets: 3 },
  { name: 'Tiro 25 · Training Collection', market: 'NAM', owner: 'u-maps', status: 'PUBLISHED', days: -12, assets: 4 },
  { name: 'Adizero Adios Pro 4', market: 'EMEA', owner: 'u-juli', status: 'PUBLISHED', days: -28, assets: 5 },
  { name: 'Forum Low · Reissue', market: 'LATAM', owner: 'u-juli', status: 'DRAFT', days: 45, assets: 1 },
  { name: 'Copa Pure III · Global Launch', market: 'APAC', owner: 'u-juli', status: 'APPROVED', days: 21, assets: 4 },
  { name: 'Essentials · Seasonal Refresh', market: 'NAM', owner: 'u-maps', status: 'IN_REVIEW', days: 30, assets: 2 },
  { name: 'Stan Smith · Sustainable Edition', market: 'EMEA', owner: 'u-maps', status: 'DRAFT', days: 60, assets: 0, rejected: true },
  { name: 'Superstar · 55th Anniversary', market: 'LATAM', owner: 'u-juli', status: 'APPROVED', days: 12, assets: 5 },
  { name: 'NMD_V4 · Relaunch', market: 'APAC', owner: 'u-maps', status: 'DRAFT', days: 38, assets: 2 },
  { name: 'Terrex Free Hiker 3', market: 'NAM', owner: 'u-juli', status: 'PUBLISHED', days: -5, assets: 3 },
  { name: 'Campus 00s · Color Pack', market: 'EMEA', owner: 'u-juli', status: 'IN_REVIEW', days: 27, assets: 3 },
  { name: 'X Crazyfast · Speed Series', market: 'LATAM', owner: 'u-maps', status: 'DRAFT', days: 52, assets: 1 },
  { name: 'Adilette Comfort · Summer', market: 'APAC', owner: 'u-maps', status: 'PUBLISHED', days: -40, assets: 2 },
  { name: "Ultraboost Light · Women's", market: 'NAM', owner: 'u-maps', status: 'APPROVED', days: 8, assets: 4 },
  { name: 'Handball Spezial · Capsule', market: 'EMEA', owner: 'u-juli', status: 'DRAFT', days: 41, assets: 2, rejected: true },
  { name: 'Y-3 Runner · Fall Collection', market: 'APAC', owner: 'u-maps', status: 'IN_REVIEW', days: 19, assets: 3 },
  { name: 'Adizero Boston 13', market: 'LATAM', owner: 'u-juli', status: 'DRAFT', days: 33, assets: 1 },
  { name: 'Tiro Track Jacket · Reissue', market: 'NAM', owner: 'u-maps', status: 'PUBLISHED', days: -18, assets: 3 },
  { name: 'Samba XLG · Platform', market: 'EMEA', owner: 'u-juli', status: 'APPROVED', days: 6, assets: 4 },
  { name: 'Response CL · Retro Running', market: 'LATAM', owner: 'u-maps', status: 'PUBLISHED', days: -9, assets: 2 },
  { name: 'Predator League · Amateur Series', market: 'APAC', owner: 'u-maps', status: 'IN_REVIEW', days: 48, assets: 3 },
];

function historyChain(status, { rejected }) {
  const cadena = [{ from: null, to: 'DRAFT', action: 'create', by: 'owner' }];

  if (rejected) {
    cadena.push(
      { from: 'DRAFT', to: 'IN_REVIEW', action: 'submit', by: 'owner' },
      {
        from: 'IN_REVIEW',
        to: 'DRAFT',
        action: 'reject',
        by: 'approver',
        comment: 'The assets adapted for the local market are missing. Please also review the proposed date.',
      },
    );
  }

  if (status === 'DRAFT') return cadena;

  cadena.push({ from: 'DRAFT', to: 'IN_REVIEW', action: 'submit', by: 'owner' });
  if (status === 'IN_REVIEW') return cadena;

  cadena.push({ from: 'IN_REVIEW', to: 'APPROVED', action: 'approve', by: 'approver' });
  if (status === 'APPROVED') return cadena;

  cadena.push({ from: 'APPROVED', to: 'PUBLISHED', action: 'publish', by: 'approver' });
  return cadena;
}

export function seed(db, { quiet = false } = {}) {
  const stmt = {
    user: db.prepare(`
      INSERT INTO users (id, name, email, role, avatar_color)
      VALUES (@id, @name, @email, @role, @avatar_color)
      ON CONFLICT(id) DO UPDATE SET name = excluded.name, role = excluded.role
    `),
    market: db.prepare(`
      INSERT INTO markets (code, name) VALUES (@code, @name)
      ON CONFLICT(code) DO UPDATE SET name = excluded.name
    `),
    launch: db.prepare(`
      INSERT INTO launches (id, name, description, launch_date, market, status, owner_id, created_at, updated_at)
      VALUES (@id, @name, @description, @launch_date, @market, @status, @owner_id, @created_at, @created_at)
    `),
    asset: db.prepare(`
      INSERT INTO assets (id, launch_id, type, url, name, created_at)
      VALUES (@id, @launch_id, @type, @url, @name, @created_at)
    `),
    // The seed inserts an explicit `created_at` so the timeline has a
    // believable chronology; the production path leaves it to the engine.
    history: db.prepare(`
      INSERT INTO status_history (launch_id, from_status, to_status, action, actor_id, comment, created_at)
      VALUES (@launch_id, @from_status, @to_status, @action, @actor_id, @comment, @created_at)
    `),
  };

  const aprobadores = USERS.filter((user) => user.role === 'APPROVER');

  const run = db.transaction(() => {
    db.prepare('DELETE FROM status_history').run();
    db.prepare('DELETE FROM assets').run();
    db.prepare('DELETE FROM launches').run();

    USERS.forEach((user) => stmt.user.run(user));
    MARKETS.forEach((market) => stmt.market.run(market));

    LAUNCHES.forEach((plantilla, indice) => {
      const id = randomUUID();
      const creadoHace = 30 + indice; // days: the first ones in the list are older
      const createdAt = timestampAgo(creadoHace);

      stmt.launch.run({
        id,
        name: plantilla.name,
        description: `Coordinated launch for ${plantilla.market}. Includes in-store activation, digital campaign, and retail asset kit.`,
        launch_date: dateOffset(plantilla.days),
        market: plantilla.market,
        status: plantilla.status,
        owner_id: plantilla.owner,
        created_at: createdAt,
      });

      for (let i = 0; i < plantilla.assets; i += 1) {
        const asset = ASSET_POOL[i % ASSET_POOL.length];
        stmt.asset.run({
          id: randomUUID(), launch_id: id, ...asset, created_at: createdAt,
        });
      }

      // Alternates between the two APPROVERs so the seeded history doesn't always show the same person approving.
      const aprobador = aprobadores[indice % aprobadores.length];

      historyChain(plantilla.status, plantilla).forEach((paso, pasoIndice) => {
        stmt.history.run({
          launch_id: id,
          from_status: paso.from,
          to_status: paso.to,
          action: paso.action,
          actor_id: paso.by === 'owner' ? plantilla.owner : aprobador.id,
          comment: paso.comment ?? null,
          created_at: timestampAgo(Math.max(1, creadoHace - pasoIndice * 4)),
        });
      });
    });
  });

  run();

  const resumen = db.prepare('SELECT status, COUNT(*) AS total FROM launches GROUP BY status').all();

  if (!quiet) {
    console.log(`▸ ${USERS.length} users · ${MARKETS.length} markets · ${LAUNCHES.length} launches`);
    resumen.forEach((fila) => console.log(`   ${fila.status.padEnd(10)} ${fila.total}`));
    console.log('\n  Demo users (X-User-Id header)');
    USERS.forEach((user) => console.log(`   ${user.id.padEnd(9)} ${user.name.padEnd(15)} ${user.role}`));
  }

  return { users: USERS.length, markets: MARKETS.length, launches: LAUNCHES.length };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const db = createDb(config.dbPath);
  seed(db);
  db.close();
}
