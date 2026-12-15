"use strict";

const fs = require("node:fs");
const path = require("node:path");
const mongoose = require("mongoose");
const vm = require("node:vm");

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
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

loadEnvFile();

const catalogItems = [
  { id: "1", type: "hotel", name: "SeaLight Da Nang Hotel", location: "Sơn Trà · Đà Nẵng", detail: "Gần bãi biển", priceVnd: 890000, emoji: "🏖️", featured: true },
  { id: "2", type: "hotel", name: "Old Town Boutique Hanoi", location: "Hoàn Kiếm · Hà Nội", detail: "Trung tâm phố cổ", priceVnd: 720000, emoji: "🏮", featured: true },
  { id: "3", type: "hotel", name: "Saigon Riverside", location: "Quận 1 · TP. Hồ Chí Minh", detail: "Bên sông Sài Gòn", priceVnd: 1120000, emoji: "🌆" },
  { id: "4", type: "hotel", name: "Island Pearl Phu Quoc", location: "Dương Đông · Phú Quốc", detail: "Gần trung tâm", priceVnd: 980000, emoji: "🌴" },
  { id: "activity-ba-na-hills", type: "activity", name: "Vé tham quan Bà Nà Hills", location: "Đà Nẵng", detail: "Vé tham quan và trải nghiệm trong ngày", priceVnd: 890000, emoji: "🌉", featured: true },
  { id: "activity-amusement-parks", type: "activity", name: "Công viên giải trí & vé tham quan", location: "Đà Nẵng · TP. Hồ Chí Minh", detail: "Vé điện tử demo · phù hợp cho cả gia đình", priceVnd: 180000, emoji: "🎡" },
  { id: "train-hanoi-sapa", type: "train", name: "Hà Nội → Sa Pa · tàu đêm", location: "Tàu hỏa · vé demo", detail: "Chọn hành trình đường sắt trong nước", priceVnd: 320000, emoji: "🚆" },
  { id: "bus-saigon-dalat", type: "bus", name: "TP. Hồ Chí Minh → Đà Lạt", location: "Xe khách · vé demo", detail: "Tuyến liên tỉnh · nhiều khung giờ", priceVnd: 210000, emoji: "🚌" },
  { id: "cruise-halong-bay", type: "cruise", name: "Du thuyền ngắm vịnh", location: "Hạ Long", detail: "Trải nghiệm ngắm cảnh trên biển", priceVnd: 650000, emoji: "🛳️" },
  { id: "package-danang-3d2n", type: "package", name: "Combo Đà Nẵng 3 ngày 2 đêm", location: "Khách sạn + trải nghiệm", detail: "Kết hợp lưu trú và trải nghiệm", priceVnd: 2450000, emoji: "🧳" },
  { id: "transfer-4", type: "transfer", name: "Xe 4 chỗ", location: "Xe đưa đón", detail: "Tiết kiệm · 1–3 hành khách", priceVnd: 250000, emoji: "🚙" },
  { id: "transfer-7", type: "transfer", name: "Xe 7 chỗ", location: "Xe đưa đón", detail: "Thoải mái · 4–6 hành khách", priceVnd: 380000, emoji: "🚐" },
  { id: "transfer-lux", type: "transfer", name: "Xe cao cấp", location: "Xe đưa đón", detail: "Riêng tư · dịch vụ VIP", priceVnd: 680000, emoji: "🚘" },
  { id: "offer-new-user-welcome", type: "offer", name: "Chào mừng người dùng mới", location: "Người dùng mới", detail: "Lưu ưu đãi demo vào mục Đã lưu", priceVnd: 0, emoji: "✦", category: "Người dùng mới" },
  { id: "offer-new-user-trip", type: "offer", name: "Hoàn thiện chuyến đi", location: "Người dùng mới", detail: "Khách sạn, hoạt động và đưa đón", priceVnd: 0, emoji: "🧳", category: "Người dùng mới" },
  { id: "offer-hotel-room", type: "offer", name: "Tiết kiệm khi đặt phòng", location: "Khách sạn", detail: "Lưu ưu đãi demo vào mục Đã lưu", priceVnd: 0, emoji: "🏨", category: "Khách sạn" },
  { id: "offer-hotel-trip", type: "offer", name: "Hoàn thiện chuyến đi", location: "Khách sạn", detail: "Khách sạn, hoạt động và đưa đón", priceVnd: 0, emoji: "🧳", category: "Khách sạn" },
  { id: "offer-flight-early", type: "offer", name: "Lên kế hoạch bay sớm", location: "Vé máy bay", detail: "Lưu ưu đãi demo vào mục Đã lưu", priceVnd: 0, emoji: "✈", category: "Vé máy bay" },
  { id: "offer-flight-trip", type: "offer", name: "Hoàn thiện chuyến đi", location: "Vé máy bay", detail: "Khách sạn, hoạt động và đưa đón", priceVnd: 0, emoji: "🧳", category: "Vé máy bay" },
  { id: "offer-activity-new", type: "offer", name: "Ưu đãi trải nghiệm mới", location: "Vé vui chơi", detail: "Lưu ưu đãi demo vào mục Đã lưu", priceVnd: 0, emoji: "✦", category: "Vé vui chơi" },
  { id: "offer-activity-trip", type: "offer", name: "Hoàn thiện chuyến đi", location: "Vé vui chơi", detail: "Khách sạn, hoạt động và đưa đón", priceVnd: 0, emoji: "🧳", category: "Vé vui chơi" },
  { id: "banner-home", type: "banner", name: "Chọn chuyến đi theo cách của bạn", location: "HUYCO TRAVEL · CHUYẾN BAY", detail: "Xem các chuyến, mở chi tiết rồi tiếp tục đặt vé.", priceVnd: 0, emoji: "✈", category: "home" },
  { id: "banner-explore", type: "banner", name: "Đổi gió ở thành phố biển", location: "Hà Nội → Đà Nẵng · vé mẫu từ 929.000 ₫", detail: "GỢI Ý HÔM NAY", priceVnd: 0, emoji: "🌊", category: "explore" },
];

function readDefaultDestinations() {
  const sourcePath = path.join(__dirname, "..", "DO_AN", "src", "lib", "travel-data.ts");
  const source = fs.readFileSync(sourcePath, "utf8");
  const match = source.match(/export const CITIES = (\[[\s\S]*?\]) as const;/);
  if (!match) throw new Error("Không đọc được danh sách điểm đến mặc định.");
  const cities = vm.runInNewContext(`(${match[1]})`);
  const featuredCodes = new Set(["DAD", "PQC", "CXR", "SIN", "BKK"]);
  return cities.map((city) => ({
    id: `destination-${city.code.toLowerCase()}`,
    type: "destination",
    name: city.name,
    location: city.region,
    detail: city.airport,
    priceVnd: 0,
    emoji: city.emoji,
    category: city.type,
    code: city.code,
    featured: featuredCodes.has(city.code),
  }));
}

const catalogItemSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true, trim: true, maxlength: 120 },
  type: { type: String, enum: ["hotel", "activity", "train", "bus", "cruise", "package", "transfer", "offer", "banner", "destination"], required: true },
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 160 },
  location: { type: String, required: true, trim: true, maxlength: 200 },
  detail: { type: String, required: true, trim: true, maxlength: 500 },
  priceVnd: { type: Number, required: true, min: 0, max: 1000000000000, validate: Number.isInteger },
  emoji: { type: String, required: true, trim: true, maxlength: 24 },
  imageUrl: { type: String, default: "", trim: true, maxlength: 2048 },
  imageAttribution: { type: String, default: "", trim: true, maxlength: 500 },
  imageSourceUrl: { type: String, default: "", trim: true, maxlength: 2048 },
  imageLicense: { type: String, default: "", trim: true, maxlength: 120 },
  category: { type: String, default: "", trim: true, maxlength: 80 },
  code: { type: String, default: "", trim: true, uppercase: true, maxlength: 3 },
  featured: { type: Boolean, default: false },
  active: { type: Boolean, default: true },
}, { timestamps: true, versionKey: false });

const CatalogItem = mongoose.model("CatalogItem", catalogItemSchema);

async function seedCatalog() {
  if (!process.env.MONGODB_URI) throw new Error("Thiếu MONGODB_URI trong BACKEND/.env.");
  await mongoose.connect(process.env.MONGODB_URI, {
    dbName: process.env.MAYTRAVEL_DB_NAME || process.env.MONGODB_DB_NAME || "may_travel",
    serverSelectionTimeoutMS: 10000,
    connectTimeoutMS: 8000,
  });

  let inserted = 0;
  let existing = 0;
  for (const item of [...catalogItems, ...readDefaultDestinations()]) {
    const result = await CatalogItem.updateOne({ id: item.id }, { $setOnInsert: item }, { upsert: true, runValidators: true });
    if (result.upsertedCount) inserted += 1;
    else existing += 1;
  }
  await CatalogItem.updateOne(
    { id: "banner-home", location: "MÂY TRAVEL · CHUYẾN BAY" },
    { $set: { location: "HUYCO TRAVEL · CHUYẾN BAY" } },
  );
  console.log(`Đã thêm ${inserted} mục danh mục mới; ${existing} mục đã có sẵn.`);
}

seedCatalog()
  .catch(() => {
    console.error("Không thể tạo danh mục mẫu. Kiểm tra cấu hình MongoDB và kết nối.");
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
