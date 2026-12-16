"use strict";

const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { promisify } = require("node:util");
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const multer = require("multer");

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

const PORT = Number(process.env.PORT || 4000);
const MONGODB_URI = process.env.MONGODB_URI;
const MONGODB_DB_NAME = process.env.MAYTRAVEL_DB_NAME || process.env.MONGODB_DB_NAME || "may_travel";
const CORS_ORIGINS = (process.env.CORS_ORIGINS || "").split(",").map((origin) => origin.trim()).filter(Boolean);
const scrypt = promisify(crypto.scrypt);
const app = express();
const UPLOAD_DIRECTORY = path.join(__dirname, "uploads");
const IMAGE_EXTENSIONS = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/heic": ".heic",
  "image/heif": ".heif",
};

fs.mkdirSync(UPLOAD_DIRECTORY, { recursive: true });

const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (!Object.prototype.hasOwnProperty.call(IMAGE_EXTENSIONS, file.mimetype)) {
      const error = new Error("Chỉ hỗ trợ ảnh JPEG, PNG, WebP, GIF hoặc HEIC.");
      error.code = "UNSUPPORTED_IMAGE_TYPE";
      callback(error);
      return;
    }
    callback(null, true);
  },
});
let imageBucket;

function getImageBucket() {
  if (!mongoose.connection.db) throw new Error("MongoDB chưa kết nối để lưu ảnh.");
  if (!imageBucket) imageBucket = new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: "travelImages" });
  return imageBucket;
}

function storeImageBuffer(buffer, contentType, filename) {
  return new Promise((resolve, reject) => {
    const stream = getImageBucket().openUploadStream(filename, { metadata: { contentType } });
    stream.on("error", reject);
    stream.on("finish", () => resolve(`/api/images/${stream.id}`));
    stream.end(buffer);
  });
}

app.use(cors({ origin: CORS_ORIGINS.length ? CORS_ORIGINS : true }));
app.use(express.json({ limit: "100kb" }));
app.use("/uploads", express.static(UPLOAD_DIRECTORY));

const CITIES = [
  { name: "Hà Nội", code: "HAN", type: "Nội địa" },
  { name: "TP. Hồ Chí Minh", code: "SGN", type: "Nội địa" },
  { name: "Đà Nẵng", code: "DAD", type: "Nội địa" },
  { name: "Phú Quốc", code: "PQC", type: "Nội địa" },
  { name: "Nha Trang", code: "CXR", type: "Nội địa" },
  { name: "Cần Thơ", code: "VCA", type: "Nội địa" },
  { name: "Đà Lạt", code: "DLI", type: "Nội địa" },
  { name: "Huế", code: "HUI", type: "Nội địa" },
  { name: "Vinh", code: "VII", type: "Nội địa" },
  { name: "Đồng Hới", code: "VDH", type: "Nội địa" },
  { name: "Thanh Hóa", code: "THD", type: "Nội địa" },
  { name: "Hải Phòng", code: "HPH", type: "Nội địa" },
  { name: "Hạ Long", code: "VDO", type: "Nội địa" },
  { name: "Pleiku", code: "PXU", type: "Nội địa" },
  { name: "Buôn Ma Thuột", code: "BMV", type: "Nội địa" },
  { name: "Quy Nhơn", code: "UIH", type: "Nội địa" },
  { name: "Tuy Hòa", code: "TBB", type: "Nội địa" },
  { name: "Chu Lai", code: "VCL", type: "Nội địa" },
  { name: "Điện Biên", code: "DIN", type: "Nội địa" },
  { name: "Côn Đảo", code: "VCS", type: "Nội địa" },
  { name: "Bangkok", code: "BKK", type: "Quốc tế" },
  { name: "Phuket", code: "HKT", type: "Quốc tế" },
  { name: "Chiang Mai", code: "CNX", type: "Quốc tế" },
  { name: "Singapore", code: "SIN", type: "Quốc tế" },
  { name: "Kuala Lumpur", code: "KUL", type: "Quốc tế" },
  { name: "Jakarta", code: "CGK", type: "Quốc tế" },
  { name: "Bali", code: "DPS", type: "Quốc tế" },
  { name: "Manila", code: "MNL", type: "Quốc tế" },
  { name: "Cebu", code: "CEB", type: "Quốc tế" },
  { name: "Phnom Penh", code: "KTI", type: "Quốc tế" },
  { name: "Siem Reap", code: "SAI", type: "Quốc tế" },
  { name: "Viêng Chăn", code: "VTE", type: "Quốc tế" },
  { name: "Yangon", code: "RGN", type: "Quốc tế" },
  { name: "Hồng Kông", code: "HKG", type: "Quốc tế" },
  { name: "Ma Cao", code: "MFM", type: "Quốc tế" },
  { name: "Đài Bắc", code: "TPE", type: "Quốc tế" },
  { name: "Cao Hùng", code: "KHH", type: "Quốc tế" },
  { name: "Đài Trung", code: "RMQ", type: "Quốc tế" },
  { name: "Seoul", code: "ICN", type: "Quốc tế" },
  { name: "Busan", code: "PUS", type: "Quốc tế" },
  { name: "Jeju", code: "CJU", type: "Quốc tế" },
  { name: "Tokyo (Narita)", code: "NRT", type: "Quốc tế" },
  { name: "Tokyo (Haneda)", code: "HND", type: "Quốc tế" },
  { name: "Osaka", code: "KIX", type: "Quốc tế" },
  { name: "Nagoya", code: "NGO", type: "Quốc tế" },
  { name: "Fukuoka", code: "FUK", type: "Quốc tế" },
  { name: "Hiroshima", code: "HIJ", type: "Quốc tế" },
  { name: "Sapporo", code: "CTS", type: "Quốc tế" },
  { name: "Bắc Kinh", code: "PEK", type: "Quốc tế" },
  { name: "Thượng Hải", code: "PVG", type: "Quốc tế" },
  { name: "Quảng Châu", code: "CAN", type: "Quốc tế" },
  { name: "Thâm Quyến", code: "SZX", type: "Quốc tế" },
  { name: "Thành Đô", code: "TFU", type: "Quốc tế" },
  { name: "Trùng Khánh", code: "CKG", type: "Quốc tế" },
  { name: "Hàng Châu", code: "HGH", type: "Quốc tế" },
  { name: "Hạ Môn", code: "XMN", type: "Quốc tế" },
  { name: "Côn Minh", code: "KMG", type: "Quốc tế" },
  { name: "Nam Ninh", code: "NNG", type: "Quốc tế" },
  { name: "Tây An", code: "XIY", type: "Quốc tế" },
  { name: "Trường Sa", code: "CSX", type: "Quốc tế" },
  { name: "New Delhi", code: "DEL", type: "Quốc tế" },
  { name: "Mumbai", code: "BOM", type: "Quốc tế" },
  { name: "Bengaluru", code: "BLR", type: "Quốc tế" },
  { name: "Hyderabad", code: "HYD", type: "Quốc tế" },
  { name: "Sydney", code: "SYD", type: "Quốc tế" },
  { name: "Melbourne", code: "MEL", type: "Quốc tế" },
  { name: "Brisbane", code: "BNE", type: "Quốc tế" },
  { name: "Perth", code: "PER", type: "Quốc tế" },
  { name: "Adelaide", code: "ADL", type: "Quốc tế" },
  { name: "Almaty", code: "ALA", type: "Quốc tế" },
  { name: "Astana", code: "NQZ", type: "Quốc tế" },
  { name: "Moscow", code: "SVO", type: "Quốc tế" },
  { name: "London", code: "LHR", type: "Quốc tế" },
  { name: "Paris", code: "CDG", type: "Quốc tế" },
  { name: "Frankfurt", code: "FRA", type: "Quốc tế" },
  { name: "Amsterdam", code: "AMS", type: "Quốc tế" },
  { name: "San Francisco", code: "SFO", type: "Quốc tế" },
  { name: "Los Angeles", code: "LAX", type: "Quốc tế" },
  { name: "New York", code: "JFK", type: "Quốc tế" },
  { name: "Dubai", code: "DXB", type: "Quốc tế" },
  { name: "Doha", code: "DOH", type: "Quốc tế" },
];

function makeFlight(id, airline, airlineCode, fromCode, toCode, departure, arrival, duration, priceVnd, color, highlighted) {
  const from = CITIES.find((city) => city.code === fromCode);
  const to = CITIES.find((city) => city.code === toCode);
  return {
    id, airline, airlineCode, from: from.name, fromCode, to: to.name, toCode,
    departure, arrival, duration, stops: "Bay thẳng", priceVnd,
    seatsLeft: 8 + (id.charCodeAt(id.length - 1) % 16),
    baggage: airlineCode === "VN" ? "23 kg" : "7 kg",
    fare: "Phổ thông", color, highlighted,
  };
}

function formatDuration(minutes) {
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return hours ? `${hours} giờ ${remainder} phút` : `${remainder} phút`;
}

function addMinutesToTime(time, minutes) {
  const [hour, minute] = time.split(":").map(Number);
  const totalMinutes = (hour * 60 + minute + minutes) % (24 * 60);
  return `${String(Math.floor(totalMinutes / 60)).padStart(2, "0")}:${String(totalMinutes % 60).padStart(2, "0")}`;
}

function makeSampleFlights(fromCode, toCode) {
  const from = CITIES.find((city) => city.code === fromCode);
  const to = CITIES.find((city) => city.code === toCode);
  if (!from || !to || fromCode === toCode) return [];

  const seed = [...`${fromCode}${toCode}`].reduce((sum, character) => sum + character.charCodeAt(0), 0);
  const domestic = from.type === "Nội địa" && to.type === "Nội địa";
  const durationMinutes = domestic ? 65 + seed % 105 : 115 + seed % 605;
  const baseFare = domestic ? 790000 + (seed % 14) * 90000 : 2800000 + (seed % 25) * 390000;
  const departureTimes = ["05:45", "06:30", "07:20", "08:50", "10:10", "11:30", "13:15", "14:40", "16:20", "17:45", "19:10", "21:00"];
  const firstDepartureIndex = seed % departureTimes.length;
  const options = [
    { airline: "Vietnam Airlines", airlineCode: "VN", departure: departureTimes[firstDepartureIndex], price: baseFare + 240000, color: "#1673B8" },
    { airline: "Vietjet Air", airlineCode: "VJ", departure: departureTimes[(firstDepartureIndex + 5) % departureTimes.length], price: baseFare, color: "#E34343" },
  ];

  return options.map((option, index) => ({
    ...makeFlight(
      `sample-${fromCode}-${toCode}-${option.airlineCode}-${101 + index}`,
      option.airline,
      option.airlineCode,
      fromCode,
      toCode,
      option.departure,
      addMinutesToTime(option.departure, durationMinutes),
      formatDuration(durationMinutes),
      option.price,
      option.color,
    ),
    stops: "Chuyến bay mô phỏng",
  }));
}

function sampleFlightForId(id) {
  const match = /^sample-([A-Z]{3})-([A-Z]{3})-(VN|VJ)-(10[12])$/i.exec(id || "");
  if (!match) return null;
  return makeSampleFlights(match[1].toUpperCase(), match[2].toUpperCase())
    .find((flight) => flight.id.toLowerCase() === id.toLowerCase()) || null;
}

const DEMO_FLIGHTS = [
  makeFlight("vn201", "Vietnam Airlines", "VN", "HAN", "SGN", "06:00", "08:10", "2 giờ 10 phút", 1689000, "#1673B8", "Giá tốt"),
  makeFlight("vj135", "Vietjet Air", "VJ", "HAN", "SGN", "07:35", "09:45", "2 giờ 10 phút", 1249000, "#E34343"),
  makeFlight("qv301", "Vietravel Airlines", "VU", "HAN", "SGN", "10:20", "12:30", "2 giờ 10 phút", 1399000, "#E9A927"),
  makeFlight("vn213", "Vietnam Airlines", "VN", "HAN", "SGN", "13:40", "15:50", "2 giờ 10 phút", 1729000, "#1673B8"),
  makeFlight("vj157", "Vietjet Air", "VJ", "HAN", "SGN", "17:15", "19:25", "2 giờ 10 phút", 1459000, "#E34343", "Còn 4 vé"),
  makeFlight("vj136", "Vietjet Air", "VJ", "SGN", "HAN", "06:20", "08:30", "2 giờ 10 phút", 1219000, "#E34343", "Giá tốt"),
  makeFlight("vn202", "Vietnam Airlines", "VN", "SGN", "HAN", "09:15", "11:25", "2 giờ 10 phút", 1659000, "#1673B8"),
  makeFlight("qv302", "Vietravel Airlines", "VU", "SGN", "HAN", "15:30", "17:40", "2 giờ 10 phút", 1389000, "#E9A927"),
  makeFlight("vn161", "Vietnam Airlines", "VN", "HAN", "DAD", "07:10", "08:30", "1 giờ 20 phút", 1159000, "#1673B8", "Giá tốt"),
  makeFlight("vj503", "Vietjet Air", "VJ", "HAN", "DAD", "14:25", "15:45", "1 giờ 20 phút", 929000, "#E34343"),
  makeFlight("vj504", "Vietjet Air", "VJ", "DAD", "HAN", "10:10", "11:30", "1 giờ 20 phút", 899000, "#E34343"),
  makeFlight("vn162", "Vietnam Airlines", "VN", "DAD", "HAN", "18:40", "20:00", "1 giờ 20 phút", 1109000, "#1673B8"),
  makeFlight("vj622", "Vietjet Air", "VJ", "SGN", "DAD", "08:05", "09:25", "1 giờ 20 phút", 849000, "#E34343", "Giá tốt"),
  makeFlight("vn131", "Vietnam Airlines", "VN", "SGN", "DAD", "16:15", "17:35", "1 giờ 20 phút", 1229000, "#1673B8"),
  makeFlight("vj623", "Vietjet Air", "VJ", "DAD", "SGN", "12:50", "14:10", "1 giờ 20 phút", 899000, "#E34343"),
  makeFlight("vn178", "Vietnam Airlines", "VN", "SGN", "PQC", "09:30", "10:30", "1 giờ", 1019000, "#1673B8", "Giá tốt"),
  makeFlight("vj487", "Vietjet Air", "VJ", "PQC", "SGN", "17:00", "18:00", "1 giờ", 979000, "#E34343"),
  makeFlight("vn191", "Vietnam Airlines", "VN", "HAN", "CXR", "08:20", "10:15", "1 giờ 55 phút", 1529000, "#1673B8"),
  makeFlight("vj192", "Vietjet Air", "VJ", "CXR", "HAN", "13:35", "15:30", "1 giờ 55 phút", 1319000, "#E34343", "Giá tốt"),
];

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: { type: String, default: "", trim: true, maxlength: 10 },
  avatarImageId: { type: String, default: "", trim: true, maxlength: 24 },
  role: { type: String, enum: ["user", "admin"], default: "user", required: true },
  passwordSalt: { type: String, required: true, select: false },
  passwordHash: { type: String, required: true, select: false },
}, { timestamps: true });

const sessionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  tokenHash: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true, expires: 0 },
}, { timestamps: true });

const bookingSchema = new mongoose.Schema({
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  bookingCode: { type: String, required: true, unique: true },
  flight: { type: mongoose.Schema.Types.Mixed, required: true },
  returnFlight: { type: mongoose.Schema.Types.Mixed, default: null },
  travelDate: { type: String, required: true },
  returnDate: { type: String, default: "" },
  passengerCount: { type: Number, required: true, min: 1, max: 9 },
  passengerNames: [{ type: String, required: true, trim: true, maxlength: 100 }],
  cabin: { type: String, enum: ["Phổ thông", "Thương gia"], default: "Phổ thông" },
  passengerEmail: { type: String, required: true, lowercase: true, trim: true, maxlength: 160 },
  passengerPhone: { type: String, required: true, trim: true, maxlength: 10 },
  paymentMethod: { type: String, enum: ["card", "transfer"], required: true },
  baseTotalVnd: { type: Number, min: 0 },
  discountVnd: { type: Number, min: 0, default: 0 },
  voucherCode: { type: String, default: "", trim: true, uppercase: true, maxlength: 24 },
  totalVnd: { type: Number, required: true, min: 0 },
  status: { type: String, enum: ["pending_approval", "approved", "demo_only", "cancelled"], default: "pending_approval" },
}, { timestamps: true });

const flightSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true, trim: true, maxlength: 40 },
  airline: { type: String, required: true, trim: true, maxlength: 100 },
  airlineCode: { type: String, required: true, trim: true, uppercase: true, maxlength: 5 },
  from: { type: String, required: true, trim: true, maxlength: 120 },
  fromCode: { type: String, required: true, trim: true, uppercase: true, maxlength: 3 },
  to: { type: String, required: true, trim: true, maxlength: 120 },
  toCode: { type: String, required: true, trim: true, uppercase: true, maxlength: 3 },
  departure: { type: String, required: true }, arrival: { type: String, required: true },
  duration: { type: String, required: true, trim: true, maxlength: 40 },
  stops: { type: String, required: true, trim: true, maxlength: 80 },
  priceVnd: { type: Number, required: true, min: 0 }, seatsLeft: { type: Number, required: true, min: 0 },
  baggage: { type: String, required: true, trim: true, maxlength: 40 },
  fare: { type: String, required: true, trim: true, maxlength: 40 }, color: { type: String, required: true, match: /^#[0-9A-Fa-f]{6}$/ },
  highlighted: { type: String, default: "", trim: true, maxlength: 50 },
}, { timestamps: true, versionKey: false });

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

const tourBookingSchema = new mongoose.Schema({
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  bookingCode: { type: String, required: true, unique: true },
  tourId: { type: mongoose.Schema.Types.ObjectId, ref: "Tour", required: true },
  tourName: { type: String, required: true, trim: true, maxlength: 120 },
  location: { type: String, required: true, trim: true, maxlength: 120 },
  tourType: { type: String, enum: ["domestic", "international"], required: true },
  travelDate: { type: String, required: true },
  guestCount: { type: Number, required: true, min: 1, max: 10000, validate: Number.isInteger },
  contactName: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
  contactEmail: { type: String, required: true, lowercase: true, trim: true, maxlength: 160 },
  contactPhone: { type: String, required: true, trim: true, maxlength: 10 },
  pricePerGuestVnd: { type: Number, required: true, min: 0, max: 1000000000000, validate: Number.isInteger },
  totalVnd: { type: Number, required: true, min: 0 },
  status: { type: String, enum: ["pending_approval", "approved", "cancelled"], default: "pending_approval" },
}, { timestamps: true });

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

const voucherSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, trim: true, uppercase: true, match: /^[A-Z0-9][A-Z0-9_-]{2,23}$/ },
  discountType: { type: String, enum: ["percent", "fixed"], required: true },
  discountValue: { type: Number, required: true, min: 1 },
  minOrderVnd: { type: Number, required: true, min: 0, default: 0 },
  maxDiscountVnd: { type: Number, required: true, min: 0, default: 0 },
  usageLimit: { type: Number, required: true, min: 0, default: 0 },
  usedCount: { type: Number, required: true, min: 0, default: 0 },
  validFrom: { type: String, required: true },
  validUntil: { type: String, required: true },
  active: { type: Boolean, default: true },
}, { timestamps: true });

const savedTravelItemSchema = new mongoose.Schema({
  id: { type: String, required: true, trim: true, maxlength: 180 },
  type: { type: String, enum: ["hotel", "destination", "activity", "offer", "transfer", "train", "bus", "cruise", "package"], required: true },
  name: { type: String, required: true, trim: true, maxlength: 160 },
  detail: { type: String, required: true, trim: true, maxlength: 300 },
  priceVnd: { type: Number, required: true, min: 0, max: 1000000000000 },
  emoji: { type: String, required: true, maxlength: 24 },
  imageUrl: { type: String, default: "", trim: true, maxlength: 2048 },
  imageAttribution: { type: String, default: "", trim: true, maxlength: 500 },
  imageSourceUrl: { type: String, default: "", trim: true, maxlength: 2048 },
  imageLicense: { type: String, default: "", trim: true, maxlength: 120 },
  route: { type: String, required: true, trim: true, maxlength: 1000 },
}, { _id: false });

const travelCollectionSchema = new mongoose.Schema({
  id: { type: String, required: true, trim: true, maxlength: 80 },
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 40 },
  itemIds: [{ type: String, trim: true, maxlength: 180 }],
}, { _id: false });

const serviceRequestSchema = new mongoose.Schema({
  id: { type: String, required: true, trim: true, maxlength: 80 },
  type: { type: String, enum: ["hotel", "transfer", "activity", "train", "bus", "cruise", "package"], required: true },
  title: { type: String, required: true, trim: true, maxlength: 160 },
  detail: { type: String, required: true, trim: true, maxlength: 500 },
  priceVnd: { type: Number, required: true, min: 0, max: 1000000000000 },
  createdAt: { type: Date, required: true },
}, { _id: false });

const travellerSchema = new mongoose.Schema({
  id: { type: String, required: true, trim: true, maxlength: 80 },
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
  email: { type: String, default: "", trim: true, lowercase: true, maxlength: 160 },
  phone: { type: String, default: "", trim: true, maxlength: 10 },
}, { _id: false });

const travelProfileSchema = new mongoose.Schema({
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true, index: true },
  savedItems: { type: [savedTravelItemSchema], default: [] },
  collections: { type: [travelCollectionSchema], default: [] },
  serviceRequests: { type: [serviceRequestSchema], default: [] },
  travellers: { type: [travellerSchema], default: [] },
  preferences: {
    bookingUpdates: { type: Boolean, default: true },
    promotions: { type: Boolean, default: false },
    language: { type: String, enum: ["vi", "en"], default: "vi" },
  },
}, { timestamps: true });

const reviewSchema = new mongoose.Schema({
  serviceId: { type: String, required: true, trim: true, maxlength: 180 },
  serviceType: { type: String, enum: ["hotel", "transfer", "activity", "train", "bus", "cruise", "package", "tour"], required: true },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  customerName: { type: String, required: true, trim: true, maxlength: 80 },
  anonymous: { type: Boolean, default: false },
  rating: { type: Number, required: true, min: 1, max: 5, validate: Number.isInteger },
  comment: { type: String, required: true, trim: true, minlength: 3, maxlength: 1200 },
}, { timestamps: true });
reviewSchema.index({ customerId: 1, serviceId: 1 }, { unique: true });
reviewSchema.index({ serviceId: 1, createdAt: -1 });

const User = mongoose.model("User", userSchema);
const Session = mongoose.model("Session", sessionSchema);
const TicketBooking = mongoose.model("TicketBooking", bookingSchema);
const Tour = mongoose.model("Tour", tourSchema);
const TourBooking = mongoose.model("TourBooking", tourBookingSchema);
const Flight = mongoose.model("Flight", flightSchema);
const CatalogItem = mongoose.model("CatalogItem", catalogItemSchema);
const Voucher = mongoose.model("Voucher", voucherSchema);
const TravelProfile = mongoose.model("TravelProfile", travelProfileSchema);
const Review = mongoose.model("Review", reviewSchema);

async function migrateUploadedImagesToMongo() {
  const [tours, catalogItems] = await Promise.all([
    Tour.find({ image: /\/uploads\/[a-f0-9]{32}\.(?:jpg|png|webp|gif|heic|heif)$/i }).lean(),
    CatalogItem.find({ imageUrl: /\/uploads\/[a-f0-9]{32}\.(?:jpg|png|webp|gif|heic|heif)$/i }).lean(),
  ]);
  const references = [
    ...tours.map((tour) => ({ model: Tour, id: tour._id, field: "image", value: tour.image })),
    ...catalogItems.map((item) => ({ model: CatalogItem, id: item._id, field: "imageUrl", value: item.imageUrl })),
  ];
  const migratedPaths = new Map();
  let migratedCount = 0;

  for (const reference of references) {
    const match = /\/uploads\/([a-f0-9]{32}\.(?:jpg|png|webp|gif|heic|heif))$/i.exec(reference.value);
    if (!match) continue;
    const filename = match[1];
    let imagePath = migratedPaths.get(filename);
    if (!imagePath) {
      const diskPath = path.join(UPLOAD_DIRECTORY, filename);
      if (!fs.existsSync(diskPath)) {
        console.warn(`Không tìm thấy ảnh cũ để chuyển vào MongoDB: ${filename}`);
        continue;
      }
      const extension = path.extname(filename).toLowerCase();
      const contentType = Object.keys(IMAGE_EXTENSIONS).find((type) => IMAGE_EXTENSIONS[type] === extension);
      if (!contentType) continue;
      imagePath = await storeImageBuffer(await fs.promises.readFile(diskPath), contentType, filename);
      migratedPaths.set(filename, imagePath);
    }

    const result = await reference.model.updateOne(
      { _id: reference.id, [reference.field]: reference.value },
      { $set: { [reference.field]: imagePath } },
    );
    if (result.modifiedCount) migratedCount += 1;
  }

  if (migratedCount) console.log(`Đã chuyển ${migratedCount} ảnh cũ vào MongoDB GridFS.`);
}

function sendError(res, status, message) {
  return res.status(status).json({ error: message });
}

function safeEqual(left, right) {
  const a = Buffer.isBuffer(left) ? left : Buffer.from(String(left));
  const b = Buffer.isBuffer(right) ? right : Buffer.from(String(right));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function publicUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    phone: user.phone || "",
    avatarUrl: user.avatarImageId ? `/api/images/${user.avatarImageId}` : "",
    role: user.role || "user",
  };
}

function passwordDigest(password, salt) {
  return scrypt(password, salt, 64);
}

async function issueSession(user) {
  const token = crypto.randomBytes(32).toString("base64url");
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await Session.create({ userId: user._id, tokenHash, expiresAt });
  return token;
}

async function requireAuth(req, res, next) {
  try {
    const authorization = req.get("authorization") || "";
    const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    if (!token) return sendError(res, 401, "Vui lòng đăng nhập để tiếp tục.");

    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const session = await Session.findOne({ tokenHash, expiresAt: { $gt: new Date() } });
    if (!session) return sendError(res, 401, "Phiên đăng nhập đã hết hạn.");
    const user = await User.findById(session.userId);
    if (!user) return sendError(res, 401, "Tài khoản không còn tồn tại.");
    req.user = user;
    req.sessionTokenHash = tokenHash;
    next();
  } catch (error) {
    next(error);
  }
}

function requireAdmin(req, res, next) {
  if (req.user?.role !== "admin") return sendError(res, 403, "Tài khoản này không có quyền quản trị tour.");
  next();
}

function validDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.toISOString().slice(0, 10) === value;
}

function todayInVietnam() {
  const fields = Object.fromEntries(new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date()).filter((part) => part.type !== "literal").map((part) => [part.type, part.value]));
  return `${fields.year}-${fields.month}-${fields.day}`;
}

function requireJsonObject(req, res, next) {
  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
    return sendError(res, 400, "Nội dung yêu cầu cần là một đối tượng JSON.");
  }
  next();
}

function parseTourInput(input) {
  const name = typeof input.name === "string" ? input.name.trim() : "";
  const location = typeof input.location === "string" ? input.location.trim() : "";
  const tourType = input.tourType === undefined ? "domestic" : input.tourType;
  if (input.description !== undefined && typeof input.description !== "string") {
    return { error: "Mô tả tour cần là văn bản." };
  }
  const description = typeof input.description === "string" ? input.description.trim() : "";
  const image = typeof input.image === "string" ? input.image.trim() : "";
  const rawPrice = input.price;
  const price = typeof rawPrice === "number" ? rawPrice : typeof rawPrice === "string" && rawPrice.trim() ? Number(rawPrice) : NaN;

  if (name.length < 2 || name.length > 120) return { error: "Tên tour cần có từ 2 đến 120 ký tự." };
  if (location.length < 2 || location.length > 120) return { error: "Địa điểm cần có từ 2 đến 120 ký tự." };
  if (!["domestic", "international"].includes(tourType)) return { error: "Loại tour không hợp lệ." };
  if (description.length > 2000) return { error: "Mô tả tour không được dài quá 2.000 ký tự." };
  if (!Number.isInteger(price) || price < 0 || price > 1000000000000) {
    return { error: "Giá tour cần là số nguyên không âm và không vượt quá 1.000.000.000.000 VND." };
  }
  if (image.length > 2048) return { error: "Đường dẫn ảnh không được dài quá 2048 ký tự." };

  const uploadedImagePath = /^\/uploads\/[a-f0-9]{32}\.(?:jpg|png|webp|gif|heic|heif)$/.test(image)
    || /^\/api\/images\/[a-f0-9]{24}$/.test(image);
  if (!uploadedImagePath) {
    let imageUrl;
    try {
      imageUrl = new URL(image);
    } catch {
      return { error: "Đường dẫn ảnh cần là URL hợp lệ." };
    }
    if (!["http:", "https:"].includes(imageUrl.protocol)) {
      return { error: "Ảnh tour cần dùng đường dẫn HTTP hoặc HTTPS hợp lệ." };
    }
  }
  return { value: { name, location, tourType, description, price, image } };
}

function parseCatalogItemInput(input) {
  const id = typeof input.id === "string" ? input.id.trim() : "";
  const type = input.type;
  const name = typeof input.name === "string" ? input.name.trim() : "";
  const location = typeof input.location === "string" ? input.location.trim() : "";
  const detail = typeof input.detail === "string" ? input.detail.trim() : "";
  const emoji = typeof input.emoji === "string" ? input.emoji.trim() : "";
  const imageUrl = typeof input.imageUrl === "string" ? input.imageUrl.trim() : "";
  const imageAttribution = typeof input.imageAttribution === "string" ? input.imageAttribution.trim() : "";
  const imageSourceUrl = typeof input.imageSourceUrl === "string" ? input.imageSourceUrl.trim() : "";
  const imageLicense = typeof input.imageLicense === "string" ? input.imageLicense.trim() : "";
  const category = typeof input.category === "string" ? input.category.trim() : "";
  const code = typeof input.code === "string" ? input.code.trim().toUpperCase() : "";
  const priceVnd = typeof input.priceVnd === "number" ? input.priceVnd : typeof input.priceVnd === "string" ? Number(input.priceVnd) : NaN;
  const supportedTypes = ["hotel", "activity", "train", "bus", "cruise", "package", "transfer", "offer", "banner", "destination"];

  if (id.length < 1 || id.length > 120) return { error: "Mã nội dung cần có từ 1 đến 120 ký tự." };
  if (!supportedTypes.includes(type)) return { error: "Loại nội dung không được hỗ trợ." };
  if (name.length < 2 || name.length > 160) return { error: "Tên cần có từ 2 đến 160 ký tự." };
  if (location.length > 200 || detail.length > 500) return { error: "Vị trí hoặc mô tả vượt quá độ dài cho phép." };
  if (!Number.isInteger(priceVnd) || priceVnd < 0 || priceVnd > 1000000000000) return { error: "Giá cần là số nguyên không âm tính bằng VND." };
  if (emoji.length < 1 || emoji.length > 24) return { error: "Biểu tượng cần có từ 1 đến 24 ký tự." };
  if (category.length > 80) return { error: "Nhóm nội dung không được dài quá 80 ký tự." };
  if (type === "destination" && !/^[A-Z0-9]{3}$/.test(code)) return { error: "Điểm đến cần có mã sân bay gồm 3 ký tự." };
  if (type !== "destination" && code && !/^[A-Z0-9]{3}$/.test(code)) return { error: "Mã sân bay cần có 3 ký tự." };
  if (imageUrl.length > 2048) return { error: "Đường dẫn ảnh không được dài quá 2048 ký tự." };
  if (imageAttribution.length > 500 || imageSourceUrl.length > 2048 || imageLicense.length > 120) return { error: "Thông tin nguồn ảnh vượt quá độ dài cho phép." };
  if (imageSourceUrl && !/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/i.test(imageSourceUrl)) return { error: "Nguồn ảnh cần là trang tệp Wikimedia Commons hợp lệ." };
  if (imageUrl) {
    const uploadedImagePath = /^\/uploads\/[a-f0-9]{32}\.(?:jpg|png|webp|gif|heic|heif)$/.test(imageUrl)
      || /^\/api\/images\/[a-f0-9]{24}$/.test(imageUrl);
    if (!uploadedImagePath) {
      let parsedUrl;
      try {
        parsedUrl = new URL(imageUrl);
      } catch {
        return { error: "Đường dẫn ảnh không hợp lệ." };
      }
      if (!["http:", "https:"].includes(parsedUrl.protocol)) return { error: "Ảnh cần dùng đường dẫn HTTP hoặc HTTPS." };
    }
  }

  return {
    value: {
      id, type, name, location, detail, priceVnd, emoji, imageUrl, imageAttribution, imageSourceUrl, imageLicense, category, code,
      featured: input.featured === true,
      active: input.active !== false,
    },
  };
}

function parseVoucherInput(input) {
  const code = typeof input.code === "string" ? input.code.trim().toUpperCase() : "";
  const discountType = input.discountType;
  const discountValue = Number(input.discountValue);
  const minOrderVnd = Number(input.minOrderVnd);
  const maxDiscountVnd = Number(input.maxDiscountVnd);
  const usageLimit = Number(input.usageLimit);
  const validFrom = input.validFrom;
  const validUntil = input.validUntil;

  if (!/^[A-Z0-9][A-Z0-9_-]{2,23}$/.test(code)) return { error: "Mã voucher cần có 3–24 ký tự chữ, số, gạch ngang hoặc gạch dưới." };
  if (!["percent", "fixed"].includes(discountType)) return { error: "Chọn loại giảm giá hợp lệ." };
  if (!Number.isInteger(discountValue) || discountValue < 1 || (discountType === "percent" ? discountValue > 100 : discountValue > 1000000000)) {
    return { error: discountType === "percent" ? "Phần trăm giảm cần từ 1 đến 100." : "Số tiền giảm cần là số nguyên dương." };
  }
  if (!Number.isInteger(minOrderVnd) || minOrderVnd < 0 || !Number.isInteger(maxDiscountVnd) || maxDiscountVnd < 0) {
    return { error: "Giá trị đơn tối thiểu và mức giảm tối đa phải là số nguyên không âm." };
  }
  if (!Number.isInteger(usageLimit) || usageLimit < 0) return { error: "Giới hạn lượt dùng phải là số nguyên không âm." };
  if (!validDate(validFrom) || !validDate(validUntil) || validUntil < validFrom) return { error: "Ngày hiệu lực voucher không hợp lệ." };

  return {
    value: {
      code,
      discountType,
      discountValue,
      minOrderVnd,
      maxDiscountVnd,
      usageLimit,
      validFrom,
      validUntil,
      active: input.active === true,
    },
  };
}

function parseTravelProfileInput(input) {
  const savedItems = input.savedItems;
  const collections = input.collections;
  const serviceRequests = input.serviceRequests;
  const travellers = input.travellers;
  const preferences = input.preferences;
  if (![savedItems, collections, serviceRequests, travellers].every(Array.isArray) || !preferences || typeof preferences !== "object" || Array.isArray(preferences)) {
    return { error: "Dữ liệu hồ sơ du lịch chưa đầy đủ." };
  }
  if (savedItems.length > 100 || collections.length > 50 || serviceRequests.length > 100 || travellers.length > 30) {
    return { error: "Số lượng mục lưu vượt quá giới hạn cho phép." };
  }

  const uniqueIds = (records) => records.every((record) => record && typeof record.id === "string" && record.id.trim())
    && new Set(records.map((record) => record.id.trim())).size === records.length;
  if (![savedItems, collections, serviceRequests, travellers].every(uniqueIds)) {
    return { error: "Mỗi mục cần có mã riêng hợp lệ." };
  }

  const savedItemTypes = ["hotel", "destination", "activity", "offer", "transfer", "train", "bus", "cruise", "package"];
  const requestTypes = ["hotel", "transfer", "activity", "train", "bus", "cruise", "package"];
  const cleanText = (value, maxLength) => typeof value === "string" && value.trim().length <= maxLength ? value.trim() : null;
  const validPrice = (value) => Number.isInteger(value) && value >= 0 && value <= 1000000000000;

  const parsedSavedItems = [];
  for (const item of savedItems) {
    const id = cleanText(item.id, 180);
    const name = cleanText(item.name, 160);
    const detail = cleanText(item.detail, 300);
    const emoji = cleanText(item.emoji, 24);
    const imageUrl = item.imageUrl === undefined ? "" : cleanText(item.imageUrl, 2048);
    const imageAttribution = item.imageAttribution === undefined ? "" : cleanText(item.imageAttribution, 500);
    const imageSourceUrl = item.imageSourceUrl === undefined ? "" : cleanText(item.imageSourceUrl, 2048);
    const imageLicense = item.imageLicense === undefined ? "" : cleanText(item.imageLicense, 120);
    const route = cleanText(item.route, 1000);
    if (!id || !savedItemTypes.includes(item.type) || !name || !detail || !emoji || imageUrl === null || imageAttribution === null || imageSourceUrl === null || imageLicense === null || !route || !validPrice(item.priceVnd) || !route.startsWith("/")) {
      return { error: "Một mục đã lưu có dữ liệu không hợp lệ." };
    }
    if (imageSourceUrl && !/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/i.test(imageSourceUrl)) return { error: "Nguồn ảnh đã lưu không hợp lệ." };
    parsedSavedItems.push({ id, type: item.type, name, detail, emoji, imageUrl, imageAttribution, imageSourceUrl, imageLicense, route, priceVnd: item.priceVnd });
  }

  const parsedCollections = [];
  for (const collection of collections) {
    const id = cleanText(collection.id, 80);
    const name = cleanText(collection.name, 40);
    if (!id || !name || name.length < 2 || !Array.isArray(collection.itemIds) || collection.itemIds.length > 100 || collection.itemIds.some((itemId) => typeof itemId !== "string" || itemId.length > 180)) {
      return { error: "Một bộ sưu tập có dữ liệu không hợp lệ." };
    }
    parsedCollections.push({ id, name, itemIds: [...new Set(collection.itemIds)] });
  }

  const parsedRequests = [];
  for (const request of serviceRequests) {
    const id = cleanText(request.id, 80);
    const title = cleanText(request.title, 160);
    const detail = cleanText(request.detail, 500);
    const createdAt = new Date(request.createdAt);
    if (!id || !requestTypes.includes(request.type) || !title || !detail || !validPrice(request.priceVnd) || Number.isNaN(createdAt.getTime())) {
      return { error: "Một yêu cầu dịch vụ có dữ liệu không hợp lệ." };
    }
    parsedRequests.push({ id, type: request.type, title, detail, priceVnd: request.priceVnd, createdAt });
  }

  const parsedTravellers = [];
  for (const traveller of travellers) {
    const id = cleanText(traveller.id, 80);
    const name = cleanText(traveller.name, 100);
    const email = cleanText(traveller.email || "", 160);
    const phone = cleanText(traveller.phone || "", 10);
    if (!id || !name || name.length < 2 || email === null || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) || phone === null || (phone && !/^0\d{9}$/.test(phone))) {
      return { error: "Thông tin một hành khách chưa hợp lệ." };
    }
    parsedTravellers.push({ id, name, email, phone });
  }

  if (typeof preferences.bookingUpdates !== "boolean" || typeof preferences.promotions !== "boolean" || !["vi", "en"].includes(preferences.language)) {
    return { error: "Cài đặt tài khoản chưa hợp lệ." };
  }

  return {
    value: {
      savedItems: parsedSavedItems,
      collections: parsedCollections,
      serviceRequests: parsedRequests,
      travellers: parsedTravellers,
      preferences: {
        bookingUpdates: preferences.bookingUpdates,
        promotions: preferences.promotions,
        language: preferences.language,
      },
    },
  };
}

function parseReviewContent(input) {
  const rating = input.rating;
  const comment = typeof input.comment === "string" ? input.comment.trim() : "";
  const anonymous = input.anonymous === undefined ? false : input.anonymous;
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { error: "Đánh giá cần từ 1 đến 5 sao." };
  if (comment.length < 3 || comment.length > 1200) return { error: "Bình luận cần có từ 3 đến 1.200 ký tự." };
  if (typeof anonymous !== "boolean") return { error: "Tùy chọn ẩn danh không hợp lệ." };
  return { value: { rating, comment, anonymous } };
}

function parseNewReviewInput(input) {
  const serviceId = typeof input.serviceId === "string" ? input.serviceId.trim() : "";
  const serviceTypes = ["hotel", "transfer", "activity", "train", "bus", "cruise", "package", "tour"];
  if (!serviceId || serviceId.length > 180 || !serviceTypes.includes(input.serviceType)) {
    return { error: "Dịch vụ cần đánh giá không hợp lệ." };
  }
  const content = parseReviewContent(input);
  if (content.error) return content;
  return { value: { serviceId, serviceType: input.serviceType, ...content.value } };
}

function publicReview(review) {
  return {
    id: String(review._id),
    serviceId: review.serviceId,
    serviceType: review.serviceType,
    customerName: review.anonymous ? "Ẩn danh" : review.customerName,
    anonymous: review.anonymous === true,
    rating: review.rating,
    comment: review.comment,
    createdAt: review.createdAt,
    updatedAt: review.updatedAt,
  };
}

function voucherError(voucher, subtotalVnd, today) {
  if (!voucher || !voucher.active) return "Voucher không tồn tại hoặc đã bị tắt.";
  if (today < voucher.validFrom || today > voucher.validUntil) return "Voucher chưa đến ngày hiệu lực hoặc đã hết hạn.";
  if (voucher.usageLimit > 0 && voucher.usedCount >= voucher.usageLimit) return "Voucher đã hết lượt sử dụng.";
  if (subtotalVnd < voucher.minOrderVnd) return `Đơn hàng cần tối thiểu ${voucher.minOrderVnd.toLocaleString("vi-VN")} ₫ để dùng voucher.`;
  return "";
}

function voucherDiscount(voucher, subtotalVnd) {
  const rawDiscount = voucher.discountType === "percent"
    ? Math.floor(subtotalVnd * voucher.discountValue / 100)
    : voucher.discountValue;
  const cappedDiscount = voucher.maxDiscountVnd > 0 ? Math.min(rawDiscount, voucher.maxDiscountVnd) : rawDiscount;
  return Math.min(subtotalVnd, cappedDiscount);
}

app.get("/api/health", (_req, res) => res.json({ ok: true, service: "may-travel-api" }));

app.get("/api/images/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return sendError(res, 400, "Mã ảnh không hợp lệ.");
    const imageId = new mongoose.mongo.ObjectId(req.params.id);
    const image = await getImageBucket().find({ _id: imageId }).next();
    if (!image) return sendError(res, 404, "Không tìm thấy ảnh.");
    res.set("Content-Type", image.metadata?.contentType || "application/octet-stream");
    res.set("Cache-Control", "public, max-age=31536000, immutable");
    getImageBucket().openDownloadStream(imageId).on("error", next).pipe(res);
  } catch (error) {
    next(error);
  }
});

app.get("/api/tours", async (_req, res, next) => {
  try {
    const tours = await Tour.find().sort({ createdAt: -1 }).limit(100).lean();
    res.json({ tours });
  } catch (error) {
    next(error);
  }
});

app.get("/api/tours/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return sendError(res, 400, "Mã tour không hợp lệ.");
    const tour = await Tour.findById(req.params.id).lean();
    if (!tour) return sendError(res, 404, "Không tìm thấy tour.");
    res.json({ tour });
  } catch (error) {
    next(error);
  }
});

app.post("/api/tour-bookings", requireAuth, requireJsonObject, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.body.tourId)) return sendError(res, 400, "Mã tour không hợp lệ.");
    const tour = await Tour.findById(req.body.tourId).lean();
    if (!tour) return sendError(res, 404, "Không tìm thấy tour.");

    const travelDate = req.body.travelDate;
    const guestCount = Number(req.body.guestCount);
    const contactName = typeof req.body.contactName === "string" ? req.body.contactName.trim() : "";
    const contactEmail = typeof req.body.contactEmail === "string" ? req.body.contactEmail.trim().toLowerCase() : "";
    const contactPhone = typeof req.body.contactPhone === "string" ? req.body.contactPhone.trim() : "";
    if (!validDate(travelDate) || travelDate < todayInVietnam()) return sendError(res, 400, "Ngày khởi hành không hợp lệ hoặc đã qua.");
    if (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > 10000) return sendError(res, 400, "Số khách cần từ 1 đến 10.000.");
    if (contactName.length < 2 || contactName.length > 80) return sendError(res, 400, "Họ tên cần từ 2 đến 80 ký tự.");
    if (contactEmail.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) return sendError(res, 400, "Email liên hệ chưa hợp lệ.");
    if (!/^0\d{9}$/.test(contactPhone)) return sendError(res, 400, "Số điện thoại cần có 10 chữ số và bắt đầu bằng 0.");
    const totalVnd = tour.price * guestCount;
    if (!Number.isSafeInteger(totalVnd)) return sendError(res, 400, "Tổng giá tour vượt quá giới hạn tính toán an toàn.");

    const booking = await TourBooking.create({
      customerId: req.user._id,
      bookingCode: "MTT" + crypto.randomBytes(4).toString("hex").toUpperCase(),
      tourId: tour._id,
      tourName: tour.name,
      location: tour.location,
      tourType: tour.tourType,
      travelDate,
      guestCount,
      contactName,
      contactEmail,
      contactPhone,
      pricePerGuestVnd: tour.price,
      totalVnd,
      status: "pending_approval",
    });
    res.status(201).json({ booking, demo: true });
  } catch (error) {
    next(error);
  }
});

app.get("/api/tour-bookings", requireAuth, async (req, res, next) => {
  try {
    const bookings = await TourBooking.find({ customerId: req.user._id }).sort({ createdAt: -1 }).limit(100).lean();
    res.json({ bookings, demo: true });
  } catch (error) {
    next(error);
  }
});

app.get("/api/tour-bookings/:bookingId", requireAuth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.bookingId)) return sendError(res, 400, "Mã đặt tour không hợp lệ.");
    const booking = await TourBooking.findOne({ _id: req.params.bookingId, customerId: req.user._id }).lean();
    if (!booking) return sendError(res, 404, "Không tìm thấy đơn tour trong tài khoản.");
    res.json({ booking, demo: true });
  } catch (error) {
    next(error);
  }
});

app.post("/api/tours", requireAuth, requireAdmin, requireJsonObject, async (req, res, next) => {
  try {
    const parsed = parseTourInput(req.body);
    if (parsed.error) return sendError(res, 400, parsed.error);
    const tour = await Tour.create(parsed.value);
    res.status(201).json({ tour });
  } catch (error) {
    next(error);
  }
});

app.put("/api/tours/:id", requireAuth, requireAdmin, requireJsonObject, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return sendError(res, 400, "Mã tour không hợp lệ.");
    const parsed = parseTourInput(req.body);
    if (parsed.error) return sendError(res, 400, parsed.error);
    const tour = await Tour.findByIdAndUpdate(req.params.id, parsed.value, { new: true, runValidators: true });
    if (!tour) return sendError(res, 404, "Không tìm thấy tour cần sửa.");
    res.json({ tour });
  } catch (error) {
    next(error);
  }
});

app.delete("/api/tours/:id", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return sendError(res, 400, "Mã tour không hợp lệ.");
    const tour = await Tour.findByIdAndDelete(req.params.id);
    if (!tour) return sendError(res, 404, "Không tìm thấy tour cần xóa.");
    res.json({ message: "Đã xóa tour.", id: String(tour._id) });
  } catch (error) {
    next(error);
  }
});

app.post("/api/account/avatar", requireAuth, (req, res, next) => {
  imageUpload.single("image")(req, res, (error) => {
    if (error instanceof multer.MulterError) {
      if (error.code === "LIMIT_FILE_SIZE") return sendError(res, 413, "Ảnh đại diện không được vượt quá 10 MB.");
      return sendError(res, 400, "Không thể nhận ảnh đại diện đã chọn.");
    }
    if (error?.code === "UNSUPPORTED_IMAGE_TYPE") return sendError(res, 400, error.message);
    if (error) return next(error);
    if (!req.file) return sendError(res, 400, "Vui lòng chọn ảnh đại diện để tải lên.");
    const filename = `${crypto.randomBytes(16).toString("hex")}${IMAGE_EXTENSIONS[req.file.mimetype]}`;
    void storeImageBuffer(req.file.buffer, req.file.mimetype, filename)
      .then(async (imagePath) => {
        req.user.avatarImageId = imagePath.slice("/api/images/".length);
        await req.user.save();
        res.status(201).json({ user: publicUser(req.user) });
      })
      .catch(next);
  });
});

app.post("/api/admin/images", requireAuth, requireAdmin, (req, res, next) => {
  imageUpload.single("image")(req, res, (error) => {
    if (error instanceof multer.MulterError) {
      if (error.code === "LIMIT_FILE_SIZE") return sendError(res, 413, "Ảnh vượt quá dung lượng 10 MB.");
      return sendError(res, 400, "Không thể nhận ảnh đã chọn.");
    }
    if (error?.code === "UNSUPPORTED_IMAGE_TYPE") return sendError(res, 400, error.message);
    if (error) return next(error);
    if (!req.file) return sendError(res, 400, "Vui lòng chọn ảnh để tải lên.");
    const filename = `${crypto.randomBytes(16).toString("hex")}${IMAGE_EXTENSIONS[req.file.mimetype]}`;
    void storeImageBuffer(req.file.buffer, req.file.mimetype, filename)
      .then((imagePath) => res.status(201).json({ path: imagePath }))
      .catch(next);
  });
});

app.get("/api/catalog-items", async (req, res, next) => {
  try {
    const filter = { active: true };
    if (typeof req.query.type === "string" && req.query.type) filter.type = req.query.type;
    const items = await CatalogItem.find(filter).sort({ createdAt: -1 }).limit(500).lean();
    res.json({ items });
  } catch (error) {
    next(error);
  }
});

app.get("/api/admin/catalog-items", requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const items = await CatalogItem.find().sort({ type: 1, createdAt: -1 }).limit(1000).lean();
    res.json({ items });
  } catch (error) {
    next(error);
  }
});

app.post("/api/admin/catalog-items", requireAuth, requireAdmin, requireJsonObject, async (req, res, next) => {
  try {
    const parsed = parseCatalogItemInput(req.body);
    if (parsed.error) return sendError(res, 400, parsed.error);
    const item = await CatalogItem.create(parsed.value);
    res.status(201).json({ item });
  } catch (error) {
    if (error.code === 11000) return sendError(res, 409, "Mã nội dung đã tồn tại.");
    next(error);
  }
});

app.put("/api/admin/catalog-items/:id", requireAuth, requireAdmin, requireJsonObject, async (req, res, next) => {
  try {
    const parsed = parseCatalogItemInput({ ...req.body, id: req.params.id });
    if (parsed.error) return sendError(res, 400, parsed.error);
    const item = await CatalogItem.findOneAndUpdate({ id: req.params.id }, parsed.value, { new: true, runValidators: true });
    if (!item) return sendError(res, 404, "Không tìm thấy nội dung cần sửa.");
    res.json({ item });
  } catch (error) {
    next(error);
  }
});

app.delete("/api/admin/catalog-items/:id", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const item = await CatalogItem.findOneAndDelete({ id: req.params.id });
    if (!item) return sendError(res, 404, "Không tìm thấy nội dung cần xóa.");
    res.json({ id: item.id, message: "Đã xóa nội dung." });
  } catch (error) {
    next(error);
  }
});

app.post("/api/auth/register", requireJsonObject, async (req, res, next) => {
  try {
    const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
    const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body.password === "string" ? req.body.password : "";
    const phone = typeof req.body.phone === "string" ? req.body.phone.trim() : "";

    if (name.length < 2 || name.length > 80) return sendError(res, 400, "Tên cần có từ 2 đến 80 ký tự.");
    if (email.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return sendError(res, 400, "Email không hợp lệ hoặc vượt quá 160 ký tự.");
    if (password.length < 8 || Buffer.byteLength(password, "utf8") > 128) return sendError(res, 400, "Mật khẩu cần có ít nhất 8 ký tự và tối đa 128 byte.");
    if (phone && !/^0\d{9}$/.test(phone)) return sendError(res, 400, "Số điện thoại cần có 10 chữ số và bắt đầu bằng 0, ví dụ 0937881148.");

    const salt = crypto.randomBytes(16);
    const passwordHash = await passwordDigest(password, salt);
    const user = await User.create({ name, email, phone, passwordSalt: salt.toString("hex"), passwordHash: passwordHash.toString("hex") });
    const token = await issueSession(user);
    res.status(201).json({ token, user: publicUser(user) });
  } catch (error) {
    if (error.code === 11000) return sendError(res, 409, "Email này đã được đăng ký.");
    next(error);
  }
});

app.post("/api/auth/login", requireJsonObject, async (req, res, next) => {
  try {
    const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body.password === "string" ? req.body.password : "";
    const user = await User.findOne({ email }).select("+passwordSalt +passwordHash");
    if (!user) return sendError(res, 401, "Email hoặc mật khẩu không đúng.");

    const candidate = await passwordDigest(password, Buffer.from(user.passwordSalt, "hex"));
    if (!safeEqual(candidate, Buffer.from(user.passwordHash, "hex"))) return sendError(res, 401, "Email hoặc mật khẩu không đúng.");
    const token = await issueSession(user);
    res.json({ token, user: publicUser(user) });
  } catch (error) {
    next(error);
  }
});

app.get("/api/auth/me", requireAuth, (req, res) => res.json({ user: publicUser(req.user) }));

app.post("/api/auth/logout", requireAuth, async (req, res, next) => {
  try {
    await Session.deleteOne({ tokenHash: req.sessionTokenHash });
    res.sendStatus(204);
  } catch (error) {
    next(error);
  }
});

function parseFlightInput(input) {
  const fields = ["id", "airline", "airlineCode", "from", "fromCode", "to", "toCode", "departure", "arrival", "duration", "stops", "baggage", "fare", "color"];
  const value = {};
  for (const key of fields) {
    value[key] = typeof input[key] === "string" ? input[key].trim() : "";
    if (!value[key]) return { error: `Trường ${key} không được để trống.` };
  }
  value.id = value.id.toLowerCase();
  value.fromCode = value.fromCode.toUpperCase(); value.toCode = value.toCode.toUpperCase();
  value.airlineCode = value.airlineCode.toUpperCase();
  value.priceVnd = Number(input.priceVnd); value.seatsLeft = Number(input.seatsLeft);
  value.highlighted = typeof input.highlighted === "string" ? input.highlighted.trim() : "";
  if (!/^\d{2}:\d{2}$/.test(value.departure) || !/^\d{2}:\d{2}$/.test(value.arrival)) return { error: "Giờ bay cần theo định dạng HH:mm." };
  if (!Number.isInteger(value.priceVnd) || value.priceVnd < 0 || !Number.isInteger(value.seatsLeft) || value.seatsLeft < 0) return { error: "Giá vé và số ghế cần là số nguyên không âm." };
  return { value };
}

app.get("/api/flights", async (req, res, next) => {
 try {
  const from = String(req.query.fromCode || req.query.from || "").toUpperCase();
  const to = String(req.query.toCode || req.query.to || "").toUpperCase();
  let flights = await Flight.find().sort({ createdAt: 1 }).lean();
  if (from) flights = flights.filter((flight) => flight.fromCode === from);
  if (to) flights = flights.filter((flight) => flight.toCode === to);
  if (from && to && flights.length === 0) {
    const generatedFlights = makeSampleFlights(from, to);
    if (generatedFlights.length) {
      await Flight.bulkWrite(generatedFlights.map((flight) => ({
        updateOne: { filter: { id: flight.id }, update: { $setOnInsert: flight }, upsert: true },
      })));
      flights = await Flight.find({ fromCode: from, toCode: to }).sort({ createdAt: 1 }).lean();
    }
  }

  const sort = String(req.query.sort || "recommended");
  if (sort === "price_asc") flights = [...flights].sort((a, b) => a.priceVnd - b.priceVnd);
  if (sort === "departure_asc") flights = [...flights].sort((a, b) => a.departure.localeCompare(b.departure));
  res.json({ flights, demo: true });
 } catch (error) { next(error); }
});

app.get("/api/flights/:id", async (req, res, next) => {
 try { const flight = await Flight.findOne({ id: req.params.id }).lean(); if (!flight) return sendError(res, 404, "Không tìm thấy chuyến bay."); res.json({ flight }); }
 catch (error) { next(error); }
});
app.post("/api/flights", requireAuth, requireAdmin, requireJsonObject, async (req, res, next) => {
 try { const parsed = parseFlightInput(req.body); if (parsed.error) return sendError(res, 400, parsed.error); const flight = await Flight.create(parsed.value); res.status(201).json({ flight }); }
 catch (error) { if (error.code === 11000) return sendError(res, 409, "Mã chuyến bay đã tồn tại."); next(error); }
});
app.put("/api/flights/:id", requireAuth, requireAdmin, requireJsonObject, async (req, res, next) => {
 try { const parsed = parseFlightInput({ ...req.body, id: req.params.id }); if (parsed.error) return sendError(res, 400, parsed.error); const flight = await Flight.findOneAndUpdate({ id: req.params.id }, parsed.value, { new: true, runValidators: true }); if (!flight) return sendError(res, 404, "Không tìm thấy chuyến bay."); res.json({ flight }); }
 catch (error) { next(error); }
});
app.delete("/api/flights/:id", requireAuth, requireAdmin, async (req, res, next) => {
 try { const flight = await Flight.findOneAndDelete({ id: req.params.id }); if (!flight) return sendError(res, 404, "Không tìm thấy chuyến bay."); res.json({ id: flight.id, message: "Đã xóa chuyến bay." }); }
 catch (error) { next(error); }
});

app.get("/api/admin/bookings", requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const bookings = await TicketBooking.find()
      .sort({ createdAt: -1 })
      .limit(500)
      .populate("customerId", "name email")
      .lean();
    res.json({
      bookings: bookings.map(({ customerId, ...booking }) => ({
        ...booking,
        customerName: customerId?.name || "Tài khoản không còn tồn tại",
        customerEmail: customerId?.email || "",
      })),
    });
  } catch (error) {
    next(error);
  }
});

app.get("/api/admin/tour-bookings", requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const bookings = await TourBooking.find()
      .sort({ createdAt: -1 })
      .limit(500)
      .populate("customerId", "name email")
      .lean();
    res.json({
      bookings: bookings.map(({ customerId, ...booking }) => ({
        ...booking,
        customerName: customerId?.name || "Tài khoản không còn tồn tại",
        customerEmail: customerId?.email || "",
      })),
    });
  } catch (error) {
    next(error);
  }
});

app.patch("/api/admin/tour-bookings/:bookingId/status", requireAuth, requireAdmin, requireJsonObject, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.bookingId)) return sendError(res, 400, "Mã đặt tour không hợp lệ.");
    if (!["pending_approval", "approved", "cancelled"].includes(req.body.status)) return sendError(res, 400, "Trạng thái đặt tour không hợp lệ.");
    const allowedCurrentStatuses = {
      pending_approval: ["cancelled"],
      approved: ["pending_approval"],
      cancelled: ["pending_approval", "approved"],
    };
    const booking = await TourBooking.findOneAndUpdate(
      { _id: req.params.bookingId, status: { $in: allowedCurrentStatuses[req.body.status] } },
      { status: req.body.status },
      { returnDocument: "after", runValidators: true },
    );
    if (!booking) {
      const exists = await TourBooking.exists({ _id: req.params.bookingId });
      if (!exists) return sendError(res, 404, "Không tìm thấy đơn đặt tour.");
      return sendError(res, 409, "Trạng thái đặt tour vừa thay đổi. Hãy tải lại danh sách.");
    }
    res.json({ booking });
  } catch (error) {
    next(error);
  }
});

app.patch("/api/admin/bookings/:bookingId/status", requireAuth, requireAdmin, requireJsonObject, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.bookingId)) return sendError(res, 400, "Mã đặt chỗ không hợp lệ.");
    if (!["pending_approval", "approved", "cancelled"].includes(req.body.status)) return sendError(res, 400, "Trạng thái đặt chỗ không hợp lệ.");
    const allowedCurrentStatuses = {
      pending_approval: ["cancelled"],
      approved: ["pending_approval", "demo_only"],
      cancelled: ["pending_approval", "demo_only", "approved"],
    };
    const booking = await TicketBooking.findOneAndUpdate(
      { _id: req.params.bookingId, status: { $in: allowedCurrentStatuses[req.body.status] } },
      { status: req.body.status },
      { new: true, runValidators: true },
    );
    if (!booking) {
      const exists = await TicketBooking.exists({ _id: req.params.bookingId });
      if (!exists) return sendError(res, 404, "Không tìm thấy đặt chỗ.");
      return sendError(res, 409, "Trạng thái đặt chỗ vừa thay đổi. Hãy tải lại danh sách.");
    }
    res.json({ booking });
  } catch (error) {
    next(error);
  }
});

app.get("/api/admin/vouchers", requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const vouchers = await Voucher.find().sort({ createdAt: -1 }).limit(500).lean();
    res.json({ vouchers });
  } catch (error) {
    next(error);
  }
});

app.post("/api/admin/vouchers", requireAuth, requireAdmin, requireJsonObject, async (req, res, next) => {
  try {
    const parsed = parseVoucherInput(req.body);
    if (parsed.error) return sendError(res, 400, parsed.error);
    const voucher = await Voucher.create(parsed.value);
    res.status(201).json({ voucher });
  } catch (error) {
    if (error.code === 11000) return sendError(res, 409, "Mã voucher đã tồn tại.");
    next(error);
  }
});

app.put("/api/admin/vouchers/:voucherId", requireAuth, requireAdmin, requireJsonObject, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.voucherId)) return sendError(res, 400, "Mã voucher không hợp lệ.");
    const parsed = parseVoucherInput(req.body);
    if (parsed.error) return sendError(res, 400, parsed.error);
    const voucher = await Voucher.findByIdAndUpdate(req.params.voucherId, parsed.value, { new: true, runValidators: true });
    if (!voucher) return sendError(res, 404, "Không tìm thấy voucher.");
    res.json({ voucher });
  } catch (error) {
    if (error.code === 11000) return sendError(res, 409, "Mã voucher đã tồn tại.");
    next(error);
  }
});

app.post("/api/vouchers/validate", requireJsonObject, async (req, res, next) => {
  try {
    const code = typeof req.body.code === "string" ? req.body.code.trim().toUpperCase() : "";
    const subtotalVnd = Number(req.body.subtotalVnd);
    if (!/^[A-Z0-9][A-Z0-9_-]{2,23}$/.test(code)) return sendError(res, 400, "Nhập mã voucher hợp lệ.");
    if (!Number.isInteger(subtotalVnd) || subtotalVnd < 0) return sendError(res, 400, "Tổng tiền đơn hàng không hợp lệ.");

    const voucher = await Voucher.findOne({ code }).lean();
    const error = voucherError(voucher, subtotalVnd, todayInVietnam());
    if (error) return sendError(res, 400, error);
    const discountVnd = voucherDiscount(voucher, subtotalVnd);
    res.json({
      code: voucher.code,
      discountType: voucher.discountType,
      discountValue: voucher.discountValue,
      discountVnd,
      totalAfterDiscount: subtotalVnd - discountVnd,
    });
  } catch (error) {
    next(error);
  }
});

app.get("/api/reviews", async (req, res, next) => {
  try {
    const serviceId = typeof req.query.serviceId === "string" ? req.query.serviceId.trim() : "";
    if (!serviceId || serviceId.length > 180) return sendError(res, 400, "Mã dịch vụ cần xem đánh giá không hợp lệ.");
    const [reviews, summaries] = await Promise.all([
      Review.find({ serviceId }).sort({ createdAt: -1 }).limit(100).lean(),
      Review.aggregate([
        { $match: { serviceId } },
        { $group: { _id: null, count: { $sum: 1 }, average: { $avg: "$rating" } } },
      ]),
    ]);
    const summary = summaries[0];
    res.json({
      reviews: reviews.map(publicReview),
      summary: summary ? { count: summary.count, average: Math.round(summary.average * 10) / 10 } : { count: 0, average: 0 },
    });
  } catch (error) {
    next(error);
  }
});

app.get("/api/reviews/summaries", async (req, res, next) => {
  try {
    const rawServiceIds = typeof req.query.serviceIds === "string" ? req.query.serviceIds : "";
    const serviceIds = [...new Set(rawServiceIds.split(",").map((id) => id.trim()).filter(Boolean))];
    if (!serviceIds.length || serviceIds.length > 50 || serviceIds.some((id) => id.length > 180)) {
      return sendError(res, 400, "Danh sách dịch vụ cần xem điểm đánh giá không hợp lệ.");
    }
    const summaries = await Review.aggregate([
      { $match: { serviceId: { $in: serviceIds } } },
      { $group: { _id: "$serviceId", count: { $sum: 1 }, average: { $avg: "$rating" } } },
    ]);
    const summaryMap = Object.fromEntries(serviceIds.map((id) => [id, { count: 0, average: 0 }]));
    for (const summary of summaries) {
      summaryMap[summary._id] = { count: summary.count, average: Math.round(summary.average * 10) / 10 };
    }
    res.json({ summaries: summaryMap });
  } catch (error) {
    next(error);
  }
});

app.get("/api/reviews/mine", requireAuth, async (req, res, next) => {
  try {
    const serviceId = typeof req.query.serviceId === "string" ? req.query.serviceId.trim() : "";
    if (!serviceId || serviceId.length > 180) return sendError(res, 400, "Mã dịch vụ cần xem đánh giá không hợp lệ.");
    const review = await Review.findOne({ serviceId, customerId: req.user._id }).lean();
    res.json({ review: review ? publicReview(review) : null });
  } catch (error) {
    next(error);
  }
});

app.post("/api/reviews", requireAuth, requireJsonObject, async (req, res, next) => {
  try {
    const parsed = parseNewReviewInput(req.body);
    if (parsed.error) return sendError(res, 400, parsed.error);
    const review = await Review.create({
      ...parsed.value,
      customerId: req.user._id,
      customerName: req.user.name,
    });
    res.status(201).json({ review: publicReview(review) });
  } catch (error) {
    if (error.code === 11000) return sendError(res, 409, "Bạn đã đánh giá dịch vụ này. Hãy cập nhật đánh giá hiện có.");
    next(error);
  }
});

app.put("/api/reviews/:reviewId", requireAuth, requireJsonObject, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.reviewId)) return sendError(res, 400, "Mã đánh giá không hợp lệ.");
    const parsed = parseReviewContent(req.body);
    if (parsed.error) return sendError(res, 400, parsed.error);
    const review = await Review.findOneAndUpdate(
      { _id: req.params.reviewId, customerId: req.user._id },
      { $set: parsed.value },
      { new: true, runValidators: true },
    ).lean();
    if (!review) return sendError(res, 404, "Không tìm thấy đánh giá của bạn.");
    res.json({ review: publicReview(review) });
  } catch (error) {
    next(error);
  }
});

app.delete("/api/reviews/:reviewId", requireAuth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.reviewId)) return sendError(res, 400, "Mã đánh giá không hợp lệ.");
    const review = await Review.findOneAndDelete({ _id: req.params.reviewId, customerId: req.user._id });
    if (!review) return sendError(res, 404, "Không tìm thấy đánh giá của bạn.");
    res.json({ message: "Đã xóa đánh giá." });
  } catch (error) {
    next(error);
  }
});

app.get("/api/account/travel-data", requireAuth, async (req, res, next) => {
  try {
    const profile = await TravelProfile.findOne({ customerId: req.user._id }).lean();
    res.json({
      profile: profile ? {
        savedItems: profile.savedItems || [],
        collections: profile.collections || [],
        serviceRequests: profile.serviceRequests || [],
        travellers: profile.travellers || [],
        preferences: profile.preferences || { bookingUpdates: true, promotions: false, language: "vi" },
      } : null,
    });
  } catch (error) {
    next(error);
  }
});

app.put("/api/account/travel-data", requireAuth, requireJsonObject, async (req, res, next) => {
  try {
    const parsed = parseTravelProfileInput(req.body);
    if (parsed.error) return sendError(res, 400, parsed.error);
    const profile = await TravelProfile.findOneAndUpdate(
      { customerId: req.user._id },
      { $set: parsed.value, $setOnInsert: { customerId: req.user._id } },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
    ).lean();
    res.json({
      profile: {
        savedItems: profile.savedItems || [],
        collections: profile.collections || [],
        serviceRequests: profile.serviceRequests || [],
        travellers: profile.travellers || [],
        preferences: profile.preferences || { bookingUpdates: true, promotions: false, language: "vi" },
      },
    });
  } catch (error) {
    next(error);
  }
});

app.post("/api/bookings", requireAuth, requireJsonObject, async (req, res, next) => {
  let claimedVoucherId = null;
  try {
    const flight = await Flight.findOne({ id: req.body.flightId }).lean() || DEMO_FLIGHTS.find((item) => item.id === req.body.flightId) || sampleFlightForId(req.body.flightId);
    const returnFlightId = typeof req.body.returnFlightId === "string" ? req.body.returnFlightId : "";
    const returnFlight = returnFlightId ? await Flight.findOne({ id: returnFlightId }).lean() || DEMO_FLIGHTS.find((item) => item.id === returnFlightId) || sampleFlightForId(returnFlightId) : null;
    const passengerCount = Number(req.body.passengerCount);
    const passengerNames = Array.isArray(req.body.passengerNames) ? req.body.passengerNames.map((name) => typeof name === "string" ? name.trim() : "") : [];
    const passengerEmail = typeof req.body.passengerEmail === "string" ? req.body.passengerEmail.trim().toLowerCase() : "";
    const passengerPhone = typeof req.body.passengerPhone === "string" ? req.body.passengerPhone.trim() : "";
    const travelDate = req.body.travelDate;
    const returnDate = req.body.returnDate || "";

    if (!flight) return sendError(res, 400, "Không tìm thấy chuyến bay mẫu.");
    if (returnFlightId && (!returnFlight || returnFlight.fromCode !== flight.toCode || returnFlight.toCode !== flight.fromCode)) {
      return sendError(res, 400, "Chuyến bay về không khớp với hành trình.");
    }
    if (!Number.isInteger(passengerCount) || passengerCount < 1 || passengerCount > 9 || passengerNames.length !== passengerCount || passengerNames.some((name) => name.length < 2 || name.length > 100)) {
      return sendError(res, 400, "Kiểm tra lại tên và số lượng hành khách.");
    }
    if (passengerEmail.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(passengerEmail) || !/^0\d{9}$/.test(passengerPhone)) {
      return sendError(res, 400, "Email chưa hợp lệ hoặc số điện thoại cần có 10 chữ số và bắt đầu bằng 0.");
    }
    if (!validDate(travelDate) || travelDate < todayInVietnam() || (returnFlight && (!validDate(returnDate) || returnDate < travelDate))) {
      return sendError(res, 400, "Ngày bay không hợp lệ.");
    }
    if (!["Phổ thông", "Thương gia"].includes(req.body.cabin) || !["card", "transfer"].includes(req.body.paymentMethod)) {
      return sendError(res, 400, "Hạng vé hoặc phương thức thanh toán không hợp lệ.");
    }

    const cabinFactor = req.body.cabin === "Thương gia" ? 1.8 : 1;
    const baseFare = (flight.priceVnd + (returnFlight ? returnFlight.priceVnd : 0)) * passengerCount * cabinFactor;
    const baseTotalVnd = Math.round(baseFare) + passengerCount * 25000;
    const voucherCode = typeof req.body.voucherCode === "string" ? req.body.voucherCode.trim().toUpperCase() : "";
    if (req.body.voucherCode != null && typeof req.body.voucherCode !== "string") return sendError(res, 400, "Mã voucher không hợp lệ.");
    let discountVnd = 0;
    if (voucherCode) {
      const voucher = await Voucher.findOne({ code: voucherCode });
      const validationError = voucherError(voucher, baseTotalVnd, todayInVietnam());
      if (validationError) return sendError(res, 400, validationError);
      const claimFilter = {
        _id: voucher._id,
        active: true,
        validFrom: { $lte: todayInVietnam() },
        validUntil: { $gte: todayInVietnam() },
      };
      if (voucher.usageLimit > 0) claimFilter.usedCount = { $lt: voucher.usageLimit };
      const claimedVoucher = await Voucher.findOneAndUpdate(claimFilter, { $inc: { usedCount: 1 } }, { new: true });
      if (!claimedVoucher) return sendError(res, 409, "Voucher vừa hết lượt sử dụng hoặc không còn hiệu lực.");
      claimedVoucherId = claimedVoucher._id;
      const claimedError = voucherError(claimedVoucher, baseTotalVnd, todayInVietnam());
      if (claimedError) {
        await Voucher.updateOne({ _id: claimedVoucherId }, { $inc: { usedCount: -1 } });
        claimedVoucherId = null;
        return sendError(res, 409, claimedError);
      }
      discountVnd = voucherDiscount(claimedVoucher, baseTotalVnd);
    }
    const totalVnd = baseTotalVnd - discountVnd;
    const bookingCode = "MT" + crypto.randomBytes(4).toString("hex").toUpperCase();
    const booking = await TicketBooking.create({
      customerId: req.user._id,
      bookingCode,
      flight,
      returnFlight,
      travelDate,
      returnDate: returnFlight ? returnDate : "",
      passengerCount,
      passengerNames,
      cabin: req.body.cabin,
      passengerEmail,
      passengerPhone,
      paymentMethod: req.body.paymentMethod,
      baseTotalVnd,
      discountVnd,
      voucherCode,
      totalVnd,
      status: "pending_approval",
    });
    claimedVoucherId = null;
    res.status(201).json({ booking, demo: true });
  } catch (error) {
    if (claimedVoucherId) {
      try {
        await Voucher.updateOne({ _id: claimedVoucherId }, { $inc: { usedCount: -1 } });
      } catch (rollbackError) {
        console.error("Không thể hoàn lại lượt dùng voucher:", rollbackError);
      }
    }
    next(error);
  }
});

app.get("/api/bookings", requireAuth, async (req, res, next) => {
  try {
    const bookings = await TicketBooking.find({ customerId: req.user._id }).sort({ createdAt: -1 }).limit(100).lean();
    res.json({ bookings, demo: true });
  } catch (error) {
    next(error);
  }
});

app.get("/api/bookings/:bookingId", requireAuth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.bookingId)) return sendError(res, 400, "Mã đặt chỗ không hợp lệ.");
    const booking = await TicketBooking.findOne({ _id: req.params.bookingId, customerId: req.user._id }).lean();
    if (!booking) return sendError(res, 404, "Không tìm thấy đặt chỗ trong tài khoản.");
    res.json({ booking, demo: true });
  } catch (error) {
    next(error);
  }
});

app.put("/api/bookings/:bookingId", requireAuth, requireJsonObject, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.bookingId)) return sendError(res, 400, "Mã đặt chỗ không hợp lệ.");
    const passengerNames = Array.isArray(req.body.passengerNames) ? req.body.passengerNames.map((name) => typeof name === "string" ? name.trim() : "") : [];
    const passengerEmail = typeof req.body.passengerEmail === "string" ? req.body.passengerEmail.trim().toLowerCase() : "";
    const passengerPhone = typeof req.body.passengerPhone === "string" ? req.body.passengerPhone.trim() : "";
    const travelDate = req.body.travelDate;
    const returnDate = req.body.returnDate || "";
    if (passengerNames.length < 1 || passengerNames.length > 9 || passengerNames.some((name) => name.length < 2 || name.length > 100)) return sendError(res, 400, "Kiểm tra lại tên hành khách.");
    if (passengerEmail.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(passengerEmail) || !/^0\d{9}$/.test(passengerPhone)) return sendError(res, 400, "Email chưa hợp lệ hoặc số điện thoại cần có 10 chữ số và bắt đầu bằng 0.");
    const current = await TicketBooking.findOne({ _id: req.params.bookingId, customerId: req.user._id });
    if (!current) return sendError(res, 404, "Không tìm thấy đặt chỗ trong tài khoản.");
    if (passengerNames.length !== current.passengerCount || !validDate(travelDate) || travelDate < todayInVietnam() || (current.returnFlight && (!validDate(returnDate) || returnDate < travelDate))) return sendError(res, 400, "Ngày bay hoặc số hành khách không hợp lệ.");
    current.passengerNames = passengerNames; current.passengerEmail = passengerEmail; current.passengerPhone = passengerPhone;
    current.travelDate = travelDate; current.returnDate = current.returnFlight ? returnDate : "";
    await current.save();
    res.json({ booking: current.toObject(), demo: true });
  } catch (error) { next(error); }
});

app.delete("/api/bookings/:bookingId", requireAuth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.bookingId)) return sendError(res, 400, "Mã đặt chỗ không hợp lệ.");
    const booking = await TicketBooking.findOneAndDelete({ _id: req.params.bookingId, customerId: req.user._id });
    if (!booking) return sendError(res, 404, "Không tìm thấy đặt chỗ trong tài khoản.");
    res.json({ id: String(booking._id), message: "Đã xóa đặt chỗ mẫu." });
  } catch (error) { next(error); }
});

app.use((req, res) => sendError(res, 404, "Không tìm thấy API: " + req.method + " " + req.path));

app.use((error, _req, res, _next) => {
  console.error(error);
  if (res.headersSent) return res.end();
  if (error instanceof mongoose.Error.ValidationError || error instanceof mongoose.Error.CastError) {
    return sendError(res, 400, "Dữ liệu gửi lên chưa hợp lệ.");
  }
  if (error?.type === "entity.parse.failed") return sendError(res, 400, "JSON gửi lên không hợp lệ.");
  if (error?.type === "entity.too.large") return sendError(res, 413, "Nội dung yêu cầu vượt quá giới hạn cho phép.");
  res.status(500).json({ error: "Máy chủ gặp lỗi. Vui lòng thử lại." });
});

async function start() {
  if (!MONGODB_URI) throw new Error("Thiếu MONGODB_URI. Hãy cấu hình BACKEND/.env để kết nối MongoDB.");
  await mongoose.connect(MONGODB_URI, {
    dbName: MONGODB_DB_NAME,
    serverSelectionTimeoutMS: 10000,
    connectTimeoutMS: 8000,
  });
  const migrationState = mongoose.connection.collection("appsettings");
  const flightsSeeded = await migrationState.findOne({ key: "demoFlightsSeeded" });
  if (!flightsSeeded) {
    if (await Flight.countDocuments() === 0) await Flight.insertMany(DEMO_FLIGHTS);
    await migrationState.insertOne({ key: "demoFlightsSeeded", completedAt: new Date() });
  }
  await migrateUploadedImagesToMongo();
  app.listen(PORT, "0.0.0.0", () => {
    console.log("Huyco Travel API đang chạy tại http://localhost:" + PORT);
  });
}

start().catch((error) => {
  console.error("Không thể khởi động máy chủ:", error.message);
  process.exit(1);
});
