# WolvEden Journal — develop integration (v0.3.1)

## สถานะ
- เก็บ index.html เดิมเป็นต้นฉบับ Home (Easter Egg และเสียงฝังเดิมยังอยู่)
- Build จะแทรก Navigation และ Latest from the Den จากข้อมูลโพสต์ ไม่ต้องแก้ HTML รายตอน
- ไฟล์เดิม Logo.png, Logo2.png, EveryDayisNight.mp3, CNAME, 404.html และโฟลเดอร์ checkluckydraw, minigame, test-unity-build ถูกคัดลอกเข้า dist ตามเดิม
- ตัวอย่างอยู่ content/examples และแยกจาก content/posts จริง
- Draft ไม่ถูกสร้างเป็นหน้าเว็บ และเฉพาะภาพที่ถูกอ้างในโพสต์ที่เผยแพร่จะถูกคัดลอกไป dist
- **Repo เป็น Public:** Draft, ภาพอัปโหลด และประวัติ Git มองเห็นได้จาก GitHub อยู่ดี ห้ามเก็บข้อมูลลับหรือเนื้อหาที่ยังเปิดเผยไม่ได้
- ระบบแสดงโพสต์ที่ถึงวันแล้วเมื่อ Build เท่านั้น ไม่ตั้งเวลา Build อัตโนมัติข้ามวัน
- ใช้ Node static generator เป็นเส้นทางแรกเพื่อลด dependency; Astro adapter มีให้ แต่ต้องทดสอบ npm install และ Astro build แยกก่อนนำมาใช้จริง

## Local test (Node 22.12+)
```sh
npm test
npm run demo
npm run build
```
เปิดผ่าน local HTTP server เช่น `npx serve preview-dist` (ต้องติดตั้ง serve หากยังไม่มี) หรือ Python `python -m http.server 8080 --directory preview-dist` แล้วเปิด http://localhost:8080
สำหรับ Astro: `npm install` แล้ว `npm run build:astro` และ `npm run preview`

## Cloudflare Pages — staging only
1. เปิด https://dash.cloudflare.com/ > Workers & Pages > Create application > Pages > Import an existing Git repository.
2. อนุญาต GitHub ของบัญชี WolvEden และเลือก WolvEden/WolvEden เท่านั้น
3. ตั้งชื่อ project เช่น wolveden-staging (ชื่อจริงขึ้นกับความพร้อม)
4. Production branch ของ *project ทดสอบนี้* = develop
5. Framework preset = None; Root = /; Build command = npm test && npm run build; Output directory = dist
6. Environment variables: NODE_VERSION=22, SKIP_DEPENDENCY_INSTALL=true, JOURNAL_PREVIEW=1. หากต้องการดูเนื้อหาตัวอย่างตั้ง JOURNAL_DEMO=1 แล้ว deploy; เมื่อจะทดสอบ CMS ให้ลบตัวแปร JOURNAL_DEMO และ redeploy
7. Save and Deploy. ใช้ URL pages.dev ที่ Dashboard แสดง ไม่ต้องเปลี่ยน DNS หรือ Custom Domain
8. Settings > Builds > Branch control: จำกัด branch ที่ต้องการ deploy; ห้ามเปลี่ยน GitHub Pages production เดิม
9. Noindex ไม่ใช่รหัสผ่าน: preview และ GitHub public ยังเข้าถึงได้

## Pages CMS
1. เปิด https://app.pagescms.org/ และ Sign in with GitHub
2. อนุญาต Pages CMS เฉพาะ WolvEden/WolvEden และเลือก branch develop
3. เลือก Journal Posts > woona-019 (draft) หรือ New
4. กรอก slug, date, title_th, summary_th, author, series, episode, comic_image, alt_th; EN optional
5. อัปโหลด WebP/PNG/JPG เข้า content/media (CMS คืน path /uploads/...)
6. ทดสอบ Save Draft; เมื่อพร้อม เปลี่ยน status เป็น published และ Save
7. Cloudflare จะ build หลัง Git commit; ตรวจ Home / Journal / Comics / Reader
8. หากต้องการโพสต์ลงเว็บไซต์จริง ให้ review และ merge เมื่อพร้อม ไม่เลือก master ใน CMS จนย้ายระบบ production แล้ว

## ก่อน merge
ตรวจเว็บเดิม, Mini Game/Unity Build, การสลับภาษา, มือถือ, reduced motion, Easter Egg และเสียงจริงบน URL staging. ตรวจ Build log และเปรียบเทียบกับ master. ยังไม่ควรย้าย DNS จนทดสอบครบ
