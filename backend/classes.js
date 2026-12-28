const Crypto = require("crypto");
const Express = require("express");
const { rateLimit } = require("express-rate-limit");
const Db = require("./db");
const { requireInstructor, requireStudent } = require("./auth");
const { receiveFile, storeFile } = require("./files");
const { deleteFile } = require("./storage");

const Router = Express.Router();

// Without 0, O, 1, I and L, which are easy to mix up.
const CODE_LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 6;

function makeCode() {
  return Array.from(
    { length: CODE_LENGTH },
    () => CODE_LETTERS[Crypto.randomInt(CODE_LETTERS.length)]
  ).join("");
}

function readId(value) {
  return /^\d{1,9}$/.test(value) ? Number(value) : 0;
}

function readName(value) {
  const name = typeof value === "string" ? value.trim() : "";
  return name.length <= 100 ? name : "";
}

// Runs a DELETE that the database refuses while students' files depend on it.
async function deleteUnlessUsed(res, what, sql, values) {
  try {
    const { rowCount } = await Db.query(sql, values);
    if (rowCount === 0) {
      return res.status(404).json({ error: `That ${what} no longer exists.` });
    }
    res.json({ deleted: true });
  } catch (Err) {
    // 23503 means uploads still point to an assignment.
    if (Err.code !== "23503") {
      throw Err;
    }
    res.status(409).json({
      error: `Students have submitted files to this ${what}. Delete those files on the Uploads page first.`
    });
  }
}

/* Instructors */

Router.get("/classes", requireInstructor, async (req, res) => {
  const { rows } = await Db.query(
    `SELECT id, name, code,
       (SELECT COALESCE(JSON_AGG(JSON_BUILD_OBJECT('id', users.id, 'username', users.username)
                                 ORDER BY LOWER(users.username)), '[]')
        FROM class_members JOIN users ON users.id = class_members.user_id
        WHERE class_members.class_id = classes.id) AS students,
       (SELECT COALESCE(JSON_AGG(JSON_BUILD_OBJECT(
                 'id', assignments.id, 'title', assignments.title, 'rubric', rubrics.title,
                 'submitted', (SELECT COUNT(*) FROM uploads WHERE assignment_id = assignments.id))
                 ORDER BY assignments.id), '[]')
        FROM assignments JOIN rubrics ON rubrics.id = assignments.rubric_id
        WHERE assignments.class_id = classes.id) AS assignments
     FROM classes WHERE user_id = $1 ORDER BY id`,
    [req.user.id]
  );
  res.json({ classes: rows });
});

Router.post("/classes", requireInstructor, async (req, res) => {
  const name = readName(req.body?.name);
  if (!name) {
    return res
      .status(400)
      .json({ error: "The class needs a name of up to 100 characters." });
  }

  // A taken code is very unlikely, so a few tries are plenty.
  for (let attempt = 0; attempt < 5; attempt++) {
    const { rows } = await Db.query(
      `INSERT INTO classes (user_id, name, code) VALUES ($1, $2, $3)
       ON CONFLICT (code) DO NOTHING RETURNING id, name, code`,
      [req.user.id, name, makeCode()]
    );
    if (rows.length > 0) {
      return res
        .status(201)
        .json({ class: { ...rows[0], students: [], assignments: [] } });
    }
  }
  throw new Error("Could not find a free class code");
});

Router.delete("/classes/:id", requireInstructor, (req, res) =>
  deleteUnlessUsed(
    res,
    "class",
    "DELETE FROM classes WHERE id = $1 AND user_id = $2",
    [readId(req.params.id), req.user.id]
  )
);

Router.delete(
  "/classes/:id/students/:studentId",
  requireInstructor,
  async (req, res) => {
    const { rowCount } = await Db.query(
      `DELETE FROM class_members USING classes
       WHERE classes.id = class_members.class_id AND classes.user_id = $1
         AND classes.id = $2 AND class_members.user_id = $3`,
      [req.user.id, readId(req.params.id), readId(req.params.studentId)]
    );
    if (rowCount === 0) {
      return res
        .status(404)
        .json({ error: "That student is no longer in the class." });
    }
    res.json({ deleted: true });
  }
);

Router.post("/classes/:id/assignments", requireInstructor, async (req, res) => {
  const title = readName(req.body?.title);
  if (!title) {
    return res
      .status(400)
      .json({ error: "The assignment needs a title of up to 100 characters." });
  }

  // Adds nothing unless both the class and the rubric are this instructor's.
  const { rows } = await Db.query(
    `INSERT INTO assignments (class_id, rubric_id, title)
     SELECT classes.id, rubrics.id, $4
     FROM classes JOIN rubrics ON rubrics.user_id = classes.user_id
     WHERE classes.user_id = $1 AND classes.id = $2 AND rubrics.id = $3
     RETURNING id, (SELECT title FROM rubrics WHERE id = rubric_id) AS rubric`,
    [
      req.user.id,
      readId(req.params.id),
      readId(String(req.body.rubricId)),
      title
    ]
  );
  if (rows.length === 0) {
    return res
      .status(404)
      .json({ error: "That class or rubric no longer exists." });
  }
  res.status(201).json({ assignment: { ...rows[0], title, submitted: 0 } });
});

Router.delete("/assignments/:id", requireInstructor, (req, res) =>
  deleteUnlessUsed(
    res,
    "assignment",
    `DELETE FROM assignments USING classes
     WHERE classes.id = assignments.class_id
       AND assignments.id = $1 AND classes.user_id = $2`,
    [readId(req.params.id), req.user.id]
  )
);

/* Students */

Router.get("/joined-classes", requireStudent, async (req, res) => {
  const { rows } = await Db.query(
    `SELECT classes.id, classes.name, users.username AS instructor,
       (SELECT COALESCE(JSON_AGG(JSON_BUILD_OBJECT(
                 'id', assignments.id, 'title', assignments.title,
                 'uploadId', uploads.id, 'fileName', uploads.file_name,
                 'status', uploads.status)
                 ORDER BY assignments.id), '[]')
        FROM assignments LEFT JOIN uploads
          ON uploads.assignment_id = assignments.id AND uploads.user_id = $1
        WHERE assignments.class_id = classes.id) AS assignments
     FROM class_members
       JOIN classes ON classes.id = class_members.class_id
       JOIN users ON users.id = classes.user_id
     WHERE class_members.user_id = $1
     ORDER BY class_members.joined_at, classes.id`,
    [req.user.id]
  );
  res.json({ classes: rows });
});

// Stops someone from guessing codes: counts wrong ones for 15 minutes.
const limitWrongCodes = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  keyGenerator: (req) => String(req.user.id),
  skipSuccessfulRequests: true,
  requestWasSuccessful: (req, res) => res.statusCode !== 404,
  message: { error: "Too many wrong codes. Try again in 15 minutes." }
});

Router.post(
  "/joined-classes",
  requireStudent,
  limitWrongCodes,
  async (req, res) => {
    const code =
      typeof req.body?.code === "string"
        ? req.body.code.replace(/[\s-]/g, "").toUpperCase()
        : "";
    const { rows } = await Db.query(
      "SELECT id, name FROM classes WHERE code = $1",
      [code]
    );
    if (rows.length === 0) {
      return res
        .status(404)
        .json({ error: "No class has that code. Check it and try again." });
    }

    const { rowCount } = await Db.query(
      `INSERT INTO class_members (class_id, user_id) VALUES ($1, $2)
       ON CONFLICT DO NOTHING`,
      [rows[0].id, req.user.id]
    );
    if (rowCount === 0) {
      return res
        .status(409)
        .json({ error: `You are already in ${rows[0].name}.` });
    }
    res.status(201).json({ class: rows[0] });
  }
);

const MEMBERSHIP = `
  SELECT 1 FROM class_members
    JOIN assignments ON assignments.class_id = class_members.class_id
  WHERE assignments.id = $1 AND class_members.user_id = $2`;

const notInClass = { error: "That assignment is no longer available to you." };

// Refuses before the file is read, so strangers can't send big files.
async function requireMembership(req, res, next) {
  const { rows } = await Db.query(MEMBERSHIP, [
    readId(req.params.id),
    req.user.id
  ]);
  if (rows.length === 0) {
    return res.status(404).json(notInClass);
  }
  next();
}

// Saves a student's file for an assignment, replacing the one before it.
async function saveSubmission(assignmentId, userId, file, storedName) {
  const connection = await Db.connect();
  try {
    await connection.query("BEGIN");
    // The lock makes two uploads at once run one after the other.
    const member = await connection.query(
      `${MEMBERSHIP} FOR UPDATE OF class_members`,
      [assignmentId, userId]
    );
    if (member.rows.length === 0) {
      await connection.query("ROLLBACK");
      return { problem: [404, notInClass] };
    }

    const old = await connection.query(
      `SELECT stored_name, status FROM uploads
       WHERE assignment_id = $1 AND user_id = $2 FOR UPDATE`,
      [assignmentId, userId]
    );
    if (old.rows.length > 0 && old.rows[0].status !== "ready") {
      await connection.query("ROLLBACK");
      return {
        problem: [
          409,
          { error: "This file is already being checked, so it can't be replaced." }
        ]
      };
    }

    const saved = await connection.query(
      `INSERT INTO uploads (user_id, assignment_id, file_name, file_type, stored_name)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (assignment_id, user_id) DO UPDATE
       SET file_name = EXCLUDED.file_name, file_type = EXCLUDED.file_type,
           stored_name = EXCLUDED.stored_name, created_at = NOW()
       RETURNING id`,
      [userId, assignmentId, file.name, file.type, storedName]
    );
    await connection.query("COMMIT");
    return { uploadId: saved.rows[0].id, replaced: old.rows[0]?.stored_name };
  } catch (Err) {
    await connection.query("ROLLBACK");
    throw Err;
  } finally {
    connection.release();
  }
}

Router.post(
  "/assignments/:id/submission",
  requireStudent,
  requireMembership,
  receiveFile,
  async (req, res) => {
    const storedName = await storeFile(req.file);

    let result;
    try {
      result = await saveSubmission(
        readId(req.params.id),
        req.user.id,
        req.file,
        storedName
      );
    } catch (Err) {
      await deleteFile(storedName);
      throw Err;
    }
    if (result.problem) {
      await deleteFile(storedName);
      const [status, body] = result.problem;
      return res.status(status).json(body);
    }

    if (result.replaced) {
      // The new file is already saved, so a leftover old one is only logged.
      await deleteFile(result.replaced).catch((Err) => console.error(Err));
    }
    res.status(201).json({
      submission: {
        uploadId: result.uploadId,
        fileName: req.file.name,
        status: "ready"
      }
    });
  }
);

module.exports = Router;
