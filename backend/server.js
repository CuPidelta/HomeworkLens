const Express = require("express");
const Cors = require("cors");
const Db = require("./mysql_db");
const Auth = require("./auth");
const Rubric = require("./rubric");
const Uploads = require("./uploads");


const App = Express();

// Middleware
App.use(Cors());
App.use(Express.json());

App.use("/api", Auth.Router);
App.use("/api", Rubric);
App.use("/api", Uploads);

// Test route
// App.get("/", (req, res) => {
// res.send("API is running");
// });

// App.get("/students", (req, res) => {
// res.json([
//     { id: 1, name: "Juan Dela Cruz", course: "BSIT", year: 2 },
//     { id: 2, name: "Maria Clara", course: "BSCS", year: 1 }
//     ]);
// });


App.get("/students", (req, res) => {
    Db.query("SELECT * FROM students", (Err, Results) => {
        if (Err) {
        res.status(500).json(Err);
        } else {
        res.json(Results);
        }
    });
});


App.post("/students", (req, res) => {
    const { name, course, year } = req.body;
        Db.query(
        "INSERT INTO students (name, course, year) VALUES (?, ?, ?)",
        [name, course, year],
        (Err, Result) => {
            if (Err) {
            res.status(500).json(Err);
            } else {
            res.json({ id: Result.insertId });
            }
        }
    );
});


App.put("/students/:id", (req, res) => {
  const { id } = req.params;
  const { name, course, year } = req.body;

  Db.query(
    "UPDATE students SET name=?, course=?, year=? WHERE id=?",
    [name, course, year, id],
    (Err) => {
      if (Err) {
        res.status(500).json(Err);
      } else {
        res.json({
          id,
          name,
          course,
          year
        });
      }
    }
  );
});

App.delete("/students/:id", (req, res) => {
  const { id } = req.params;

  Db.query(
    "DELETE FROM students WHERE id=?",
    [id],
    (Err) => {
      if (Err) {
        res.status(500).json(Err);
      } else {
        res.json({ deleted: true });
      }
    }
  );    
});


// Unexpected errors: log the details here, send only a short message out
App.use((Err, req, res, next) => {
  if (res.headersSent) {
    return next(Err);
  }
  if (Err.status === 413) {
    return res.status(413).json({ error: "That is too large to send." });
  }
  if (Err.status >= 400 && Err.status < 500) {
    return res.status(Err.status).json({ error: "Invalid request." });
  }
  console.error(Err);
  res.status(500).json({ error: "Something went wrong on the server." });
});


// Start server
App.listen(3000, () => {
console.log("Server running on port 3000");
});