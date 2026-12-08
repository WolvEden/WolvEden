# Journal v0.5 — Scheduled Publishing

## CMS
- Draft: ไม่เผยแพร่
- Published: เผยแพร่เมื่อ Publish Date ถึงแล้ว (00:00 เวลาไทย)
- Scheduled: กำหนด Publish Date และ Publish Time แบบ HH:mm เช่น 18:00 (Asia/Bangkok / UTC+7)
- Save โพสต์ล่วงหน้า; ไม่ต้องเปลี่ยน status เมื่อถึงกำหนด
- โพสต์เดิมไม่ต้องแก้; URL คงเดิม
- ตรวจความครบของโพสต์ที่ไม่ใช่ draft ตั้งแต่ Build ครั้งแรก รวมถึงโพสต์ในอนาคต
- ภาพของโพสต์อนาคตไม่ถูก export ถ้าไม่ได้ใช้ในโพสต์ที่เผยแพร่แล้วหรือปกซีรีส์; GitHub สาธารณะยังดูไฟล์ต้นฉบับได้

## เปิด Scheduler ครั้งเดียวบน staging
1. รอ Pages build v0.5 สำเร็จบน develop; ต้องไม่มี JOURNAL_DEMO=1
2. เปิด https://wolveden-staging.pages.dev/journal/schedule.json ตรวจ version 1 และ next_due_at (null เมื่อไม่มีโพสต์รอ)
3. Cloudflare > Workers & Pages > wolveden-staging > Settings > Build > Deploy hooks > Add deploy hook. Name: journal-scheduler, Branch: develop. เก็บ URL เป็น secret ไม่ส่งในแชทหรือ commit.
4. Cloudflare > Storage & databases > KV > Create namespace: wolveden-journal-scheduler.
5. Workers & Pages > Create application > Worker (ไม่ใช่ Pages) > Hello World > ชื่อ wolveden-journal-scheduler > Deploy.
6. Edit code: แทนโค้ดเดิมด้วย scheduler/worker.mjs ทั้งหมด แล้ว Deploy.
7. Worker > Settings > Variables and Secrets: SITE_URL = https://wolveden-staging.pages.dev (Text); DEPLOY_HOOK_URL = URL จากข้อ 3 (Secret).
8. Worker > Bindings > Add binding > KV namespace: SCHEDULER_STATE เชื่อม namespace จากข้อ 4.
9. Worker > Settings > Triggers > Cron Triggers > Add cron: */5 * * * * (UTC). ไม่ต้องมี public route; ปิด workers.dev URL ได้.
10. ทดสอบโพสต์บน staging ตั้งเวลาอนาคต 10–15 นาที: ก่อนกำหนดไม่มีหน้าโพสต์, manifest มี UTC timestamp ตรงเวลาไทย; เมื่อถึงเวลา Worker ขอ Build แล้ว Pages deploy สำเร็จ, หน้าโพสต์ปรากฏและ manifest เลื่อนไปกำหนดถัดไปหรือ null.

## ขอบเขต
- Pages ยังใช้ npm test && npm run build, output dist. Manifest สร้างโดย static generator นี้; Astro ทางเลือกไม่รองรับ Scheduler.
- Worker อ่าน manifest จาก Pages ที่ deploy สำเร็จล่าสุดทุก 5 นาที; ขอ Build เฉพาะเมื่อถึงกำหนด; Build ตัดสิน visibility จากเวลาจริง
- KV ลดการขอ build ซ้ำ; หากยังไม่ deploy สำเร็จ ลองอีกหลัง 30 นาที, 2 ชม., 8 ชม., แล้วทุก 24 ชม. เป็น best effort ไม่ใช่ distributed lock
- ไม่รับประกันตรงนาที: cron + build + queue อาจล่าช้า; หาก Build ครั้งแรกหลัง Save โพสต์ล้มเหลว scheduler ยังไม่เห็นกำหนดใหม่ ต้องแก้ Build
- ถ้าแก้หรือลบ schedule ต้องให้ Pages build จาก commit ใหม่สำเร็จ
- ตรวจ usage ของบัญชี
- Production ให้ใช้ hook, SITE_URL และ namespace แยกจาก staging; ไม่เปลี่ยน master หรือ DNS ตอนทดสอบ
