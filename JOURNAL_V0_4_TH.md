# Journal v0.4 — Series Management

- Pages CMS > Series Settings > GameDevMew 4-Koma: แก้ชื่อซีรีส์, Heading, Accent, Subtitle TH/EN, Author และภาพปกได้เอง
- อย่าเปลี่ยน Series ID หลังสร้าง และเก็บ Legacy aliases สำหรับโพสต์เก่า
- เพิ่มซีรีส์ใหม่: New ใน Series Settings แล้วเลือก Comic Series ใน Journal Posts; ไม่ต้องกรอก Legacy Series Name ในโพสต์ใหม่
- URL ตอนเดิมคงเดิม: /journal/comics/gamedevmew-4koma-001/
- หน้ารวม /journal/comics/ จะแสดงซีรีส์เดียวโดยตรง หรือรายการซีรีส์เมื่อมีมากกว่าหนึ่ง
- หน้าซีรีส์ถาวร: /journal/comics/series/gamedevmew-4koma/
- ไม่มีภาพปกซีรีส์: ใช้กราฟิกชื่อซีรีส์ ไม่ตัดภาพตอนล่าสุดมาซ้ำ
- Thumbnail Display: contain = ภาพเต็ม, cover = เต็มกรอบและอาจตัดขอบ, ค่าอัตโนมัติใช้ contain เมื่อไม่มีภาพปก Comic เฉพาะ
- ชื่อภาพรองรับช่องว่าง ภาษาไทย และตัวอักษรทั่วไปในชุดที่ตรวจสอบได้; ไม่รองรับอักขระ URL พิเศษ เช่น % ? # หรือ backslash
- ระบบยังใช้ Node static generator และ Cloudflare configuration เดิม ไม่ต้องเปลี่ยน DNS หรือ Build command
- ตรวจสอบ npm test และ npm run build ก่อน merge master
