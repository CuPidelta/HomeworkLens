const Express = require("express");
const Db = require("./db");
const { requireInstructor } = require("./auth");
const { receiveFile, storeFile } = require("./files");
const { deleteFile } = require("./storage");

const Router = Express.Router();

// An instructor's own uploads, and what students submitted to their classes.
const VISIBLE_UPLOADS = `
  uploads
    LEFT JOIN assignments ON assignments.id = uploads.assignment_id
    LEFT JOIN classes ON classes.id = assignments.class_id
    JOIN users ON users.id = uploads.user_id
  WHERE (uploads.user_id = $1 OR classes.user_id = $1)`;

function toUpload(row) {
  return {
    id: row.id,
    // Students are known by their account, other files by the code in the name.
    student: row.assignment ? row.username : row.student_code,
    name: row.file_name,
    type: row.file_type,
    status: row.status,
    assignment: row.assignment && `${row.assignment} · ${row.class_name}`
  };
}

Router.get("/uploads", requireInstructor, async (req, res) => {
  const { rows } = await Db.query(
    `SELECT uploads.id, student_code, file_name, file_type, status, username,
       assignments.title AS assignment, classes.name AS class_name
     FROM ${VISIBLE_UPLOADS} ORDER BY uploads.id`,
    [req.user.id]
  );
  res.json({ uploads: rows.map(toUpload) });
});

Router.post(
  "/uploads",
  requireInstructor,
  receiveFile,
  async (req, res) => {
    const { name, type } = req.file;
    const student = name.match(/^S-\d{1,18}/i)?.[0].toUpperCase() ?? null;
    const storedName = await storeFile(req.file);

    try {
      const { rows } = await Db.query(
        "INSERT INTO uploads (user_id, student_code, file_name, file_type, stored_name) VALUES ($1, $2, $3, $4, $5) RETURNING id",
        [req.user.id, student, name, type, storedName]
      );
      res.status(201).json({
        upload: { id: rows[0].id, student, name, type, status: "ready" }
      });
    } catch (Err) {
      await deleteFile(storedName);
      throw Err;
    }
  }
);

Router.delete("/uploads/:id", requireInstructor, async (req, res) => {
  const id = /^\d{1,9}$/.test(req.params.id) ? Number(req.params.id) : 0;
  const { rows } = await Db.query(
    `SELECT stored_name FROM ${VISIBLE_UPLOADS} AND uploads.id = $2`,
    [req.user.id, id]
  );
  if (rows.length === 0) {
    return res.status(404).json({ error: "That file no longer exists." });
  }

  // File first: if this fails, the row stays and deleting can be tried again.
  await deleteFile(rows[0].stored_name);
  // The stored name keeps a file that a student has just replaced it with.
  await Db.query("DELETE FROM uploads WHERE id = $1 AND stored_name = $2", [
    id,
    rows[0].stored_name
  ]);
  res.json({ deleted: true });
});

module.exports = Router;
