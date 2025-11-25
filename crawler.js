import axios from "axios";
import * as cheerio from "cheerio";

/**
 * Crawl 1 chương từ Wikidich + tìm chương tiếp theo
 * @param {string} url 
 */
export async function crawlChapter(url) {
  try {
    const { data: html } = await axios.get(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      },
    });

    const $ = cheerio.load(html);

    // ---- LẤY TIÊU ĐỀ ----
    const chapterTitle = $("h1.chapter-title").first().text().trim();

    // ---- LẤY NỘI DUNG ----
    // nội dung của wikidich nằm trong div.truyen
    const chapterContent = $("div.truyen").html()?.trim() || "";

    // ---- LẤY LINK CHƯƠNG SAU ----
    let nextLink = null;

    // nút Next
    const nextBtn = $("a.next").attr("href");

    if (nextBtn) {
      nextLink = new URL(nextBtn, url).href;
    } else {
      // fallback: auto detect bằng chuong-(num)
      const currentMatch = url.match(/chuong-(\d+)/i);
      if (currentMatch) {
        const currentNum = parseInt(currentMatch[1]);

        $("a").each((_, el) => {
          const href = $(el).attr("href");
          if (!href) return;

          const match = href.match(/chuong-(\d+)/i);
          if (match) {
            const num = parseInt(match[1]);
            if (num === currentNum + 1) {
              nextLink = new URL(href, url).href;
            }
          }
        });
      }
    }

    return {
      url,
      chapterTitle,
      chapterContent,
      nextLink,
    };
  } catch (err) {
    console.error("Crawl error:", err);
    return null;
  }
}
