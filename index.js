import fs from "fs";
import path from "path";
import { crawlChapter } from "./crawler.js";

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function start() {
  let url =
    "https://wikidich.com.vn/khong-phai-ta-dien-tu-ban-gai-the-nao-tu-thanh-kiem-tien/chuong-65-aNo4A9HoYiQ2";

  const outputDir = path.join(process.cwd(), "output");
  if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir);

  for (let i = 68; i <= 520; i++) {
    console.log(`\n📖 Đang crawl chương ${i}...`);

    let data = null;

    // 🟦 Retry tối đa 3 lần nếu bị chặn
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        data = await crawlChapter(url);
        if (data) break;
      } catch (err) {
        console.log(`⚠️ Lỗi lần ${attempt}, thử lại sau 3s...`);
        await delay(3000);
      }
    }

    if (!data) {
      console.log("❌ Không thể crawl sau 3 lần retry. Dừng lại.");
      break;
    }

    const cleanedContent = (data.chapterContent || "").replace(
      /[\x00-\x1F\x7F]/g,
      ""
    );

    const plain = cleanedContent
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/p>/gi, "\n\n")
      .replace(/<[^>]+>/g, "")
      .trim();

    const filePath = path.join(outputDir, `chuong-${i}.txt`);
    fs.writeFileSync(filePath, `TITLE: ${data.chapterTitle}\n\n${plain}`, "utf8");

    console.log(`✅ Đã lưu ${filePath}`);
    console.log(`🔢 LENGTH: ${plain.length} chars`);

    if (!data.nextLink) {
      console.log("⛔ Hết chương.");
      break;
    }

    url = data.nextLink;

    // 🟦 Slow crawl: random 2000–5000ms
    const wait = Math.floor(2000 + Math.random() * 3000);
    console.log(`⏳ Chờ ${wait} ms để tránh bị chặn...`);
    await delay(wait);
  }

  console.log("\n🎉 DONE!");
}

start();
