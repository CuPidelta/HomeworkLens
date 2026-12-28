const Fs = require("fs");
const Path = require("path");
const Mysql = require("mysql2");

// Each computer can have its own settings in backend/.env (see .env.example).
const EnvFile = Path.join(__dirname, ".env");
if (Fs.existsSync(EnvFile)) {
  process.loadEnvFile(EnvFile);
}

// A pool reconnects by itself if MySQL is started or restarted later.
const Db = Mysql.createPool({
  host: process.env.DB_HOST ?? "localhost",
  port: Number(process.env.DB_PORT ?? 3306),
  user: process.env.DB_USER ?? "root",
  password: process.env.DB_PASSWORD ?? "xian",
  database: process.env.DB_NAME ?? "school_db"
});

Db.getConnection((Err, Connection) => {
  if (Err) {
    console.error("MySQL connection failed:", Err.code, Err.message);
  } else {
    console.log("Connected to MySQL database");
    Connection.release();
  }
});

module.exports = Db;
