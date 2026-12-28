const Express = require("express");
const Db = require("./db");
const { requireInstructor } = require("./auth");

const Router = Express.Router();
const MIN_CRITERIA = 5;
const MAX_CRITERIA = 50;
const MAX_SCORE = 1000;

function readCriterion(row) {
  return {
    criterion: String(row?.criterion ?? "").trim(),
    description: String(row?.description ?? "").trim(),
    score: row?.score === "" ? NaN : Number(row?.score ?? NaN)
  };
}

function findProblem(title, criteria) {
  if (!title || title.length > 100) {
    return "The rubric needs a title of up to 100 characters.";
  }
  if (criteria.length < MIN_CRITERIA || criteria.length > MAX_CRITERIA) {
    return `A rubric needs ${MIN_CRITERIA} to ${MAX_CRITERIA} criteria.`;
  }
  for (const [index, row] of criteria.entries()) {
    const name = `Criterion ${index + 1}`;
    if (!row.criterion || row.criterion.length > 100) {
      return `${name} needs a name of up to 100 characters.`;
    }
    if (!row.description || row.description.length > 500) {
      return `${name} needs a description of up to 500 characters.`;
    }
    if (!Number.isInteger(row.score) || row.score < 0 || row.score > MAX_SCORE) {
      return `${name} needs a whole-number score from 0 to ${MAX_SCORE}.`;
    }
  }
  return null;
}

// Checks the request and saves the rubric. Without an id it makes a new one.
async function saveRubric(req, res, id) {
  if (typeof req.body?.title !== "string" || !Array.isArray(req.body.criteria)) {
    return res.status(400).json({ error: "Invalid request." });
  }

  const title = req.body.title.trim();
  const criteria = req.body.criteria.map(readCriterion);
  const problem = findProblem(title, criteria);
  if (problem) {
    return res.status(400).json({ error: problem });
  }

  const connection = await Db.connect();
  try {
    await connection.query("BEGIN");
    let rubricId = id;

    if (id === undefined) {
      const { rows } = await connection.query(
        "INSERT INTO rubrics (user_id, title) VALUES ($1, $2) RETURNING id",
        [req.user.id, title]
      );
      rubricId = rows[0].id;
    } else {
      // Locks the rubric, so two saves at once run one after the other.
      const { rows } = await connection.query(
        "SELECT id FROM rubrics WHERE id = $1 AND user_id = $2 FOR UPDATE",
        [id, req.user.id]
      );
      if (rows.length === 0) {
        await connection.query("ROLLBACK");
        return res.status(404).json({ error: "That rubric no longer exists." });
      }
      await connection.query("UPDATE rubrics SET title = $1 WHERE id = $2", [
        title,
        id
      ]);
      await connection.query("DELETE FROM criteria WHERE rubric_id = $1", [id]);
    }

    await connection.query(
      `INSERT INTO criteria (rubric_id, position, criterion, description, score)
       SELECT $1, position, criterion, description, score
       FROM UNNEST($2::text[], $3::text[], $4::int[])
         WITH ORDINALITY AS list (criterion, description, score, position)`,
      [
        rubricId,
        criteria.map((row) => row.criterion),
        criteria.map((row) => row.description),
        criteria.map((row) => row.score)
      ]
    );
    await connection.query("COMMIT");
    res
      .status(id === undefined ? 201 : 200)
      .json({ rubric: { id: rubricId, title, criteria } });
  } catch (Err) {
    await connection.query("ROLLBACK");
    // 23505 means the title is already in the table.
    if (Err.code === "23505") {
      return res
        .status(409)
        .json({ error: "You already have a rubric with that title." });
    }
    throw Err;
  } finally {
    connection.release();
  }
}

Router.get("/rubrics", requireInstructor, async (req, res) => {
  const { rows } = await Db.query(
    `SELECT rubrics.id, rubrics.title, criteria.criterion, criteria.description, criteria.score
     FROM rubrics JOIN criteria ON criteria.rubric_id = rubrics.id
     WHERE rubrics.user_id = $1
     ORDER BY rubrics.id, criteria.position`,
    [req.user.id]
  );

  const rubrics = new Map();
  for (const { id, title, ...criterion } of rows) {
    if (!rubrics.has(id)) {
      rubrics.set(id, { id, title, criteria: [] });
    }
    rubrics.get(id).criteria.push(criterion);
  }
  res.json({ rubrics: [...rubrics.values()] });
});

Router.post("/rubrics", requireInstructor, (req, res) => saveRubric(req, res));

Router.put("/rubrics/:id", requireInstructor, (req, res) => {
  const id = /^\d{1,9}$/.test(req.params.id) ? Number(req.params.id) : 0;
  return saveRubric(req, res, id);
});

module.exports = Router;
