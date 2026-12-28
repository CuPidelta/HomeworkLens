const Fs = require("fs");
const Path = require("path");

// Each computer has its own settings in backend/.env (see .env.example).
const EnvFile = Path.join(__dirname, ".env");
if (Fs.existsSync(EnvFile)) {
  process.loadEnvFile(EnvFile);
}

const missing = ["DATABASE_URL", "SUPABASE_URL", "SUPABASE_SECRET_KEY"].filter(
  (name) => !process.env[name]
);
if (missing.length > 0) {
  console.error(`Missing settings in backend/.env: ${missing.join(", ")}`);
  console.error("See backend/.env.example for where to find them.");
  process.exit(1);
}
