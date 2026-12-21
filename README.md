# JLPT

หน้าเริ่มต้นสำหรับอ่านหนังสือ เตรียมสอบ N2 และทำงานต่อกับแอป N2 Dojo  
อัปเดต 21 ธันวาคม 2026 (เวลาญี่ปุ่น)

[เปิด N2 Dojo (แอปเรียน)](https://rexaz.github.io/jlpt/) · [เปิด N2 Hub (เอกสารและงาน)](https://rexaz.github.io/jlpt/hub/) · [เว็บบน Sites](https://n2-dojo-th.rexazman.chatgpt.site/)

เผยแพร่รุ่น 89 จาก `c677d85` บน GitHub Pages และ Sites เวอร์ชัน **15** วันที่ 21 ธันวาคม 2026

| ต้องการ | เปิดไฟล์ |
| --- | --- |
| หาหนังสือ แบบฝึก และสคริปต์ฟัง | [รายการหนังสือ](BOOKS.md) |
| หารูปไวยากรณ์ว่าอยู่ไฟล์ไหน หน้าไหน | [สารบัญไวยากรณ์](GRAMMAR-INDEX.md) |
| ดูว่ารูปไหนสำคัญ รูปไหนแอปยังไม่มี | [เทียบหนังสือกับแอป](GRAMMAR-VS-APP.md) |
| ดูว่าแอปขาดอะไรเทียบกับข้อสอบ และแผนปรับปรุง | [แผนปรับปรุงเนื้อหา](IMPROVEMENT-PLAN.md) |
| ดูสิ่งที่เปลี่ยนและงานเผยแพร่ที่รอทำ | [Changelog](CHANGELOG.md) |
| ดูสิ่งที่เสร็จแล้ว ตำแหน่งซอร์ส และวิธีตรวจแอป | [สถานะ N2 Dojo](N2-DOJO.md) |
| เลือกงานถัดไปและบันทึกความคืบหน้า | [งานที่ต้องทำต่อ](NEXT.md) |

สื่อ JLPT ไฟล์ Markdown และไฟล์ชั่วคราวจากงาน JLPT ให้เก็บใต้ `/Users/rexaz/Rexaz Drive/Projects/JLPT` ใช้โฟลเดอร์ย่อย `Media/` และ `Temp/` เมื่อต้องสร้างไฟล์ประเภทนั้น ซอร์สของ N2 Dojo อยู่ใน Git checkout ที่ระบุในหน้าสถานะ

## เว็บบน GitHub Pages

repo [Rexaz/jlpt](https://github.com/Rexaz/jlpt) สาขา `main` เผยแพร่ที่ https://rexaz.github.io/jlpt/ (GitHub Pages ฟรี)

- **ราก `/jlpt/` คือแอป N2 Dojo** (ไฟล์นิ่งที่สร้างจากซอร์สใน `/Users/rexaz/Documents/ChatGPT/Rexaz/jlpt-n2-dojo`) ล็อกอินด้วยอีเมลและรหัสผ่านของ Supabase ความคืบหน้าเก็บในตาราง `dojo_state` ซิงก์ทุกเครื่อง ต้องเข้าสู่ระบบก่อนเข้าเรียน
- **`/jlpt/hub/` คือ N2 Hub** อ่านไฟล์ `.md` ในโฟลเดอร์นี้ ติดตามงาน หนังสือ บันทึกการเรียน ใช้บัญชี Supabase เดียวกัน (ตาราง `hub_state`)
- ไฟล์ของ Dojo ที่รากเป็นผลจาก build ห้ามแก้มือ: `index.html`, `assets/`, `data/`, `images/`, `audio/`, `fonts/`, `icons/`, `manifest.webmanifest` ฯลฯ

อัปเดตแอป Dojo: ในโฟลเดอร์ซอร์สรัน `npm run build:pages` (สร้างและคัดลอกมาที่นี่) แล้วในโฟลเดอร์นี้รัน `git add -A && git commit -m "..." && git push` เว็บใหม่ขึ้นภายในประมาณ 1 นาที

อัปเดต Hub: แก้ไฟล์ `.md` (หรือโค้ดใน `hub/`) แล้ว commit และ push เหมือนกัน

PDF หนังสือและโฟลเดอร์ `N2/`, `Kanji/`, `Temp/` ถูกกันไว้ใน `.gitignore` ไม่ขึ้น GitHub ห้ามเอาออกจาก `.gitignore`

## คัดลอกไปเปิดแชตใหม่

เลือกเปิดโฟลเดอร์ JLPT เป็น workspace ของแชตใหม่ได้ หรือคัดลอกข้อความด้านล่างแล้วเติมงานที่ต้องการในบรรทัดสุดท้าย

```text
ช่วยทำงาน JLPT ต่อจากโฟลเดอร์ /Users/rexaz/Rexaz Drive/Projects/JLPT
อ่าน README.md, BOOKS.md, N2-DOJO.md, NEXT.md, IMPROVEMENT-PLAN.md และ CHANGELOG.md จากโฟลเดอร์นี้ก่อน เพื่อใช้รายการหนังสือ สถานะล่าสุด และงานที่รอส่งต่อเป็นบริบท
เก็บสื่อ ไฟล์ Markdown และไฟล์ชั่วคราวสำหรับงาน JLPT ไว้ใต้โฟลเดอร์นี้
ถ้าต้องแก้ N2 Dojo ให้ใช้ซอร์สที่ /Users/rexaz/Documents/ChatGPT/Rexaz/jlpt-n2-dojo และตรวจ Git กับข้อมูลจริงก่อนลงมือ
หลังทำงานเสร็จ ให้บันทึกผลและงานค้างใน NEXT.md บันทึกสิ่งที่เปลี่ยนใน CHANGELOG.md และอัปเดต N2-DOJO.md หากสถานะแอปเปลี่ยน
งานที่ต้องการทำต่อในแชตนี้: [ระบุงานที่ต้องการ]
```
