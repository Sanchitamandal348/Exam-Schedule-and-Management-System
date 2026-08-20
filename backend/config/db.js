/**
 * Pure JavaScript In-Memory Database with JSON File Persistence
 * Replaces AlaSQL to avoid SQL parsing quirks on Windows.
 * Provides a MySQL-compatible db.query(sql, params) interface.
 */
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcrypt');

const DB_FILE = path.join(__dirname, '../data/db.json');
let db = {};
let isInitialized = false;
let nextAutoId = { users: 1, seat_arrangements: 1 };

// ─── Persistence ───────────────────────────────────────────────
function loadDb() {
  try {
    if (fs.existsSync(DB_FILE)) {
      db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
      console.log('Database loaded from file.');
    }
  } catch (e) {
    console.error('Error loading DB file:', e.message);
  }
  // Ensure all tables exist
  const tables = ['users','students','faculty','subjects','halls','exams','seat_arrangements','notifications','settings'];
  for (const t of tables) {
    if (!db[t]) db[t] = [];
  }
  // Calculate auto-increment counters
  nextAutoId.users = db.users.reduce((max, r) => Math.max(max, r.id || 0), 0) + 1;
  nextAutoId.seat_arrangements = db.seat_arrangements.reduce((max, r) => Math.max(max, r.id || 0), 0) + 1;
}

function saveDb() {
  try {
    const dataDir = path.dirname(DB_FILE);
    if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
  } catch (e) {
    console.error('Error saving DB:', e.message);
  }
}

// ─── Seed Data ─────────────────────────────────────────────────
function seedData() {
  console.log('Seeding default database records...');

  db.faculty = [
    { id:'FAC0001', name:'Dr. Alan Turing', department:'Computer Science', designation:'Professor', email:'turing@university.edu', phone:'123-456-7890', available_days:'Mon,Tue,Wed,Thu,Fri' },
    { id:'FAC0002', name:'Dr. Grace Hopper', department:'Computer Science', designation:'Associate Professor', email:'hopper@university.edu', phone:'123-456-7891', available_days:'Mon,Tue,Wed,Fri' },
    { id:'FAC0003', name:'Prof. Richard Feynman', department:'Physics', designation:'Professor', email:'feynman@university.edu', phone:'123-456-7892', available_days:'Tue,Wed,Thu' },
    { id:'FAC0004', name:'Dr. Marie Curie', department:'Chemistry', designation:'Professor', email:'curie@university.edu', phone:'123-456-7893', available_days:'Mon,Wed,Fri' },
    { id:'FAC0005', name:'Prof. Ada Lovelace', department:'Computer Science', designation:'Lecturer', email:'lovelace@university.edu', phone:'123-456-7894', available_days:'Mon,Tue,Thu,Fri' },
  ];

  db.subjects = [
    { code:'CS101', name:'Introduction to Programming', department:'Computer Science', semester:'1', credits:4, duration_mins:180, assigned_faculty_id:'FAC0001' },
    { code:'CS201', name:'Data Structures & Algorithms', department:'Computer Science', semester:'3', credits:4, duration_mins:180, assigned_faculty_id:'FAC0002' },
    { code:'CS301', name:'Database Management Systems', department:'Computer Science', semester:'5', credits:3, duration_mins:120, assigned_faculty_id:'FAC0005' },
    { code:'PHY101', name:'Classical Mechanics', department:'Physics', semester:'1', credits:3, duration_mins:180, assigned_faculty_id:'FAC0003' },
    { code:'CHM101', name:'General Chemistry', department:'Chemistry', semester:'1', credits:3, duration_mins:180, assigned_faculty_id:'FAC0004' },
    { code:'CS401', name:'Artificial Intelligence', department:'Computer Science', semester:'7', credits:4, duration_mins:180, assigned_faculty_id:'FAC0001' },
  ];

  db.halls = [
    { number:'H101', capacity:30, floor:1, is_available:true, facilities:'AC, Projector, CCTV' },
    { number:'H102', capacity:40, floor:1, is_available:true, facilities:'Projector, CCTV' },
    { number:'H201', capacity:25, floor:2, is_available:true, facilities:'AC, Projector' },
    { number:'H202', capacity:60, floor:2, is_available:true, facilities:'AC, Projector, Audio System, CCTV' },
    { number:'H301', capacity:15, floor:3, is_available:false, facilities:'Projector (Maintenance)' },
  ];

  db.students = [
    { id:'STU0001', roll_number:'CS26001', name:'Alice Johnson', department:'Computer Science', semester:'3', section:'A', email:'alice@student.edu', phone:'555-0101' },
    { id:'STU0002', roll_number:'CS26002', name:'Bob Smith', department:'Computer Science', semester:'3', section:'A', email:'bob@student.edu', phone:'555-0102' },
    { id:'STU0003', roll_number:'CS26003', name:'Charlie Brown', department:'Computer Science', semester:'3', section:'B', email:'charlie@student.edu', phone:'555-0103' },
    { id:'STU0004', roll_number:'PHY26001', name:'David Miller', department:'Physics', semester:'1', section:'A', email:'david@student.edu', phone:'555-0104' },
    { id:'STU0005', roll_number:'CHM26001', name:'Emma Wilson', department:'Chemistry', semester:'1', section:'A', email:'emma@student.edu', phone:'555-0105' },
    { id:'STU0006', roll_number:'CS26004', name:'Frank Castle', department:'Computer Science', semester:'1', section:'A', email:'frank@student.edu', phone:'555-0106' },
    { id:'STU0007', roll_number:'CS26005', name:'Grace Kelly', department:'Computer Science', semester:'5', section:'A', email:'grace@student.edu', phone:'555-0107' },
    { id:'STU0008', roll_number:'CS26006', name:'Henry Cavill', department:'Computer Science', semester:'7', section:'A', email:'henry@student.edu', phone:'555-0108' },
    { id:'STU0009', roll_number:'CS26007', name:'Ivy League', department:'Computer Science', semester:'3', section:'B', email:'ivy@student.edu', phone:'555-0109' },
    { id:'STU0010', roll_number:'CS26008', name:'Jack Reacher', department:'Computer Science', semester:'3', section:'A', email:'jack@student.edu', phone:'555-0110' },
  ];

  db.notifications = [
    { id:'N0001', type:'SYSTEM', message:'Welcome to the ExamMaster Pro web dashboard.', timestamp:new Date().toISOString(), is_read:false }
  ];

  db.exams = [];
  db.seat_arrangements = [];
  db.settings = [];

  // Seed admin user
  const adminHash = bcrypt.hashSync('admin123', 10);
  db.users = [
    { id:1, username:'admin', email:'admin@university.edu', password_hash:adminHash, role:'admin', student_id:null, created_at:new Date().toISOString(), updated_at:new Date().toISOString() }
  ];

  // Seed student users
  let uid = 2;
  for (const s of db.students) {
    const passHash = bcrypt.hashSync(s.roll_number, 10);
    db.users.push({ id:uid++, username:s.roll_number, email:s.email, password_hash:passHash, role:'student', student_id:s.id, created_at:new Date().toISOString(), updated_at:new Date().toISOString() });
  }

  nextAutoId.users = uid;
  nextAutoId.seat_arrangements = 1;

  saveDb();
  console.log('Seeding complete.');
}

// ─── Token Splitter for SQL Values ─────────────────────────────
function splitValues(valuesStr) {
  const parts = [];
  let current = '';
  let inDouble = false;
  let inSingle = false;
  let parenDepth = 0;

  for (let i = 0; i < valuesStr.length; i++) {
    const char = valuesStr[i];
    if (char === '"' && !inSingle) {
      inDouble = !inDouble;
      current += char;
    } else if (char === "'" && !inDouble) {
      inSingle = !inSingle;
      current += char;
    } else if (char === '(' && !inDouble && !inSingle) {
      parenDepth++;
      current += char;
    } else if (char === ')' && !inDouble && !inSingle) {
      parenDepth--;
      current += char;
    } else if (char === ',' && !inDouble && !inSingle && parenDepth === 0) {
      parts.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  parts.push(current.trim());
  return parts;
}

// ─── SQL Parser & Executor ─────────────────────────────────────
function parseWhere(sql) {
  const whereMatch = sql.match(/WHERE\s+(.+?)(?:\s+ORDER|\s+LIMIT|\s+GROUP|\s*$)/i);
  if (!whereMatch) return null;
  return whereMatch[1].trim();
}

function matchesCondition(row, whereClause, params, paramIndex) {
  if (!whereClause) return { match: true, paramIndex };

  const conditions = whereClause.split(/\s+AND\s+/i);
  let pi = paramIndex;

  for (const cond of conditions) {
    const trimmed = cond.trim();

    // Handle OR within a condition group: (col = ? OR col2 = ?)
    if (trimmed.startsWith('(') && trimmed.endsWith(')')) {
      const inner = trimmed.slice(1, -1);
      const orParts = inner.split(/\s+OR\s+/i);
      let anyMatch = false;
      let tempPi = pi;
      for (const orPart of orParts) {
        const result = evaluateSimpleCondition(row, orPart.trim(), params, tempPi);
        if (result.match) anyMatch = true;
        tempPi = result.paramIndex;
      }
      pi = tempPi;
      if (!anyMatch) return { match: false, paramIndex: pi };
      continue;
    }

    const result = evaluateSimpleCondition(row, trimmed, params, pi);
    pi = result.paramIndex;
    if (!result.match) return { match: false, paramIndex: pi };
  }

  return { match: true, paramIndex: pi };
}

function evaluateSimpleCondition(row, cond, params, pi) {
  // Support column name matching with dot aliases: e.g. "e.department" or "sa.student_id"
  const getVal = (colName) => {
    if (colName in row) return row[colName];
    const plainCol = colName.includes('.') ? colName.split('.')[1] : colName;
    return row[plainCol];
  };

  // col = ?
  let m = cond.match(/^([\w.]+)\s*=\s*\?$/i);
  if (m) {
    const val = params[pi++];
    const rowVal = getVal(m[1]);
    return { match: String(rowVal) === String(val), paramIndex: pi };
  }

  // col != ? or col <> ?
  m = cond.match(/^([\w.]+)\s*(?:!=|<>)\s*\?$/i);
  if (m) {
    const val = params[pi++];
    const rowVal = getVal(m[1]);
    return { match: String(rowVal) !== String(val), paramIndex: pi };
  }

  // col = "value" or col = 'value'
  m = cond.match(/^([\w.]+)\s*=\s*["']([^"']+)["']$/i);
  if (m) {
    const rowVal = getVal(m[1]);
    return { match: String(rowVal) === m[2], paramIndex: pi };
  }

  // col != "value" or col != 'value'
  m = cond.match(/^([\w.]+)\s*(?:!=|<>)\s*["']([^"']+)["']$/i);
  if (m) {
    const rowVal = getVal(m[1]);
    return { match: String(rowVal) !== m[2], paramIndex: pi };
  }

  // col >= ?
  m = cond.match(/^([\w.]+)\s*>\s*\?$/i);
  if (m) {
    const val = params[pi++];
    const rowVal = getVal(m[1]);
    return { match: Number(rowVal) > Number(val), paramIndex: pi };
  }
  m = cond.match(/^([\w.]+)\s*>=\s*\?$/i);
  if (m) {
    const val = params[pi++];
    const rowVal = getVal(m[1]);
    return { match: Number(rowVal) >= Number(val), paramIndex: pi };
  }

  // col LIKE ?
  m = cond.match(/^([\w.]+)\s+LIKE\s+\?$/i);
  if (m) {
    const pattern = String(params[pi++]);
    const regex = new RegExp(pattern.replace(/%/g, '.*').replace(/_/g, '.'), 'i');
    const rowVal = getVal(m[1]);
    return { match: regex.test(String(rowVal || '')), paramIndex: pi };
  }

  // col = TRUE / col = FALSE
  m = cond.match(/^([\w.]+)\s*=\s*(TRUE|FALSE)$/i);
  if (m) {
    const expected = m[2].toUpperCase() === 'TRUE';
    const actual = getVal(m[1]);
    return { match: !!actual === expected, paramIndex: pi };
  }

  // col IS NULL
  m = cond.match(/^([\w.]+)\s+IS\s+NULL$/i);
  if (m) {
    return { match: getVal(m[1]) == null, paramIndex: pi };
  }

  // col IS NOT NULL
  m = cond.match(/^([\w.]+)\s+IS\s+NOT\s+NULL$/i);
  if (m) {
    return { match: getVal(m[1]) != null, paramIndex: pi };
  }

  console.warn('Unrecognized WHERE condition:', cond);
  return { match: true, paramIndex: pi };
}

function getTableName(sql) {
  let m = sql.match(/FROM\s+([`\w[\]]+)/i);
  if (m) return m[1].replace(/[`[\]]/g, '');
  m = sql.match(/INTO\s+([`\w[\]]+)/i);
  if (m) return m[1].replace(/[`[\]]/g, '');
  m = sql.match(/UPDATE\s+([`\w[\]]+)/i);
  if (m) return m[1].replace(/[`[\]]/g, '');
  m = sql.match(/DELETE\s+FROM\s+([`\w[\]]+)/i);
  if (m) return m[1].replace(/[`[\]]/g, '');
  return null;
}

async function query(sql, params) {
  await getPool();
  params = params || [];

  const processedSql = sql.trim()
    .replace(/LOWER\(([^)]+)\)\s*=\s*LOWER\(([^)]+)\)/gi, '$1 = $2')
    .replace(/LOWER\(([^)]+)\)\s*=\s*\?/gi, '$1 = ?');

  // ─── SELECT ──────────────────────────────────────────────
  if (/^SELECT/i.test(processedSql)) {
    return handleSelect(processedSql, params);
  }

  // ─── INSERT ──────────────────────────────────────────────
  if (/^INSERT/i.test(processedSql)) {
    return handleInsert(processedSql, params);
  }

  // ─── UPDATE ──────────────────────────────────────────────
  if (/^UPDATE/i.test(processedSql)) {
    return handleUpdate(processedSql, params);
  }

  // ─── DELETE ──────────────────────────────────────────────
  if (/^DELETE/i.test(processedSql)) {
    return handleDelete(processedSql, params);
  }

  // ─── TRUNCATE ────────────────────────────────────────────
  if (/^TRUNCATE/i.test(processedSql)) {
    const table = processedSql.match(/TRUNCATE\s+TABLE\s+(\w+)/i);
    if (table && db[table[1]]) {
      db[table[1]] = [];
      saveDb();
    }
    return { affectedRows: 0 };
  }

  // ─── SET (MySQL compat, ignore) ──────────────────────────
  if (/^SET/i.test(processedSql)) {
    return [];
  }

  return [];
}

// ─── SELECT Handler ────────────────────────────────────────────
function handleSelect(sql, params) {
  // Check for COUNT(*)
  const isCount = /SELECT\s+COUNT\(\*\)\s+(?:as|AS)\s+([\w[\]`]+)/i.test(sql);
  const countAlias = isCount ? sql.match(/SELECT\s+COUNT\(\*\)\s+(?:as|AS)\s+([\w[\]`]+)/i)[1].replace(/[`[\]]/g, '') : null;

  // Check for JOIN
  const joinMatch = sql.match(/FROM\s+([\w[\]`]+)\s+(\w+)?\s*(?:INNER\s+)?JOIN\s+([\w[\]`]+)\s+(\w+)?\s*ON\s+([\w.]+)\s*=\s*([\w.]+)/i);

  let table, rows;

  if (joinMatch) {
    const [, t1Raw, a1, t2Raw, a2, onLeft, onRight] = joinMatch;
    const t1 = t1Raw.replace(/[`[\]]/g, '');
    const t2 = t2Raw.replace(/[`[\]]/g, '');
    const table1 = db[t1] || [];
    const table2 = db[t2] || [];
    const alias1 = a1 || t1;
    const alias2 = a2 || t2;

    const onLeftParts = onLeft.split('.');
    const onLeftCol = onLeftParts.length > 1 ? onLeftParts[1] : onLeftParts[0];
    const onLeftTab = onLeftParts.length > 1 ? onLeftParts[0] : '';

    const onRightParts = onRight.split('.');
    const onRightCol = onRightParts.length > 1 ? onRightParts[1] : onRightParts[0];

    rows = [];
    for (const r1 of table1) {
      for (const r2 of table2) {
        let leftVal, rightVal;
        if (onLeftTab === alias1 || onLeftTab === t1) {
          leftVal = r1[onLeftCol];
          rightVal = r2[onRightCol];
        } else {
          leftVal = r2[onLeftCol];
          rightVal = r1[onRightCol];
        }
        if (String(leftVal) === String(rightVal)) {
          const merged = {};
          for (const k of Object.keys(r1)) merged[`${alias1}.${k}`] = r1[k];
          for (const k of Object.keys(r2)) merged[`${alias2}.${k}`] = r2[k];
          // flat keys
          for (const k of Object.keys(r1)) merged[k] = r1[k];
          for (const k of Object.keys(r2)) merged[k] = r2[k];
          rows.push(merged);
        }
      }
    }
    table = t1;
  } else {
    table = getTableName(sql);
    rows = [...(db[table] || [])];
  }

  // Apply WHERE
  const whereClause = parseWhere(sql);
  if (whereClause) {
    const filtered = [];
    let pi = 0;
    for (const row of rows) {
      const result = matchesCondition(row, whereClause, params, pi);
      if (result.match) filtered.push(row);
    }
    rows = filtered;
  }

  // Apply ORDER BY
  const orderMatch = sql.match(/ORDER\s+BY\s+(?:([\w[\]`]+)\.)?([\w[\]`]+)\s*(ASC|DESC)?(?:\s*,\s*(?:([\w[\]`]+)\.)?([\w[\]`]+)\s*(ASC|DESC)?)?/i);
  if (orderMatch) {
    const col1 = orderMatch[2].replace(/[`[\]]/g, '');
    const dir1 = (orderMatch[3] || 'ASC').toUpperCase();
    const col2 = orderMatch[5] ? orderMatch[5].replace(/[`[\]]/g, '') : null;
    const dir2 = orderMatch[6] ? orderMatch[6].toUpperCase() : 'ASC';

    rows.sort((a, b) => {
      let v1 = a[col1], v2 = b[col1];
      let cmp = typeof v1 === 'string' ? (v1 || '').localeCompare(v2 || '') : (v1 || 0) - (v2 || 0);
      if (dir1 === 'DESC') cmp = -cmp;
      if (cmp !== 0 || !col2) return cmp;
      v1 = a[col2]; v2 = b[col2];
      cmp = typeof v1 === 'string' ? (v1 || '').localeCompare(v2 || '') : (v1 || 0) - (v2 || 0);
      if (dir2 === 'DESC') cmp = -cmp;
      return cmp;
    });
  }

  // Apply LIMIT
  const limitMatch = sql.match(/LIMIT\s+(\d+)/i);
  if (limitMatch) {
    rows = rows.slice(0, parseInt(limitMatch[1], 10));
  }

  // Handle COUNT(*)
  if (isCount) {
    return [{ [countAlias]: rows.length }];
  }

  // Handle specific column selections from JOIN
  const selectPart = sql.match(/^SELECT\s+(.+?)\s+FROM/i);
  if (selectPart && joinMatch) {
    const selectCols = selectPart[1];
    const aliasMatches = [...selectCols.matchAll(/([\w[\]`]+)\.([\w[\]`]+)\s+(?:as|AS)\s+([\w[\]`]+)/gi)];
    if (aliasMatches.length > 0) {
      rows = rows.map(row => {
        const newRow = { ...row };
        for (const am of aliasMatches) {
          const tblAlias = am[1].replace(/[`[\]]/g, '');
          const col = am[2].replace(/[`[\]]/g, '');
          const alias = am[3].replace(/[`[\]]/g, '');
          newRow[alias] = row[`${tblAlias}.${col}`] || row[col];
        }
        return newRow;
      });
    }
  }

  return rows;
}

// ─── INSERT Handler ────────────────────────────────────────────
function handleInsert(sql, params) {
  const table = getTableName(sql);
  if (!db[table]) db[table] = [];

  // Bulk insert: INSERT INTO table (cols) VALUES ?
  if (params.length === 1 && Array.isArray(params[0]) && Array.isArray(params[0][0])) {
    const colsMatch = sql.match(/\(([^)]+)\)\s*VALUES/i);
    if (colsMatch) {
      const cols = colsMatch[1].split(',').map(c => c.trim().replace(/`/g, ''));
      const bulkRows = params[0];
      for (const row of bulkRows) {
        const item = {};
        cols.forEach((col, idx) => { item[col] = row[idx]; });
        if (table === 'users' || table === 'seat_arrangements') {
          item.id = nextAutoId[table]++;
        }
        item.created_at = item.created_at || new Date().toISOString();
        item.updated_at = item.updated_at || new Date().toISOString();
        db[table].push(item);
      }
      saveDb();
      return { affectedRows: bulkRows.length };
    }
  }

  // Standard INSERT INTO table (col1, col2, ...) VALUES (val1, val2, ...)
  const colsMatch = sql.match(/\(([^)]+)\)\s*VALUES\s*\((.+)\)/i);
  if (colsMatch) {
    const cols = colsMatch[1].split(',').map(c => c.trim().replace(/`/g, ''));
    const valsStr = colsMatch[2];
    const parsedVals = splitValues(valsStr);
    
    const item = {};
    let pi = 0;
    for (let idx = 0; idx < cols.length; idx++) {
      const col = cols[idx];
      const valToken = parsedVals[idx];
      
      if (valToken === '?') {
        item[col] = params[pi++];
      } else if (valToken.startsWith("'") && valToken.endsWith("'")) {
        item[col] = valToken.slice(1, -1);
      } else if (valToken.startsWith('"') && valToken.endsWith('"')) {
        item[col] = valToken.slice(1, -1);
      } else if (valToken.toUpperCase() === 'TRUE') {
        item[col] = true;
      } else if (valToken.toUpperCase() === 'FALSE') {
        item[col] = false;
      } else if (valToken.toUpperCase() === 'NULL') {
        item[col] = null;
      } else if (valToken.toUpperCase() === 'NOW()' || valToken.toLowerCase() === 'datetime("now")' || valToken.toLowerCase() === "datetime('now')") {
        item[col] = new Date().toISOString();
      } else if (!isNaN(valToken)) {
        item[col] = Number(valToken);
      } else {
        item[col] = valToken;
      }
    }

    if ((table === 'users' || table === 'seat_arrangements') && !item.id) {
      item.id = nextAutoId[table]++;
    }
    item.created_at = item.created_at || new Date().toISOString();
    item.updated_at = item.updated_at || new Date().toISOString();
    db[table].push(item);
    saveDb();
    return { insertId: item.id || db[table].length, affectedRows: 1 };
  }

  return { affectedRows: 0 };
}

// ─── UPDATE Handler ────────────────────────────────────────────
function handleUpdate(sql, params) {
  const table = getTableName(sql);
  if (!db[table]) return { affectedRows: 0 };

  const setMatch = sql.match(/SET\s+(.+?)\s+WHERE/i);
  if (!setMatch) return { affectedRows: 0 };

  const setParts = setMatch[1].split(',').map(s => s.trim());
  const setCols = [];
  let pi = 0;
  for (const part of setParts) {
    const m = part.match(/(\w+)\s*=\s*\?/);
    if (m) {
      setCols.push({ col: m[1], value: params[pi++] });
    }
    const mNull = part.match(/(\w+)\s*=\s*NULL/i);
    if (mNull && !m) {
      setCols.push({ col: mNull[1], value: null });
    }
  }

  const whereClause = parseWhere(sql);
  let affected = 0;

  for (const row of db[table]) {
    const result = matchesCondition(row, whereClause, params, pi);
    if (result.match) {
      for (const s of setCols) {
        row[s.col] = s.value;
      }
      row.updated_at = new Date().toISOString();
      affected++;
    }
  }

  if (affected > 0) saveDb();
  return { affectedRows: affected };
}

// ─── DELETE Handler ────────────────────────────────────────────
function handleDelete(sql, params) {
  const table = getTableName(sql);
  if (!db[table]) return { affectedRows: 0 };

  const whereClause = parseWhere(sql);
  if (!whereClause) {
    const count = db[table].length;
    db[table] = [];
    saveDb();
    return { affectedRows: count };
  }

  const before = db[table].length;
  db[table] = db[table].filter(row => {
    const result = matchesCondition(row, whereClause, params, 0);
    return !result.match;
  });
  const affected = before - db[table].length;
  if (affected > 0) saveDb();
  return { affectedRows: affected };
}

// ─── Initialization ────────────────────────────────────────────
function getPool() {
  if (isInitialized) return Promise.resolve();

  const dataDir = path.dirname(DB_FILE);
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

  loadDb();

  if (db.users.length === 0) {
    seedData();
  }

  isInitialized = true;
  return Promise.resolve();
}

module.exports = {
  getPool,
  query,
  getDb: getPool
};
