// parse-epub.js
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import * as cheerio from "cheerio";
import { createRequire } from "module";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const requireEpub = createRequire(import.meta.url);
const Epub = requireEpub("epub");

const EPUB_FILE = path.join(__dirname, "truyen.epub");

// Ghi text vào file
function append(file, text) {
  fs.appendFileSync(file, text + "\n", "utf-8");
}

export function parseByTOC() {
  return new Promise((resolve, reject) => {
    const epub = new Epub(EPUB_FILE);
    const saved = new Set();

    epub.on("error", reject);

    epub.on("end", async () => {
      console.log("====== RAW TOC ======");
      console.log(epub.toc);

      console.log("====== RAW FLOW ======");
      console.log(epub.flow);

      console.log("====== RAW SPINE ======");
      console.log(epub.spineContents);

      // 1️⃣ Chuẩn hoá FLOW
      let flow = epub.flow;
      if (!flow || flow.length === 0) {
        console.log("⚠️ FLOW TRỐNG → dùng SPINE thay thế");
        flow = epub.spineContents.map(f => ({
          id: f.id,
          href: f.href,
          title: f.id
        }));
      }

      // 2️⃣ Chuẩn hoá TOC
      let toc = epub.toc || [];
      let tocList = toc.map(t => ({
        title: t.title || "",
        file: t.href.split("#")[0].split("/").pop()
      }));

      // 3️⃣ Merge FLOW → thêm các chương thiếu
      flow.forEach(f => {
        const file = f.href.split("/").pop();
        if (!tocList.some(t => t.file === file)) {
          tocList.push({
            title: f.title || f.id || file,
            file
          });
        }
      });

      console.log("====== FULL CHAPTER LIST ======");
      console.log(tocList);

      // 4️⃣ Tạo thư mục xuất
      const slug = path.basename(EPUB_FILE, ".epub");
      const outDir = path.join(__dirname, "epub-output", slug);
      if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

      const outFile = path.join(outDir, `${slug}.txt`);
      fs.writeFileSync(outFile, "");

      console.log("📌 Tổng số mục cần xử lý:", tocList.length);

      // 5️⃣ Đọc từng chương
      for (let i = 0; i < tocList.length; i++) {
        const item = tocList[i];

        const flowItem = flow.find(f => f.href.endsWith(item.file));
        if (!flowItem) {
          console.warn("⚠️ Không tìm thấy flow cho:", item.file);
          continue;
        }

        if (saved.has(flowItem.id)) {
          console.log(`⏩ Bỏ qua chương trùng: ${item.title}`);
          continue;
        }
        saved.add(flowItem.id);

        console.log(`📘 Lấy chapter: ${item.title || "No Title"} (${flowItem.id})`);

        await new Promise(res => {
          epub.getChapter(flowItem.id, (err, html) => {
            if (err || !html) {
              console.warn("⚠️ getChapter EMPTY:", flowItem);
              return res();
            }

            const $ = cheerio.load(html);

            $("h1, h2, h3, h4, p, div").each((_, el) => {
              const text = $(el).text().replace(/\s+/g, " ").trim();
              if (text) append(outFile, text);
            });

            append(outFile, "");
            res();
          });
        });
      }

      console.log("🎉 XONG! Xuất file:", outFile);
      resolve();
    });

    epub.parse();
  });
}

parseByTOC();
