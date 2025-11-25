import fs from "fs";
import path from "path";
import readline from "readline";

// === Cấu hình ===
const INPUT_FILE = "./epub-output/truyen/truyen.txt"; // Đường dẫn file txt lớn
const OUTPUT_DIR = "./chapters"; // Thư mục xuất chương

// Regex chính xác để phát hiện tiêu đề chương
const CHAPTER_REGEX = /^ *ch(?:ương|u[oô]ng)\s*(\d+)(.*)$/i;

// Đảm bảo thư mục output tồn tại
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

let currentChapter = null;
let currentContent = [];
const chapterCount = {}; // Theo dõi trùng chương

const rl = readline.createInterface({
  input: fs.createReadStream(INPUT_FILE, { encoding: "utf-8" }),
  crlfDelay: Infinity,
});

rl.on("line", (line) => {
  const match = line.match(CHAPTER_REGEX);

  if (match) {
    const [, num, title] = match;
    const chapterNumber = Number(num);
    const chapterTitle = title.trim();

    // Lưu chương trước nếu có nội dung
    if (currentChapter && currentContent.length > 0) {
      saveChapter(currentChapter, currentContent.join("\n"));
    }

    currentChapter = { number: chapterNumber, title: chapterTitle };
    currentContent = [];
  } else {
    if (currentChapter) {
      currentContent.push(line);
    }
  }
});

rl.on("close", () => {
  if (currentChapter && currentContent.length > 0) {
    saveChapter(currentChapter, currentContent.join("\n"));
  }
  console.log("✅ Tách xong tất cả chương!");
});

function saveChapter(chapter, content) {
  if (!content.trim()) return; // Bỏ qua chương rỗng

  let fileName = `chuong-${chapter.number}`;

  // Xử lý trùng tên chương
  if (!chapterCount[fileName]) chapterCount[fileName] = 0;
  chapterCount[fileName]++;

  if (chapterCount[fileName] > 1) {
    // Nếu Chuong_1_2 có nội dung mà Chuong_1 không có → bỏ suffix
    const prevPath = path.join(OUTPUT_DIR, `${fileName}.txt`);
    if (fs.existsSync(prevPath)) {
      fileName = `${fileName}_${chapterCount[fileName]}`;
    }
  }

  const filePath = path.join(OUTPUT_DIR, `${fileName}.txt`);

  const fileContent = [
    `Chương ${chapter.number}${chapter.title ? "" + chapter.title : ""}`,
    "",
    content.trim(),
  ].join("\n");

  fs.writeFileSync(filePath, fileContent, "utf-8");
  console.log(`💾 Đã lưu: ${fileName}.txt`);
}
