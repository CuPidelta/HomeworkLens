require("./env");
const Fs = require("fs");
const Path = require("path");
const { Pool } = require("pg");

const url = process.env.DATABASE_URL;
const isSupabase = /\.supabase\.(co|com)[:/]/.test(url);

// A pool reconnects by itself if the connection drops.
const Db = new Pool({
  connectionString: url,
  max: 5,
  connectionTimeoutMillis: 15000,
  // Encrypts the connection and checks that it really is Supabase.
  ssl: isSupabase && {
    ca: Fs.readFileSync(Path.join(__dirname, "supabase-ca.crt"), "utf8")
  }
});

// Without this, losing an idle connection would stop the server.
Db.on("error", (Err) => console.error("Database connection lost:", Err.message));

Db.query("SELECT 1").then(
  () => console.log("Connected to the database"),
  (Err) => console.error("Database connection failed:", Err.code, Err.message)
);

module.exports = Db;
