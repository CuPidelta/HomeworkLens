require("./env");
const { createClient } = require("@supabase/supabase-js");

// The private bucket made by schema.sql.
const bucket = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SECRET_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } }
).storage.from("assignments");

async function saveFile(name, data, contentType) {
  const { error } = await bucket.upload(name, data, { contentType });
  if (error) {
    throw new Error("File storage failed", { cause: error });
  }
}

async function readFile(name) {
  const { data, error } = await bucket.download(name);
  if (error) {
    throw new Error("File storage failed", { cause: error });
  }
  return Buffer.from(await data.arrayBuffer());
}

// Also succeeds when the file is already gone.
async function deleteFile(name) {
  const { error } = await bucket.remove([name]);
  if (error) {
    throw new Error("File storage failed", { cause: error });
  }
}

module.exports = { saveFile, readFile, deleteFile };
