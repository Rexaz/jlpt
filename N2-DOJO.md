# สถานะ N2 Dojo

**21 ธันวาคม 2026** รุ่น 89 ซอร์ส `main` ที่ `c677d85` เผยแพร่แล้วทั้งสองเว็บ [ผลทดสอบและบันทึกการเผยแพร่](CHANGELOG.md)

- [GitHub Pages](https://rexaz.github.io/jlpt/) ไฟล์แอปที่ `216dc8b` ใช้ Supabase ตาราง `dojo_state` โค้ดเฉพาะเว็บนี้อยู่ใน `github-pages/`
- [Sites เวอร์ชัน 15](https://n2-dojo-th.rexazman.chatgpt.site/) ใช้บัญชี ChatGPT และ D1
- ตรวจภาพประกอบความหมาย 735 ตัว เปลี่ยน 108 ภาพ คงเดิม 627 ภาพ รายงานเทียบก่อนและหลังอยู่ในเครื่องที่ `Media/art-review/kanji-735.html` นอก Git
- เลือกธีมได้จากหน้าเข้าสู่ระบบ Pages หรือส่วนหัวแอป ค่าเริ่มต้นตามเครื่อง เมื่อเลือกเองจะจำแยกตามโดเมนและเบราว์เซอร์

[กลับหน้าเริ่มต้น](README.md) · [งานที่ต้องทำต่อ](NEXT.md)

**7 ธันวาคม 2026:** แตะคำภาษาญี่ปุ่นในประโยคและคำอธิบายเพื่อดูคำอ่านกับความหมายในป็อปอัพ ซอร์ส `main` ที่ `4f3d0ff` ชุดทดสอบผ่าน 93 ข้อ รายละเอียดใน [CHANGELOG.md](CHANGELOG.md)

**5 ธันวาคม 2026:** แก้คำอ่าน ระดับ คำตัวอย่าง และวิธีจำของคันจิ N5–N3 หลังตรวจทาน ซอร์ส `main` ที่ `68b056e` ชุดทดสอบผ่าน 78 ข้อ

**4 ธันวาคม 2026:** เพิ่มหน้า [คันจิ N5–N3 แบบหนังสือ](https://rexaz.github.io/jlpt/#kanjibook) 512 ตัว 32 บท ซอร์ส `main` ที่ `a47a3cb` ชุดทดสอบผ่าน 76 ข้อ รายละเอียดใน [CHANGELOG.md](CHANGELOG.md)

ตรวจซอร์สและรันชุดทดสอบเมื่อ 21 ธันวาคม 2026
เว็บที่เผยแพร่ [N2 Dojo](https://n2-dojo-th.rexazman.chatgpt.site/)

| ส่วนของแอป | สิ่งที่มี |
| --- | --- |
| คำศัพท์ | 1,778 รายการตาม OpenJLPT ชุดเร่งด่วน 241 คำมีความหมายและตัวอย่างแปลไทยครบ พร้อมแบบทดสอบรอบละ 10 ข้อ [เปิดคำศัพท์](https://n2-dojo-th.rexazman.chatgpt.site/#vocab) |
| คันจิ | [N2](https://n2-dojo-th.rexazman.chatgpt.site/#kanji) 398 ตัว มีภาพ 3 ขั้น 113 ตัวและภาพประกอบความหมาย 285 ตัว [ชุด 32 บท](https://n2-dojo-th.rexazman.chatgpt.site/#kanjibook) 512 ตัวมีภาพครบ รวม 848 ตัวไม่ซ้ำ |
| ไวยากรณ์ | ชุด OpenJLPT ครบ 123 รายการ และบทเสริม 5 รูปใน `public/data/grammar-n2-extra.json` (คอมมิต `997c3c3` รวมเข้า `main` แล้วและเผยแพร่ในเวอร์ชัน 12) มีคำอธิบายและตัวอย่างแปลไทย พร้อมแบบฝึกเลือกคำแปลรอบละ 10 ข้อ มีชุดโจทย์เติมคำเดิม 32 ข้อด้วย [เปิดชุด 123 รูป](https://n2-dojo-th.rexazman.chatgpt.site/#grammarfull) |
| ความคืบหน้า | บันทึกคะแนนและข้อที่ตอบผิด มีโหมดทบทวน ทำข้อสอบค้างต่อได้ ผู้ใช้ที่ลงชื่อเข้าใช้ซิงก์ผ่านบัญชี ส่วนผู้ใช้ทั่วไปเก็บข้อมูลในเบราว์เซอร์ |
| มือถือ | เพิ่มลงหน้าจอโฮมได้และรองรับการใช้งานบนหน้าจอขนาดเล็ก |

## ซอร์สและการตรวจงาน

- ซอร์สอยู่ที่ `/Users/rexaz/Documents/ChatGPT/Rexaz/jlpt-n2-dojo` บน `main` ไม่รวมไฟล์ CLAUDE.md ที่อยู่นอก Git
- ตรวจด้วย `npm run lint`, `npm test`, `./node_modules/.bin/tsc --noEmit`, `npm run build` และ `./node_modules/.bin/vite build -c vite.pages.config.ts` ผ่านทั้งหมด 95 ข้อ
- ข้อมูลอยู่ใน `public/data/` ภาพใหม่ใน `public/images/meanings/` ตั้งชื่อตาม Unicode เลขฐาน 16 เก็บต้นฉบับใน `Media/kanji-atlas/` นอก Git
- ตรวจการซิงก์ที่ `app/api/study/route.ts`, `db/study-progress.ts` และ `github-pages/use-study-sync-supabase.ts`
