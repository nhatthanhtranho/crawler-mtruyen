import puppeteer from 'puppeteer';
import * as cheerio from 'cheerio';
import fs from 'fs';
import path from 'path';

// Cookie để login
const cookies = [
    { name: "PHPSESSID", value: "k3395j2d24v18bilukt9u6adn4", domain: "mtruyen.io.vn", path: "/" },
    { name: "_ga", value: "GA1.1.1528177915.1764053202", domain: "mtruyen.io.vn", path: "/" },
    { name: "_ga_6W2RHPS81H", value: "GS2.1.s1764053202$o1$g1$t1764053389$j60$l0$h0", domain: "mtruyen.io.vn", path: "/" },
];

// Folder output
const outputDir = path.join(process.cwd(), 'output');
if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir);

// Crawl 1 chương
async function crawlChapter(url) {
    const browser = await puppeteer.launch({ headless: true });
    const page = await browser.newPage();
    await page.setCookie(...cookies);
    await page.goto(url, { waitUntil: 'networkidle2' });

    // Nhấn nút "Nhấn Để Xem Nội Dung Chương" nếu có
    const button = await page.$('.btn-show-content');
    if (button) {
        await button.click();
        await page.waitForSelector('#chapterContent', { timeout: 5000 }).catch(() => { });
    }

    // Lấy toàn bộ HTML của trang
    const html = await page.content();
    await browser.close();

    const $ = cheerio.load(html);

    // Lấy title <h2> (nằm ngoài #chapterContent)
    const title = $('h2').first().text().trim();
    console.log('Title:', title);

    // Lấy nội dung chương
    const contentHtml = $('#chapterContent').html() || '';
    const $$ = cheerio.load(contentHtml);
    $$('br').replaceWith('\n');
    const content = $$.text().trim();

    const fullContent = title ? `${title}\n\n${content}` : content;
    return fullContent;
}


// Lưu chương
function saveChapter(slug, chapterNumber, content) {
    const slugDir = path.join(outputDir, slug);
    if (!fs.existsSync(slugDir)) {
        fs.mkdirSync(slugDir, { recursive: true });
    }

    const filePath = path.join(slugDir, `chuong-${chapterNumber}.txt`);
    fs.writeFileSync(filePath, content, 'utf-8');
    console.log(`Chương ${chapterNumber} đã lưu: ${filePath}`);
}

// Crawl từ slug gốc
async function crawlFromSlug(baseSlug) {
    let chapterNumber = 1;

    while (true) {
        const url = `https://mtruyen.io.vn/${baseSlug}/chuong-${chapterNumber}`;
        try {
            const content = await crawlChapter(url);

            if (!content || content.length < 10) {
                console.log(`Không tìm thấy chương ${chapterNumber}, dừng crawl.`);
                break;
            }

            saveChapter(baseSlug, chapterNumber, content);
            console.log(`Đã crawl xong chương ${chapterNumber}`);

            chapterNumber++;
            await new Promise(r => setTimeout(r, 1500));
        } catch (err) {
            if (err.message.includes('net::ERR_ABORTED') || err.message.includes('404')) {
                console.log(`Chương ${chapterNumber} không tồn tại (404), dừng crawl.`);
                break;
            }
            console.error(`Lỗi khi crawl chương ${chapterNumber}:`, err.message);
            break;
        }
    }
}

// Ví dụ gọi crawl
(async () => {
    await crawlFromSlug('tong-quan-phu-dich');
})();
