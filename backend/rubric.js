const Express = require("express");
const Db = require("./mysql_db").promise();
const { requireUser } = require("./auth");

const Router = Express.Router();
const MAX_CRITERIA = 50;
const MAX_SCORE = 1000;

function readCriterion(row) {
  return {
    criterion: String(row?.criterion ?? "").trim(),
    description: String(row?.description ?? "").trim(),
    score: row?.score === "" ? NaN : Number(row?.score ?? NaN)
  };
}

function findProblem(criteria) {
  if (criteria.length < 1 || criteria.length > MAX_CRITERIA) {
    return `A rubric needs 1 to ${MAX_CRITERIA} criteria.`;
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

// Sends an empty list when the user has not saved a rubric yet.
Router.get("/rubric", requireUser, async (req, res) => {
  const [criteria] = await Db.query(
    "SELECT criterion, description, score FROM rubric_criteria WHERE user_id = ? ORDER BY position",
    [req.user.id]
  );
  res.json({ criteria });
});

// Replaces the user's whole rubric.
Router.post("/rubric", requireUser, async (req, res) => {
  if (!Array.isArray(req.body?.criteria)) {
    return res.status(400).json({ error: "Invalid request." });
  }

  const criteria = req.body.criteria.map(readCriterion);
  const problem = findProblem(criteria);
  if (problem) {
    return res.status(400).json({ error: problem });
  }

  const connection = await Db.getConnection();
  try {
    await connection.beginTransaction();
    // Locks the user's row, so two saves at once run one after the other.
    await connection.query("SELECT id FROM users WHERE id = ? FOR UPDATE", [
      req.user.id
    ]);
    await connection.query("DELETE FROM rubric_criteria WHERE user_id = ?", [
      req.user.id
    ]);
    await connection.query(
      "INSERT INTO rubric_criteria (user_id, position, criterion, description, score) VALUES ?",
      [
        criteria.map((row, index) => [
          req.user.id,
          index + 1,
          row.criterion,
          row.description,
          row.score
        ])
      ]
    );
    await connection.commit();
  } catch (Err) {
    await connection.rollback();
    throw Err;
  } finally {
    connection.release();
  }

  res.json({ criteria });
});

module.exports = Router;
