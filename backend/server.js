const Path = require("path");
const Express = require("express");
const Cors = require("cors");
const Auth = require("./auth");
const Rubric = require("./rubric");
const Uploads = require("./uploads");
const Classes = require("./classes");


const App = Express();

// A tunnel on this computer passes on each visitor's real address.
App.set("trust proxy", "loopback");

// Middleware
App.use(Cors());
App.use(Express.json());

App.use("/api", Auth.Router);
App.use("/api", Rubric);
App.use("/api", Uploads);
App.use("/api", Classes);

// The website itself, after "npm run build" in frontend.
App.use(Express.static(Path.join(__dirname, "../frontend/dist")));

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
  if (Err.status === 503) {
    return res
      .status(503)
      .json({ error: "The server is busy. Try again in a minute." });
  }
  // The database refuses text with a zero byte in it.
  if (Err.code === "22021") {
    return res.status(400).json({ error: "Invalid request." });
  }
  console.error(Err);
  res.status(500).json({ error: "Something went wrong on the server." });
});


// Start server
const PORT = process.env.PORT || 3000;
App.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
