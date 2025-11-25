// parse-epub.js
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import * as cheerio from "cheerio";
import { createRequire } from "module";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Vì package "epub" chỉ hỗ trợ CommonJS, dùng createRequire để import
const requireEpub = createRequire(import.meta.url);
const Epub = requireEpub("epub");

const SKIP_CHAPTER = 2;

/**
 * Lưu nội dung toàn bộ EPUB ra 1 file txt lớn
 */
export function saveFullText(outputDir, slug, content) {
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const filePath = path.join(outputDir, `${slug}.txt`);
  fs.writeFileSync(filePath, content.trim(), "utf-8");
  console.log(`✅ Saved full text: ${slug}.txt`);
}

/**
 * Parse EPUB và gom tất cả h1 + p thành 1 file txt
 */
export function parseEpubFull(epubFilePath) {
  return new Promise((resolve, reject) => {
    const fullPath = path.isAbsolute(epubFilePath)
      ? epubFilePath
      : path.join(process.cwd(), epubFilePath);

    if (!fs.existsSync(fullPath)) {
      return reject(new Error(`File không tồn tại: ${fullPath}`));
    }

    const slug = path.basename(fullPath, ".epub");
    const outputDir = path.join(process.cwd(), "epub-output", slug);
    const epub = new Epub(fullPath);

    epub.on("error", reject);

    epub.on("end", () => {
      const allChapters = epub.flow;
      let fullText = "";

      (async () => {
        for (let i = SKIP_CHAPTER; i < allChapters.length; i++) {
          const chapter = allChapters[i];

          await new Promise((res) => {
            epub.getChapter(chapter.id, (err, html) => {
              if (err) {
                console.error(`❌ Error reading chapter ${chapter.id}:`, err);
                res();
                return;
              }

              const $ = cheerio.load(html);

              $("h1, p").each((_, el) => {
                const text = $(el).text().trim();
                if (text) fullText += text + "\n\n";
              });

              res();
            });
          });
        }

        saveFullText(outputDir, slug, fullText);
        resolve();
      })();
    });

    epub.parse();
  });
}

// Chạy thử từ CLI
if (process.argv[2]) {
  parseEpubFull(process.argv[2])
    .then(() => console.log("✨ Done"))
    .catch(console.error);
} else {
  console.log("Vui lòng truyền đường dẫn file epub: npm run parse <path>");
}
