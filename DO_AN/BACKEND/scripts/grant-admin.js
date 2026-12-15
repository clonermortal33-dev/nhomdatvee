"use strict";

const fs = require("node:fs");
const path = require("node:path");
const readline = require("node:readline/promises");
const { stdin, stdout } = require("node:process");
const mongoose = require("mongoose");

function loadEnvFile() {
  const envPath = path.join(__dirname, "..", ".env");
  if (!fs.existsSync(envPath)) return;

  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const separator = trimmed.indexOf("=");
    if (separator < 1) continue;
    const key = trimmed.slice(0, separator).trim();
    let value = trimmed.slice(separator + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

async function main() {
  loadEnvFile();
  if (!process.env.MONGODB_URI) throw new Error("Thiếu MONGODB_URI. Hãy cấu hình BACKEND/.env trước.");

  const prompt = readline.createInterface({ input: stdin, output: stdout });
  const emailInput = process.argv[2] || await prompt.question("Email tài khoản cần cấp quyền admin: ");
  prompt.close();
  const email = emailInput.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Email không hợp lệ.");

  await mongoose.connect(process.env.MONGODB_URI, {
    dbName: process.env.MAYTRAVEL_DB_NAME || process.env.MONGODB_DB_NAME || "may_travel",
    serverSelectionTimeoutMS: 10000,
    connectTimeoutMS: 8000,
  });

  const User = mongoose.model("User", new mongoose.Schema({}, { strict: false }));
  const result = await User.updateOne({ email }, { $set: { role: "admin" } });
  if (!result.matchedCount) throw new Error("Không tìm thấy tài khoản. Hãy đăng ký tài khoản trong app trước.");
  console.log(`Đã cấp quyền admin cho ${email}. Hãy đăng xuất rồi đăng nhập lại trong app.`);
}

main()
  .catch((error) => {
    console.error("Không thể cấp quyền admin:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  });
