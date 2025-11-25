import fs from "fs/promises";
import path from "path";

/**
 * Hàm format nội dung, tách hội thoại, và đảm bảo 1 dòng trống giữa các đoạn
 * Logic mới: nếu sau "" là chữ viết thường, giữ nguyên liền dòng
 */
export function formatAndEnsureSpacing(chapterContent) {
  // 1️⃣ Tách đoạn thoại ≥3 từ ra dòng riêng
  let content = chapterContent.replace(
    /"([^"]+)"/g,
    (match, group, offset, fullText) => {
      const wordCount = group.trim().split(/\s+/).length;

      // Lấy từ đầu tiên ngay sau dấu "
      const afterQuote = fullText.slice(offset + match.length).trimStart();
      const firstWordAfter = afterQuote.split(/\s+/)[0] || "";

      // Nếu từ kế tiếp viết thường → giữ nguyên
      const nextIsLower = /^[a-zà-ỹ]/.test(firstWordAfter);

      if (wordCount >= 3 && !nextIsLower) {
        return `\n"${group}"\n`; // tách dòng
      } else {
        return `"${group}"`; // giữ nguyên
      }
    }
  );

  // 2️⃣ Chuẩn hóa khoảng trắng dư và loại bỏ dòng rỗng thừa
  content = content
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .join("\n");

  // 3️⃣ Thêm 1 dòng trống duy nhất giữa các dòng
  const lines = content.split("\n");
  const newLines = [];
  for (let i = 0; i < lines.length; i++) {
    newLines.push(lines[i]);
    if (i < lines.length - 1) {
      newLines.push(""); // 1 dòng trống duy nhất
    }
  }

  return newLines.join("\n");
}

export async function formatFolderToNewFolder() {
  const sourceFolder = `./dich`;
  const targetFolder = `./formatted`;
  try {
    await fs.mkdir(targetFolder, { recursive: true }); // tạo folder đích nếu chưa có
    const files = await fs.readdir(sourceFolder);

    for (const file of files) {
      const srcPath = path.join(sourceFolder, file);
      const stat = await fs.stat(srcPath);

      if (stat.isFile() && path.extname(file) === ".txt") {
        const content = await fs.readFile(srcPath, "utf-8");
        const formatted = formatAndEnsureSpacing(content);

        const destPath = path.join(targetFolder, file);
        await fs.writeFile(destPath, formatted, "utf-8");
        console.log(`Đã lưu file: ${destPath}`);
      }
    }

    console.log("Hoàn tất format tất cả file vào folder mới.");
  } catch (err) {
    console.error("Lỗi khi format folder:", err);
  }
}

formatFolderToNewFolder()
