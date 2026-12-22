const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.DB_USER || 'student_admin',
  password: process.env.DB_PASSWORD || 'student_pass',
  database: process.env.DB_NAME || 'studentdb',
});

const CREATE_TABLE = `
  CREATE TABLE IF NOT EXISTS students (
    id          SERIAL PRIMARY KEY,
    full_name   VARCHAR(100) NOT NULL,
    reg_no      VARCHAR(20)  NOT NULL UNIQUE,
    email       VARCHAR(120) NOT NULL UNIQUE,
    phone       VARCHAR(20)  NOT NULL,
    department  VARCHAR(60)  NOT NULL,
    semester    INTEGER      NOT NULL CHECK (semester BETWEEN 1 AND 8),
    gender      VARCHAR(10)  NOT NULL,
    dob         DATE         NOT NULL,
    address     VARCHAR(255) NOT NULL DEFAULT '',
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
  )`;

const CREATE_USERS_TABLE = `
  CREATE TABLE IF NOT EXISTS users (
    id            SERIAL PRIMARY KEY,
    full_name     VARCHAR(100) NOT NULL,
    email         VARCHAR(120) NOT NULL UNIQUE,
    password_hash VARCHAR(200) NOT NULL,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
  )`;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Waits for the database to accept connections, then ensures the schema exists. */
async function init(retries = 30, delayMs = 2000) {
  for (let attempt = 1; attempt <= retries; attempt += 1) {
    try {
      await pool.query(CREATE_TABLE);
      await pool.query(CREATE_USERS_TABLE);
      console.log('Database connected and schema ready.');
      return;
    } catch (err) {
      console.log(`Database not ready (attempt ${attempt}/${retries}): ${err.message}`);
      await sleep(delayMs);
    }
  }
  throw new Error('Could not connect to the database.');
}

const COLUMNS =
  "id, full_name, reg_no, email, phone, department, semester, gender, to_char(dob, 'YYYY-MM-DD') AS dob, address, created_at";

async function ping() {
  await pool.query('SELECT 1');
}

async function listStudents(search) {
  if (search) {
    const { rows } = await pool.query(
      `SELECT ${COLUMNS} FROM students
       WHERE full_name ILIKE $1 OR reg_no ILIKE $1 OR email ILIKE $1
       ORDER BY id DESC`,
      [`%${search}%`]
    );
    return rows;
  }
  const { rows } = await pool.query(`SELECT ${COLUMNS} FROM students ORDER BY id DESC`);
  return rows;
}

async function getStudent(id) {
  const { rows } = await pool.query(`SELECT ${COLUMNS} FROM students WHERE id = $1`, [id]);
  return rows[0] || null;
}

async function createStudent(s) {
  const { rows } = await pool.query(
    `INSERT INTO students (full_name, reg_no, email, phone, department, semester, gender, dob, address)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING ${COLUMNS}`,
    [s.full_name, s.reg_no, s.email, s.phone, s.department, s.semester, s.gender, s.dob, s.address]
  );
  return rows[0];
}

async function updateStudent(id, s) {
  const { rows } = await pool.query(
    `UPDATE students
     SET full_name = $1, reg_no = $2, email = $3, phone = $4, department = $5,
         semester = $6, gender = $7, dob = $8, address = $9
     WHERE id = $10
     RETURNING ${COLUMNS}`,
    [s.full_name, s.reg_no, s.email, s.phone, s.department, s.semester, s.gender, s.dob, s.address, id]
  );
  return rows[0] || null;
}

async function deleteStudent(id) {
  const { rowCount } = await pool.query('DELETE FROM students WHERE id = $1', [id]);
  return rowCount > 0;
}

async function createUser(u) {
  const { rows } = await pool.query(
    `INSERT INTO users (full_name, email, password_hash)
     VALUES ($1, $2, $3)
     RETURNING id, full_name, email`,
    [u.full_name, u.email, u.password_hash]
  );
  return rows[0];
}

async function findUserByEmail(email) {
  const { rows } = await pool.query(
    'SELECT id, full_name, email, password_hash FROM users WHERE email = $1',
    [email]
  );
  return rows[0] || null;
}

module.exports = {
  createUser,
  findUserByEmail,
  init,
  ping,
  listStudents,
  getStudent,
  createStudent,
  updateStudent,
  deleteStudent,
};
