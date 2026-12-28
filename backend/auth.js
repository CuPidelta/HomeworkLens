const Crypto = require("crypto");
const Net = require("net");
const { promisify } = require("util");
const Express = require("express");
const { rateLimit, ipKeyGenerator } = require("express-rate-limit");
const Db = require("./db");

const Router = Express.Router();
const runScrypt = promisify(Crypto.scrypt);

// Railway sets this when the app runs there.
const onRailway = Boolean(process.env.RAILWAY_ENVIRONMENT_NAME);

const COOKIE = "session";
const SESSION_DAYS = 7;
const ROLES = ["instructor", "student"];
const SCRYPT = { N: 2 ** 17, r: 8, p: 1, maxmem: 256 * 1024 * 1024 };
const MAX_WAITING = 100;

let waiting = 0;
let lastInLine = Promise.resolve();

// Each run needs 128 MB, so they take turns to fit in a small server.
async function scrypt(password, salt) {
  if (waiting >= MAX_WAITING) {
    throw Object.assign(new Error("Too many logins at once"), { status: 503 });
  }

  waiting++;
  const run = lastInLine.then(() => runScrypt(password, salt, 32, SCRYPT));
  lastInLine = run.catch(() => {});
  try {
    return await run;
  } finally {
    waiting--;
  }
}

async function hashPassword(password) {
  const salt = Crypto.randomBytes(16);
  const key = await scrypt(password, salt);
  return `${salt.toString("hex")}:${key.toString("hex")}`;
}

async function checkPassword(password, stored) {
  const [salt, key] = stored.split(":").map((part) => Buffer.from(part, "hex"));
  const actual = await scrypt(password, salt);
  return Crypto.timingSafeEqual(actual, key);
}

// Checked when an email is unknown, so both kinds of failed login take as long.
const dummyHash = hashPassword(Crypto.randomBytes(16).toString("hex"));

function hashToken(token) {
  return Crypto.createHash("sha256").update(token).digest("hex");
}

function readToken(req) {
  const match = /(?:^|;\s*)session=([a-f0-9]{64})(?:;|$)/.exec(
    req.headers.cookie ?? ""
  );
  return match?.[1];
}

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  // Only over https, which this computer does not have but Railway does.
  secure: onRailway || process.env.NODE_ENV === "production"
};

async function startSession(res, userId) {
  const token = Crypto.randomBytes(32).toString("hex");

  await Db.query("DELETE FROM sessions WHERE expires_at < NOW()");
  await Db.query(
    "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, NOW() + $3 * INTERVAL '1 day')",
    [hashToken(token), userId, SESSION_DAYS]
  );
  res.cookie(COOKIE, token, {
    ...cookieOptions,
    maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000
  });
}

async function findUser(req) {
  const token = readToken(req);
  if (!token) {
    return null;
  }

  const { rows } = await Db.query(
    `SELECT users.id, users.username, users.email, users.role
     FROM sessions JOIN users ON users.id = sessions.user_id
     WHERE sessions.token_hash = $1 AND sessions.expires_at > NOW()`,
    [hashToken(token)]
  );
  return rows[0] ?? null;
}

// Put this before any route that needs a login; it sets req.user.
async function requireUser(req, res, next) {
  req.user = await findUser(req);
  if (!req.user) {
    return res.status(401).json({ error: "Please log in again." });
  }
  next();
}

// The same, for routes that only one role may use.
function requireRole(role) {
  return [
    requireUser,
    (req, res, next) => {
      if (req.user.role !== role) {
        return res.status(403).json({ error: `Only ${role}s can do this.` });
      }
      next();
    }
  ];
}

const requireInstructor = requireRole("instructor");
const requireStudent = requireRole("student");

function readText(value) {
  return typeof value === "string" ? value.trim() : "";
}

function findSignupProblem(username, email, password, role) {
  if (!ROLES.includes(role)) {
    return "Choose instructor or student.";
  }
  if (!username || username.length > 50) {
    return "Enter a username of up to 50 characters.";
  }
  if (email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return "Enter a valid email address.";
  }
  if (typeof password !== "string" || password.length < 8) {
    return "Use a password of at least 8 characters.";
  }
  if (password.length > 128) {
    return "Use a password of up to 128 characters.";
  }
  return null;
}

// Tells visitors apart by address. On Railway every request comes from its own
// proxy, which puts the real address in this header.
function visitorKey(req) {
  const real = onRailway ? req.get("x-real-ip") : undefined;
  return ipKeyGenerator(Net.isIP(real ?? "") ? real : req.ip);
}

// Counts wrong tries only (those answered with 401), and forgets them after
// 15 minutes.
function limitWrongTries(limit, keyGenerator, options) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    keyGenerator,
    skipSuccessfulRequests: true,
    requestWasSuccessful: (req, res) => res.statusCode !== 401,
    message: { error: "Too many wrong attempts. Try again in 15 minutes." },
    ...options
  });
}

// Hashing first gives both sides the same length, which the comparison needs.
function isInstructorCode(value) {
  const code = process.env.INSTRUCTOR_CODE?.trim();
  return (
    Boolean(code) &&
    Crypto.timingSafeEqual(
      Buffer.from(hashToken(readText(value))),
      Buffer.from(hashToken(code))
    )
  );
}

if (!process.env.INSTRUCTOR_CODE?.trim()) {
  console.warn(
    "INSTRUCTOR_CODE is missing in backend/.env, so nobody can sign up as an instructor."
  );
}

// Students need no code, so someone else's wrong tries don't block them.
const instructorCodeLimit = limitWrongTries(
  20,
  visitorKey,
  { skip: (req) => req.body?.role !== "instructor" }
);

Router.post("/signup", instructorCodeLimit, async (req, res) => {
  const { password, role } = req.body ?? {};
  const username = readText(req.body?.username);
  const email = readText(req.body?.email).toLowerCase();

  const problem = findSignupProblem(username, email, password, role);
  if (problem) {
    return res.status(400).json({ error: problem });
  }
  if (role === "instructor" && !isInstructorCode(req.body.instructorCode)) {
    return res.status(401).json({
      error: "Wrong instructor code. Ask the HomeworkLens team for it."
    });
  }

  try {
    await Db.query(
      "INSERT INTO users (username, email, password_hash, role) VALUES ($1, $2, $3, $4)",
      [username, email, await hashPassword(password), role]
    );
  } catch (Err) {
    // 23505 means the name or email is already in the table.
    if (Err.code !== "23505") {
      throw Err;
    }
    const field = Err.constraint === "users_email" ? "email" : "username";
    return res.status(409).json({ error: `That ${field} is already used.` });
  }

  // No session yet: people log in themselves after signing up.
  res.status(201).json({ email });
});

const loginLimits = [
  // Per address: high, because a whole class can share one.
  limitWrongTries(50, visitorKey),
  // Per account and address, so a stranger can't lock someone else out.
  limitWrongTries(
    10,
    (req) => `${visitorKey(req)} ${readText(req.body?.email).toLowerCase()}`
  )
];

Router.post("/login", loginLimits, async (req, res) => {
  const { password } = req.body ?? {};
  const email = readText(req.body?.email).toLowerCase();

  if (!email || typeof password !== "string" || password.length > 128) {
    return res.status(401).json({ error: "Wrong email or password." });
  }

  const { rows } = await Db.query(
    "SELECT id, username, email, password_hash, role FROM users WHERE LOWER(email) = $1",
    [email]
  );
  const user = rows[0];
  const matches = await checkPassword(
    password,
    user ? user.password_hash : await dummyHash
  );

  if (!user || !matches) {
    return res.status(401).json({ error: "Wrong email or password." });
  }

  await startSession(res, user.id);
  res.json({
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role
    }
  });
});

Router.post("/logout", async (req, res) => {
  const token = readToken(req);
  if (token) {
    await Db.query("DELETE FROM sessions WHERE token_hash = $1", [
      hashToken(token)
    ]);
  }
  res.clearCookie(COOKIE, cookieOptions);
  res.json({ user: null });
});

// Who is logged in? Sends { user: null } when nobody is.
Router.get("/me", async (req, res) => {
  res.json({ user: await findUser(req) });
});

module.exports = { Router, requireUser, requireInstructor, requireStudent };
