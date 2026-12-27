const { DatabaseSync } = require('node:sqlite')

const defaults = { name: 'Learner', goal: 50, theme: 'dark', motion: true }

function dayKey(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((n) => String(n).padStart(2, '0'))
    .join('-')
}

function openStore(filename) {
  const db = new DatabaseSync(filename)
  // VACUUM INTO includes committed WAL pages. Never proceed after a failed backup.
  const existing = db
    .prepare("SELECT name FROM sqlite_master WHERE type='table'")
    .all()
    .map((r) => r.name)
  try {
    if (existing.length && !existing.includes('review_details') && filename !== ':memory:') {
      const backup = filename + '.pre-v3-' + Date.now() + '.sqlite'
      db.prepare('VACUUM INTO ?').run(backup)
      const copy = new DatabaseSync(backup, { readOnly: true })
      try {
        if (copy.prepare('PRAGMA quick_check').get().quick_check !== 'ok')
          throw Error('Backup check failed')
      } finally {
        copy.close()
      }
    }
    db.exec(`
    BEGIN IMMEDIATE;
    CREATE TABLE IF NOT EXISTS bookmarks (question TEXT PRIMARY KEY);
    CREATE TABLE IF NOT EXISTS review_details (
      attempt INTEGER PRIMARY KEY REFERENCES attempts(id), elapsed INTEGER, hint INTEGER,
      rating TEXT, self INTEGER, session TEXT, target TEXT, variant TEXT
    );


    CREATE TABLE IF NOT EXISTS settings (id INTEGER PRIMARY KEY, prefs TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS attempts (
      id INTEGER PRIMARY KEY, question TEXT NOT NULL, response TEXT NOT NULL,
      correct INTEGER NOT NULL, xp INTEGER NOT NULL, mode TEXT NOT NULL,
      day TEXT NOT NULL, created INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS games (
      id INTEGER PRIMARY KEY, mode TEXT NOT NULL, score INTEGER NOT NULL,
      won INTEGER NOT NULL, created INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS attempts_day_question ON attempts(day,question);
    COMMIT;
  `)
  } catch (e) {
    db.close()
    throw e
  }
  const fields = {
    settings: ['id', 'prefs'],
    attempts: ['id', 'question', 'response', 'correct', 'xp', 'mode', 'day', 'created'],
    games: ['id', 'mode', 'score', 'won', 'created'],
    bookmarks: ['question'],
    review_details: [
      'attempt',
      'elapsed',
      'hint',
      'rating',
      'self',
      'session',
      'target',
      'variant',
    ],
  }
  function backup(file) {
    if (require('node:fs').existsSync(file)) throw Error('Choose a new file name.')
    db.prepare('VACUUM INTO ?').run(file)
    const copy = new DatabaseSync(file, { readOnly: true })
    try {
      if (copy.prepare('PRAGMA integrity_check').get().integrity_check !== 'ok')
        throw Error('Backup verification failed')
    } finally {
      copy.close()
    }
    return file
  }
  function restore(file, confirm = false) {
    if (
      require('node:path').resolve(file).toLowerCase() ===
      require('node:path').resolve(filename).toLowerCase()
    )
      throw Error('Choose a different file')
    const source = new DatabaseSync(file, { readOnly: true })
    try {
      source.exec('PRAGMA trusted_schema=OFF')
      if (
        source.prepare('PRAGMA integrity_check').get().integrity_check !== 'ok' ||
        source.prepare('PRAGMA foreign_key_check').get()
      )
        throw Error('Invalid database')
      const tables = source
        .prepare("SELECT name FROM sqlite_master WHERE type='table'")
        .all()
        .map((r) => r.name)
      const rows = {}
      for (const [name, columns] of Object.entries(fields)) {
        if (
          !tables.includes(name) &&
          ['bookmarks', 'review_details'].includes(name) &&
          !tables.includes('review_details') &&
          !tables.includes('bookmarks')
        ) {
          rows[name] = []
          continue
        }
        if (
          !tables.includes(name) ||
          source
            .prepare('PRAGMA table_info(' + name + ')')
            .all()
            .map((x) => x.name)
            .join() !== columns.join()
        )
          throw Error('Incompatible profile')
        rows[name] = source.prepare('SELECT ' + columns.join() + ' FROM ' + name).all()
      }
      for (const a of rows.attempts) {
        if (
          ![0, 1].includes(a.correct) ||
          !Number.isInteger(a.xp) ||
          a.xp < 0 ||
          typeof a.question !== 'string' ||
          !/^\d{4}-\d{2}-\d{2}$/.test(a.day) ||
          !Number.isFinite(Date.parse(a.day)) ||
          !Array.isArray(JSON.parse(a.response)) ||
          JSON.parse(a.response).some((v) => typeof v !== 'string')
        )
          throw Error('Invalid attempt data')
      }
      for (const row of rows.settings) {
        const p = JSON.parse(row.prefs)
        if (
          !p ||
          typeof p.name !== 'string' ||
          !p.name.trim() ||
          !['light', 'dark'].includes(p.theme) ||
          ![30, 50, 100, 200].includes(p.goal) ||
          typeof p.motion !== 'boolean' ||
          (p.focus &&
            (!Array.isArray(p.focus.topics) ||
              !p.focus.weights ||
              typeof p.focus.preset !== 'string' ||
              ![15, 30, 45, 60].includes(p.focus.duration)))
        )
          throw Error('Invalid settings')
      }
      if (!confirm) return rows.attempts.length
      backup(filename + '.before-restore-' + Date.now() + '.sqlite')
      db.exec('BEGIN IMMEDIATE')
      try {
        for (const table of Object.keys(fields).reverse()) db.exec('DELETE FROM ' + table)
        for (const [table, cols] of Object.entries(fields)) {
          const stmt = db.prepare(
            'INSERT INTO ' + table + ' VALUES (' + cols.map(() => '?').join() + ')',
          )
          for (const r of rows[table]) stmt.run(...cols.map((c) => r[c]))
        }
        db.exec('COMMIT')
      } catch (e) {
        db.exec('ROLLBACK')
        throw e
      }
      return read(true)
    } finally {
      source.close()
    }
  }
  let cache
  const read = (refresh = false) => {
    if (cache && !refresh) return cache

    const prefs = db.prepare('SELECT prefs FROM settings WHERE id = 1').get()?.prefs
    return (cache = {
      prefs: { ...defaults, ...JSON.parse(prefs ?? '{}') },
      bookmarks: db
        .prepare('SELECT question FROM bookmarks')
        .all()
        .map((x) => x.question),
      log: db
        .prepare(
          `SELECT a.id,question,response,correct,day,created,mode,xp,elapsed,hint,rating,self,session,target,variant
        FROM attempts a LEFT JOIN review_details r ON a.id=r.attempt ORDER BY a.id`,
        )
        .all(),
      lastLesson: db
        .prepare("SELECT question FROM attempts WHERE mode='lesson' ORDER BY id DESC LIMIT 1")
        .get()?.question,
      history: db
        .prepare(
          'SELECT day, sum(xp) xp, sum(correct) good, count(*) total FROM attempts GROUP BY day ORDER BY day',
        )
        .all(),
      questions: db
        .prepare(
          'SELECT question id, max(correct) solved, max(id) last FROM attempts GROUP BY question ORDER BY last DESC',
        )
        .all(),
      games: db
        .prepare(
          'SELECT mode, count(*) played, sum(won) wins, max(score) best FROM games GROUP BY mode',
        )
        .all(),
    })
  }
  function save({ name, goal, theme, motion, focus, sound, shield, mascot, autoIME }) {
    if (
      typeof name !== 'string' ||
      !name.trim() ||
      name.length > 24 ||
      ![30, 50, 100, 200].includes(goal) ||
      !['light', 'dark'].includes(theme) ||
      typeof motion !== 'boolean'
    )
      throw new Error('Invalid settings')
    db.prepare('INSERT OR REPLACE INTO settings VALUES (1,?)').run(
      JSON.stringify({
        ...read().prefs,
        name: name.trim(),
        goal,
        theme,
        motion,
        focus,
        sound,
        shield,
        mascot,
        autoIME,
      }),
    )
    return read(true)
  }
  const played = db.prepare(
    'SELECT 1 FROM attempts WHERE day=? AND question=? AND correct=1 LIMIT 1',
  )
  function insert(a, mode) {
    const day = dayKey()
    // At most one paid success per question per local day, across all modes.
    const xp =
      a.correct && !played.get(day, a.id)
        ? Math.min(80, Math.max(0, Math.floor(a.reward ?? 10)))
        : 0
    const id = db
      .prepare('INSERT INTO attempts VALUES (NULL,?,?,?,?,?,?,?)')
      .run(
        a.id,
        JSON.stringify(a.answer),
        Number(a.correct),
        xp,
        mode,
        day,
        Date.now(),
      ).lastInsertRowid
    db.prepare('INSERT INTO review_details VALUES (?,?,?,?,?,?,?,?)').run(
      id,
      a.elapsed == null ? null : Math.max(0, Math.round(a.elapsed)),
      Number(!!a.hint),
      null,
      a.self == null ? null : Number(a.self),
      a.session ?? null,
      a.target ?? null,
      a.variant ?? null,
    )
  }
  // Credit completion to an already paid answer. Empty and replay-only sets get no bonus.
  function completion(session, bonus) {
    if (!session) return
    db.prepare(
      `UPDATE attempts SET xp=xp+? WHERE id=(
      SELECT a.id FROM attempts a JOIN review_details d ON d.attempt=a.id
      WHERE d.session=? AND a.xp>0 ORDER BY a.id DESC LIMIT 1
    )`,
    ).run(bonus, session)
  }
  const games = ['boss', 'sprint', 'survival', 'detective', 'match', 'builder']
  function record(a) {
    const { id, answer, correct, mode, finish } = a
    if (
      !['lesson', 'practice', ...games].includes(mode) ||
      typeof id !== 'string' ||
      typeof correct !== 'boolean' ||
      !Array.isArray(answer)
    )
      throw new Error('Invalid attempt')
    db.exec('BEGIN')
    try {
      insert(a, mode)
      if (finish) game(mode, finish)
      if ((a.complete && ['practice', 'lesson'].includes(mode)) || finish) completion(a.session, 5)
      db.exec('COMMIT')
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
    return read(true)
  }
  function game(mode, { score, won }) {
    if (!games.includes(mode) || !Number.isInteger(score) || score < 0 || typeof won !== 'boolean')
      throw new Error('Invalid game')
    db.prepare('INSERT INTO games VALUES (NULL,?,?,?,?)').run(mode, score, Number(won), Date.now())
  }
  return {
    read,
    backup,
    restore,
    save,
    record,
    batch({ mode, items }) {
      if (
        !['test', 'interview', 'exam'].includes(mode) ||
        !Array.isArray(items) ||
        items.length > 100
      )
        throw new Error('Invalid session')
      db.exec('BEGIN')
      try {
        for (const a of items) {
          if (
            typeof a.correct !== 'boolean' ||
            typeof a.id !== 'string' ||
            !Array.isArray(a.answer)
          )
            throw new Error('Invalid answer')
          insert(a, mode)
        }
        completion(items[0]?.session, mode === 'test' ? 5 : 20)
        db.exec('COMMIT')
      } catch (e) {
        db.exec('ROLLBACK')
        throw e
      }
      return read(true)
    },
    bookmark({ id, active }) {
      if (typeof id !== 'string') throw Error('Invalid bookmark')
      db.prepare(
        active
          ? 'INSERT OR IGNORE INTO bookmarks VALUES (?)'
          : 'DELETE FROM bookmarks WHERE question=?',
      ).run(id)
      return read(true)
    },
    rate({ attempt, rating }) {
      if (!['Again', 'Hard', 'Good', 'Easy'].includes(rating)) throw Error('Invalid confidence')
      db.prepare('UPDATE review_details SET rating=? WHERE attempt=?').run(rating, attempt)
      return read(true)
    },
    timeout(score) {
      game('sprint', { score, won: score >= 5 })
      return read(true)
    },
    close: () => db.close(),
  }
}
module.exports = { openStore, dayKey }
