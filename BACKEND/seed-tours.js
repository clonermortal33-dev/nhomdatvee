"use strict";

const fs = require("node:fs");
const path = require("node:path");
const mongoose = require("mongoose");

function loadEnvFile() {
  const envPath = path.join(__dirname, ".env");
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

loadEnvFile();

const tours = [
  {
    name: "Hội An - Bà Nà Hills 3N2Đ",
    location: "Đà Nẵng · Hội An",
    tourType: "domestic",
    description: "Khám phá phố cổ Hội An và Bà Nà Hills trong hành trình 3 ngày 2 đêm.",
    price: 3490000,
    image: "https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=1200&q=80",
  },
  {
    name: "Nghỉ dưỡng biển Đà Nẵng 3N2Đ",
    location: "Đà Nẵng",
    tourType: "domestic",
    description: "Nghỉ dưỡng bên bờ biển Đà Nẵng, kết hợp tham quan các điểm nổi bật của thành phố.",
    price: 2790000,
    image: "https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=1200&q=80",
  },
  {
    name: "Khám phá Phú Quốc 4N3Đ",
    location: "Phú Quốc · Kiên Giang",
    tourType: "domestic",
    description: "Trải nghiệm biển đảo Phú Quốc với hành trình 4 ngày 3 đêm.",
    price: 4990000,
    image: "https://images.unsplash.com/photo-1519046904884-53103b34b206?auto=format&fit=crop&w=1200&q=80",
  },
  {
    name: "Săn mây Đà Lạt 3N2Đ",
    location: "Đà Lạt · Lâm Đồng",
    tourType: "domestic",
    description: "Khám phá khí hậu cao nguyên, cảnh quan và các điểm tham quan nổi bật ở Đà Lạt.",
    price: 2690000,
    image: "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1200&q=80",
  },
  {
    name: "Hà Nội - Ninh Bình - Hạ Long 4N3Đ",
    location: "Miền Bắc",
    tourType: "domestic",
    description: "Hành trình khám phá các danh thắng miền Bắc trong 4 ngày 3 đêm.",
    price: 5490000,
    image: "https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=1200&q=80",
  },
  {
    name: "Biển đảo Nha Trang 3N2Đ",
    location: "Nha Trang · Khánh Hòa",
    tourType: "domestic",
    description: "Thư giãn và khám phá biển đảo Nha Trang trong 3 ngày 2 đêm.",
    price: 3290000,
    image: "https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=1200&q=80",
  },
];

const tourSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
  location: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
  tourType: { type: String, enum: ["domestic", "international"], default: "domestic", required: true },
  description: { type: String, default: "", trim: true, maxlength: 2000 },
  price: {
    type: Number,
    required: true,
    min: 0,
    max: 1000000000000,
    validate: { validator: Number.isInteger, message: "Giá tour phải là số nguyên VND." },
  },
  image: { type: String, required: true, trim: true, maxlength: 2048 },
}, { timestamps: true });

const Tour = mongoose.model("Tour", tourSchema);

async function seedTours() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("Thiếu MONGODB_URI trong BACKEND/.env.");

  await mongoose.connect(uri, {
    dbName: process.env.MAYTRAVEL_DB_NAME || process.env.MONGODB_DB_NAME || "may_travel",
    serverSelectionTimeoutMS: 10000,
    connectTimeoutMS: 8000,
  });

  let inserted = 0;
  let existing = 0;
  for (const tour of tours) {
    const result = await Tour.updateOne(
      { name: tour.name, location: tour.location },
      { $setOnInsert: tour },
      { upsert: true, runValidators: true },
    );
    if (result.upsertedCount) inserted += 1;
    else existing += 1;
  }
  console.log(`Đã thêm ${inserted} tour mới; ${existing} tour đã có sẵn.`);
}

seedTours()
  .catch(() => {
    console.error("Không thể tạo tour mẫu. Kiểm tra cấu hình MongoDB và kết nối.");
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
