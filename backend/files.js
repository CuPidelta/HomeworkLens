const Crypto = require("crypto");
const Path = require("path");
const Express = require("express");
const { saveFile } = require("./storage");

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

const contentTypes = {
  PDF: "application/pdf",
  JPG: "image/jpeg",
  JPEG: "image/jpeg",
  PNG: "image/png"
};

// Takes one file as the request body, with its name in ?name=
// Put this before a route that receives a file; it sets req.file.
const receiveFile = [
  Express.raw({ type: "application/octet-stream", limit: "20mb" }),
  (req, res, next) => {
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

    req.file = { name, type, data: req.body };
    next();
  }
];

// Stored under a random name, so the original name never becomes a path.
async function storeFile({ type, data }) {
  const storedName = Crypto.randomUUID();
  await saveFile(storedName, data, contentTypes[type]);
  return storedName;
}

module.exports = { contentTypes, receiveFile, storeFile };
