const Crypto = require("crypto");
const Fs = require("fs/promises");
const Path = require("path");
const Express = require("express");
const Db = require("./mysql_db").promise();
const { requireInstructor } = require("./auth");

const Router = Express.Router();
const UPLOAD_DIR = process.env.UPLOAD_DIR || Path.join(__dirname, "uploads");

const PNG_START = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const JPG_START = Buffer.from([0xff, 0xd8, 0xff]);
const isJpg = (data) => data.subarray(0, 3).equals(JPG_START);

// Checks what is inside the file, because a name can say anything.
const contentChecks = {
  PDF: (data) => data.subarray(0, 1024).includes("%PDF-"),
  JPG: isJpg,
  JPEG: isJpg,
  PNG: (data) => data.subarray(0, 8).equals(PNG_START)
};

function toUpload(row) {
  return {
    id: row.id,
    student: row.student_code,
    name: row.file_name,
    type: row.file_type,
    status: row.status
  };
}

Router.get("/uploads", requireInstructor, async (req, res) => {
  const [rows] = await Db.query(
    "SELECT id, student_code, file_name, file_type, status FROM uploads WHERE user_id = ? ORDER BY id",
    [req.user.id]
  );
  res.json({ uploads: rows.map(toUpload) });
});

// Takes one file as the request body, with its name in ?name=
Router.post(
  "/uploads",
  requireInstructor,
  Express.raw({ type: "application/octet-stream", limit: "20mb" }),
  async (req, res) => {
    const name =
      typeof req.query.name === "string"
        ? req.query.name.replace(/[\u0000-\u001f\u007f]/g, "").trim()
        : "";
    const type = Path.extname(name).slice(1).toUpperCase();

    if (!name || name.length > 255) {
      return res
        .status(400)
        .json({ error: "The file needs a name of up to 255 characters." });
    }
    if (
      !Object.hasOwn(contentChecks, type) ||
      !Buffer.isBuffer(req.body) ||
      !contentChecks[type](req.body)
    ) {
      return res
        .status(415)
        .json({ error: `${name} is not a working PDF, JPG or PNG file.` });
    }

    // Stored under a random name, so the original name never becomes a path.
    const storedName = Crypto.randomUUID();
    const storedPath = Path.join(UPLOAD_DIR, storedName);
    const student = name.match(/^S-\d{1,18}/i)?.[0].toUpperCase() ?? null;

    await Fs.mkdir(UPLOAD_DIR, { recursive: true });
    await Fs.writeFile(storedPath, req.body, { flag: "wx" });

    try {
      const [result] = await Db.query(
        "INSERT INTO uploads (user_id, student_code, file_name, file_type, stored_name) VALUES (?, ?, ?, ?, ?)",
        [req.user.id, student, name, type, storedName]
      );
      res.status(201).json({
        upload: { id: result.insertId, student, name, type, status: "ready" }
      });
    } catch (Err) {
      await Fs.rm(storedPath, { force: true });
      throw Err;
    }
  }
);

Router.delete("/uploads/:id", requireInstructor, async (req, res) => {
  const id = /^\d{1,10}$/.test(req.params.id) ? Number(req.params.id) : 0;
  const [rows] = await Db.query(
    "SELECT stored_name FROM uploads WHERE id = ? AND user_id = ?",
    [id, req.user.id]
  );
  if (rows.length === 0) {
    return res.status(404).json({ error: "That file no longer exists." });
  }

  // File first: if this fails, the row stays and deleting can be tried again.
  await Fs.rm(Path.join(UPLOAD_DIR, rows[0].stored_name), { force: true });
  await Db.query("DELETE FROM uploads WHERE id = ? AND user_id = ?", [
    id,
    req.user.id
  ]);
  res.json({ deleted: true });
});

module.exports = Router;
