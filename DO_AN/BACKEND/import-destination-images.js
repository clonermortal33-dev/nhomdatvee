"use strict";

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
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
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

loadEnvFile();

const USER_AGENT = "HuycoTravelDestinationImageImporter/1.0 (local catalog image import)";
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const FEATURED_CODES = new Set(["DAD", "PQC", "CXR", "SIN", "BKK"]);
const TITLE_BY_CODE = {
  HAN: "Hanoi",
  SGN: "Ho Chi Minh City",
  DAD: "Da Nang",
  PQC: "Phu Quoc",
  VCA: "Can Tho",
  DLI: "Da Lat",
  HUI: "Hue, Vietnam",
  VII: "Vinh, Vietnam",
  VDH: "Dong Hoi",
  THD: "Thanh Hoa",
  HPH: "Hai Phong",
  VDO: "Ha Long",
  BMV: "Buon Ma Thuot",
  UIH: "Quy Nhon",
  TBB: "Tuy Hoa",
  VCL: "Chu Lai",
  DIN: "Dien Bien Phu",
  VCS: "Con Dao",
  VCL: "Chu Lai Airport",
  KUL: "Kuala Lumpur",
  CGK: "Jakarta",
  DPS: "Bali",
  MNL: "Manila",
  CEB: "Cebu City",
  KTI: "Phnom Penh",
  SAI: "Siem Reap",
  VTE: "Vientiane",
  RGN: "Yangon",
  HKG: "Hong Kong",
  MFM: "Macau",
  SIN: "Marina Bay Sands",
  VTE: "Pha That Luang",
  DXB: "Burj Khalifa",
  DPS: "Tanah Lot",
  TPE: "Taipei",
  KHH: "Kaohsiung",
  RMQ: "Taichung",
  ICN: "Seoul",
  PUS: "Busan",
  CJU: "Jeju Island",
  NRT: "Narita, Chiba",
  HND: "Tokyo",
  KIX: "Osaka",
  NGO: "Nagoya",
  FUK: "Fukuoka",
  HIJ: "Hiroshima",
  CTS: "Sapporo",
  PEK: "Beijing",
  PVG: "Shanghai",
  CAN: "Guangzhou",
  SZX: "Shenzhen",
  TFU: "Chengdu",
  CKG: "Chongqing",
  HGH: "Hangzhou",
  XMN: "Xiamen",
  KMG: "Kunming",
  NNG: "Nanning",
  XIY: "Xi'an",
  CSX: "Changsha",
  DEL: "Delhi",
  BOM: "Mumbai",
  BLR: "Bengaluru",
  HYD: "Hyderabad",
  SYD: "Sydney",
  MEL: "Melbourne",
  BNE: "Brisbane",
  PER: "Perth",
  ADL: "Adelaide",
  ALA: "Almaty",
  NQZ: "Astana",
  SVO: "Moscow",
  LHR: "London",
  CDG: "Paris",
  FRA: "Frankfurt",
  AMS: "Amsterdam",
  SFO: "San Francisco",
  LAX: "Los Angeles",
  JFK: "New York City",
  DXB: "Dubai",
  DOH: "Doha",
};
const DIRECT_FILE_BY_CODE = {
  VII: "Quảng trường Hồ Chí Minh.jpg",
  VDH: "Cổng thành cổ Quảng Bình - panoramio.jpg",
  VCL: "Chu Lai Airport, May 2013.jpg",
  SIN: "Marina Bay Sands (I).jpg",
  VTE: "Pha That Luang, July 2023.jpg",
  HKG: "Hong Kong Island Skyline 201108.jpg",
  MFM: "Macau Tower CE Centre.jpg",
  DXB: "Burj Khalifa (worlds tallest building) and the Dubai skyline (25781049892).jpg",
};
const CREDIT_REFRESH_CODES = new Set(["SIN"]);
const BAD_IMAGE_CREDITS = { DPS: "Bali in Indonesia (special marker)" };

function readCities() {
  const sourcePath = path.join(__dirname, "..", "DO_AN", "src", "lib", "travel-data.ts");
  const source = fs.readFileSync(sourcePath, "utf8");
  const match = source.match(/export const CITIES = (\[[\s\S]*?\]) as const;/);
  if (!match) throw new Error("Không đọc được danh sách điểm đến.");
  return vm.runInNewContext(`(${match[1]})`);
}

const catalogItemSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true, trim: true, maxlength: 120 },
  type: { type: String, required: true },
  name: { type: String, required: true },
  location: { type: String, default: "" },
  detail: { type: String, default: "" },
  priceVnd: { type: Number, default: 0 },
  emoji: { type: String, default: "" },
  imageUrl: { type: String, default: "" },
  imageAttribution: { type: String, default: "" },
  imageSourceUrl: { type: String, default: "" },
  imageLicense: { type: String, default: "" },
  category: { type: String, default: "" },
  code: { type: String, default: "" },
  featured: { type: Boolean, default: false },
  active: { type: Boolean, default: true },
}, { versionKey: false, strict: false });

const CatalogItem = mongoose.model("CatalogItem", catalogItemSchema);

function wait(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function fetchResponse(url) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    await wait(attempt === 0 ? 1100 : 0);
    const response = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json, image/*" },
      signal: AbortSignal.timeout(20000),
    });
    if (response.status === 429 || response.status === 503) {
      if (attempt === 4) throw new Error(`HTTP ${response.status} sau nhiều lần thử.`);
      const retryAfter = Number(response.headers.get("retry-after"));
      await wait(Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 10000 * (attempt + 1));
      continue;
    }
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response;
  }
  throw new Error("Không thể tải dữ liệu Wikimedia.");
}

async function fetchJson(url) {
  return (await fetchResponse(url)).json();
}

function stripHtml(value) {
  return String(value || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function isUsableImage(info) {
  const metadata = info.extmetadata || {};
  const license = stripHtml(metadata.LicenseShortName?.value);
  const attribution = authorFromMetadata(metadata);
  const title = `${info.title || ""} ${metadata.ObjectName?.value || ""}`.toLowerCase();
  return Boolean(info.thumburl && license && !/flag|coat.of.arms|logo|map|seal/.test(title) && (attribution || /public domain|cc0/i.test(license)));
}

function authorFromMetadata(metadata) {
  const attribution = stripHtml(metadata.Attribution?.value);
  if (attribution) return attribution;
  const artist = String(metadata.Artist?.value || "");
  const photographer = artist.match(/taken\s+by[\s\S]{0,500}?<a\b[^>]*>([\s\S]*?)<\/a>/i);
  if (photographer) return stripHtml(photographer[1]);
  return stripHtml(metadata.Artist?.value || metadata.Credit?.value);
}

function imageInfosFrom(data) {
  const pages = data.query?.pages || [];
  return pages.flatMap((page) => (page.imageinfo || []).map((imageinfo) => ({ ...imageinfo, title: page.title })));
}

function titleKey(value) {
  return String(value || "").replace(/^File:/i, "").replace(/_/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
}

async function searchCommonsImage(title) {
  const params = new URLSearchParams({
    action: "query",
    generator: "search",
    gsrsearch: `${title} landmark`,
    gsrnamespace: "6",
    gsrlimit: "8",
    prop: "imageinfo",
    iiprop: "url|extmetadata",
    iiextmetadatafilter: "ObjectName|ImageDescription|Artist|Attribution|Credit|LicenseShortName|LicenseUrl",
    iiurlwidth: "720",
    format: "json",
    formatversion: "2",
  });
  const data = await fetchJson(`https://commons.wikimedia.org/w/api.php?${params}`);
  return imageInfosFrom(data).find(isUsableImage) || null;
}

async function findImages(cities) {
  const fileByCode = new Map(cities
    .filter((city) => DIRECT_FILE_BY_CODE[city.code])
    .map((city) => [city.code, DIRECT_FILE_BY_CODE[city.code]]));
  const articleCities = cities.filter((city) => !fileByCode.has(city.code));
  for (let index = 0; index < articleCities.length; index += 40) {
    const batch = articleCities.slice(index, index + 40);
    const titles = batch.map((city) => TITLE_BY_CODE[city.code] || city.name);
    const params = new URLSearchParams({
      action: "query",
      titles: titles.join("|"),
      prop: "pageimages",
      piprop: "original",
      pilicense: "free",
      redirects: "1",
      format: "json",
      formatversion: "2",
    });
    const data = await fetchJson(`https://en.wikipedia.org/w/api.php?${params}`);
    const pages = data.query?.pages || [];
    const mappings = [...(data.query?.normalized || []), ...(data.query?.redirects || [])];
    for (const [city, title] of batch.map((city, itemIndex) => [city, titles[itemIndex]])) {
      let canonicalTitle = title;
      for (let pass = 0; pass < 3; pass += 1) {
        const mapping = mappings.find((entry) => titleKey(entry.from) === titleKey(canonicalTitle));
        if (!mapping) break;
        canonicalTitle = mapping.to;
      }
      const page = pages.find((candidate) => titleKey(candidate.title) === titleKey(canonicalTitle));
      const source = page?.original?.source;
      if (source) fileByCode.set(city.code, decodeURIComponent(new URL(source).pathname.split("/").pop()));
    }
  }

  const uniqueFilenames = [...new Set(fileByCode.values())];
  const infoByFilename = new Map();
  for (let index = 0; index < uniqueFilenames.length; index += 25) {
    const filenames = uniqueFilenames.slice(index, index + 25);
    const params = new URLSearchParams({
      action: "query",
      titles: filenames.map((filename) => `File:${filename}`).join("|"),
      prop: "imageinfo",
      iiprop: "url|extmetadata",
      iiextmetadatafilter: "ObjectName|ImageDescription|Artist|Attribution|Credit|LicenseShortName|LicenseUrl",
      iiurlwidth: "720",
      format: "json",
      formatversion: "2",
    });
    const data = await fetchJson(`https://commons.wikimedia.org/w/api.php?${params}`);
    for (const info of imageInfosFrom(data)) {
      if (isUsableImage(info)) infoByFilename.set(titleKey(info.title), info);
    }
  }

  const result = new Map();
  for (const [code, filename] of fileByCode) {
    const info = infoByFilename.get(titleKey(filename));
    if (info) result.set(code, info);
  }

  for (const city of cities) {
    if (result.has(city.code)) continue;
    const title = TITLE_BY_CODE[city.code] || city.name;
    try {
      const info = await searchCommonsImage(title);
      if (info) result.set(city.code, info);
    } catch {
      continue;
    }
  }
  return result;
}

function makeAttribution(info) {
  const metadata = info.extmetadata || {};
  const title = stripHtml(metadata.ObjectName?.value || metadata.ImageDescription?.value || info.title?.replace(/^File:/, ""));
  const author = authorFromMetadata(metadata) || "Tác giả không ghi rõ";
  const license = stripHtml(metadata.LicenseShortName?.value);
  const attribution = `${title} — ${author}; Wikimedia Commons, ${license}`.slice(0, 500);
  return { attribution, license };
}

async function downloadImage(info) {
  const response = await fetchResponse(info.thumburl);
  const contentType = (response.headers.get("content-type") || "").split(";")[0].toLowerCase();
  if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(contentType)) {
    throw new Error(`Định dạng ảnh không hỗ trợ: ${contentType || "không rõ"}`);
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  if (!buffer.length || buffer.length > MAX_IMAGE_BYTES) throw new Error("Ảnh trống hoặc vượt quá 10 MB.");
  return { buffer, contentType };
}

function uploadToGridFS(bucket, buffer, contentType, filename, metadata) {
  return new Promise((resolve, reject) => {
    const stream = bucket.openUploadStream(filename, { metadata: { contentType, ...metadata } });
    stream.on("error", reject);
    stream.on("finish", () => resolve(stream.id));
    stream.end(buffer);
  });
}

async function ensureDefaultDestinations(cities) {
  for (const city of cities) {
    const id = `destination-${city.code.toLowerCase()}`;
    await CatalogItem.updateOne({ id }, {
      $setOnInsert: {
        id,
        type: "destination",
        name: city.name,
        location: city.region,
        detail: city.airport,
        priceVnd: 0,
        emoji: city.emoji,
        category: city.type,
        code: city.code,
        featured: FEATURED_CODES.has(city.code),
        active: true,
        imageUrl: "",
      },
    }, { upsert: true, runValidators: true });
  }
}

async function importCity(city, item, bucket, imageInfo) {
  const existingImage = typeof item.imageUrl === "string" ? item.imageUrl.trim() : "";
  const isFlagUrl = /flagcdn\.com/i.test(existingImage);
  const isCommonsSource = item.imageSourceUrl?.startsWith("https://commons.wikimedia.org/wiki/File:");
  const refreshCommonsImage = Boolean(BAD_IMAGE_CREDITS[city.code] && isCommonsSource && item.imageAttribution?.includes(BAD_IMAGE_CREDITS[city.code]));
  const refreshCredits = CREDIT_REFRESH_CODES.has(city.code) && isCommonsSource && item.imageAttribution?.includes("This Photo was taken by");
  if (existingImage && !isFlagUrl && !refreshCommonsImage) {
    if (!refreshCredits) return "kept";
    if (!imageInfo) throw new Error("Không tìm thấy metadata cập nhật cho ảnh.");
    const { attribution, license } = makeAttribution(imageInfo);
    const result = await CatalogItem.updateOne({ id: item.id, imageUrl: existingImage }, {
      $set: { imageAttribution: attribution, imageLicense: license, imageSourceUrl: imageInfo.descriptionurl },
    });
    return result.modifiedCount ? "credited" : "kept";
  }

  const info = imageInfo;
  if (!info) throw new Error("Không tìm thấy ảnh Commons có thông tin giấy phép và tác giả.");
  const { attribution, license } = makeAttribution(info);
  const { buffer, contentType } = await downloadImage(info);
  const filename = `destination-${city.code.toLowerCase()}-${Date.now()}`;
  const imageId = await uploadToGridFS(bucket, buffer, contentType, filename, {
    sourceUrl: info.descriptionurl,
    attribution,
    license,
  });

  try {
    const result = await CatalogItem.updateOne({
      id: item.id,
      $or: [{ imageUrl: existingImage }, { imageUrl: { $exists: false } }, { imageUrl: null }],
    }, {
      $set: {
        imageUrl: `/api/images/${imageId}`,
        imageAttribution: attribution,
        imageSourceUrl: info.descriptionurl,
        imageLicense: license,
      },
    });
    if (!result.modifiedCount) {
      await bucket.delete(imageId);
      return "kept";
    }
  } catch (error) {
    await bucket.delete(imageId);
    throw error;
  }
  return "imported";
}

async function main() {
  if (!process.env.MONGODB_URI) throw new Error("Thiếu MONGODB_URI trong BACKEND/.env.");
  const databaseName = process.env.MAYTRAVEL_DB_NAME || process.env.MONGODB_DB_NAME || "may_travel";
  await mongoose.connect(process.env.MONGODB_URI, {
    dbName: databaseName,
    serverSelectionTimeoutMS: 10000,
    connectTimeoutMS: 8000,
  });

  const cities = readCities();
  await ensureDefaultDestinations(cities);
  const items = await CatalogItem.find({ type: "destination" }).lean();
  const byCode = new Map(items.map((item) => [item.code, item]));
  const defaultCodes = new Set(cities.map((city) => city.code));
  const additionalDestinations = items
    .filter((item) => item.code && !defaultCodes.has(item.code))
    .map((item) => ({ code: item.code, name: item.name }));
  const destinations = [...cities, ...additionalDestinations];
  const pendingDestinations = destinations.filter((city) => {
    const item = byCode.get(city.code);
    const existingImage = typeof item?.imageUrl === "string" ? item.imageUrl : "";
    const isCommonsSource = item?.imageSourceUrl?.startsWith("https://commons.wikimedia.org/wiki/File:");
    const refreshCommonsImage = Boolean(BAD_IMAGE_CREDITS[city.code] && isCommonsSource && item?.imageAttribution?.includes(BAD_IMAGE_CREDITS[city.code]));
    const refreshCredits = CREDIT_REFRESH_CODES.has(city.code) && isCommonsSource && item?.imageAttribution?.includes("This Photo was taken by");
    return item && (!existingImage || /flagcdn\.com/i.test(existingImage) || refreshCommonsImage || refreshCredits);
  });
  const imagesByCode = await findImages(pendingDestinations);
  const bucket = new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: "travelImages" });
  let imported = 0;
  let creditsUpdated = 0;
  let kept = 0;
  const failed = [];
  for (const city of destinations) {
    const item = byCode.get(city.code);
    if (!item) {
      failed.push(`${city.code}: không tìm thấy bản ghi điểm đến.`);
      continue;
    }
    try {
      const result = await importCity(city, item, bucket, imagesByCode.get(city.code));
      if (result === "imported") {
        imported += 1;
        console.log(`Đã thêm ảnh ${city.name} (${city.code}) · ${item.name}`);
      } else if (result === "credited") {
        creditsUpdated += 1;
        console.log(`Đã chuẩn hóa thông tin ghi công ảnh ${city.name} (${city.code}).`);
      } else {
        kept += 1;
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Lỗi không xác định.";
      failed.push(`${city.code} (${city.name}): ${message}`);
    }
  }

  console.log(`Hoàn tất: ${imported} ảnh mới, cập nhật ${creditsUpdated} ghi công, giữ nguyên ${kept} ảnh đã có, ${failed.length} điểm chưa xử lý được.`);
  for (const message of failed) console.error(message);
  if (failed.length) process.exitCode = 1;
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "Không thể nhập ảnh điểm đến.");
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
