# LOTTO — คู่มือโปรเจ็กต์ (Google Apps Script)

> เอกสารนี้สรุปโครงสร้างและพฤติกรรมของระบบ เพื่ออ้างอิงภายหลังโดยไม่ต้องไล่อ่านโค้ดทั้งโปรเจ็กต์  
> **อัปเดตล่าสุด:** 2026-06-10 (V18 — แก้ modal รองรับมือถือ)

---

## 1. โปรแกรมนี้ทำอะไร

**ระบบบริหารหน้าตักโพยหวย (Single Operator Mode)** สำหรับผู้รับโพยรายใหญ่ที่รับยอดจากคนเดินโพยหลายคน แล้วต้อง:

1. **บันทึกโพย** — คีย์เลข 3 ตัว / 2 ตัว / วิ่ง พร้อมยอดเงิน แยกตามคนส่งโพยและงวด
2. **บริหารความเสี่ยง (หน้าตัก)** — คำนวณ 3 กลยุทธ์ว่าควรเก็บยอดเองเท่าไร ส่งต่อเจ้ามือใหญ่เท่าไร ภายใต้งบ Max Loss
3. **ส่งบิลเข้า LINE** — ดีด Flex Message เข้ากลุ่ม LINE อัตโนมัติ (บิลรายบุคคล, ใบตัดส่งเจ้าใหญ่, ใบเคลียร์รางวัล)
4. **ตรวจรางวัล** — กรอกเลข 3 ตัวบน + 2 ตัวล่าง แล้วคำนวณยอดเคลียร์เงินรายคนเดินโพย
5. **ตั้งค่าระบบ** — เรทจ่าย, งบหน้าตัก, เลขอั้น, เปิด/ปิดงวด, คอมมิชชั่นรายคน

ข้อมูลทั้งหมดเก็บใน **Google Spreadsheet** ที่ผูกกับ Apps Script นี้

---

## 2. โครงสร้างไฟล์

```
LOTTO/
├── รหัส.js          # Backend ทั้งหมด (server-side)
├── Index.html       # Frontend (UI + client-side JS)
├── appsscript.json  # ค่า config: timezone, webapp access
├── .clasp.json      # scriptId สำหรับ clasp
└── instructions.md  # เอกสารนี้
```

| ไฟล์ | บทบาท |
|------|--------|
| `รหัส.js` | API ฝั่ง server, อ่าน/เขียน Sheet, คำนวณความเสี่ยง, ส่ง LINE |
| `Index.html` | หน้าเว็บแอป 5 เมนู, เรียก `google.script.run` ไปยัง backend |
| `appsscript.json` | `timeZone: Asia/Bangkok`, webapp `ANYONE_ANONYMOUS` |

### Entry Points

| ฟังก์ชัน | ประเภท | หน้าที่ |
|---------|--------|--------|
| `doGet()` | Web App GET | เปิดหน้า `Index.html` |
| `doPost()` | LINE Webhook | รับ event จาก LINE Bot (คำสั่งข้อความ) |

---

## 3. Google Sheets ที่ใช้ (ชื่อชีตต้องตรง)

แอปผูกกับ Spreadsheet ที่ Apps Script นี้ bind อยู่

### `Target_Dates` — งวดหวย
| คอลัมน์ | ความหมาย |
|---------|----------|
| A | วันที่งวด (yyyy-MM-dd) |
| B | สถานะ: `Open` / `Closed` |

### `Settings` — ค่าระบบ (โครงสร้างล็อกตำแหน่ง)
| แถว | A (Key) | B (Value) | C (Lottery_Type) | D (Rate) |
|-----|---------|-----------|------------------|----------|
| 2 | Max_Loss | งบสูงสุด | 3ตัวบน | เรทจ่าย |
| 3 | | | 3ตัวโต๊ด | |
| 4 | Line_Access_Token | Token | 2ตัวบน | |
| 5 | Line_Target_ID | Group/User ID | 2ตัวล่าง | |
| 6 | | | วิ่งบน | |
| 7 | | | วิ่งล่าง | |

> `updateSystemSettings()` เขียนทับช่วง A2:D7 เสมอ — อย่าเปลี่ยนโครงสร้างชีต Settings โดยไม่แก้ backend

### `Users` — คนส่งโพย
| คอลัมน์ | ความหมาย |
|---------|----------|
| A | ชื่อคนส่งโพย |
| B | Line_User_ID (ยังไม่ใช้งานใน UI) |
| C | Commission_Rate (ทศนิยม เช่น 0.2 = 20%) |

### `Transactions_Log` — บันทึกโพยทุกรายการ
| คอลัมน์ | ชื่อ | ความหมาย |
|---------|------|----------|
| A | txId | รหัส TX_xxx |
| B | drawDate | วันงวด |
| C | type | ประเภทหวย (3ตัวบน, 3ตัวโต๊ด, 2ตัวบน, 2ตัวล่าง, วิ่งบน, วิ่งล่าง) |
| D | number | เลข (มี prefix `'` ป้องกัน Sheet ตัดเลขนำหน้า) |
| E | amount | ยอดซื้อ (gross) |
| F | netCost | ยอดสุทธิหลังหักคอมมิชชั่น = amount × (1 - commRate) |
| G | sellerName | ชื่อคนส่งโพย |

### `Hot_Numbers` — เลขอั้น (สร้างอัตโนมัติถ้ายังไม่มี)
| คอลัมน์ | ความหมาย |
|---------|----------|
| A | Draw_Date |
| B | Lottery_Type |
| C | Number |
| D | Condition: `ปิดรับ` หรือ `จ่ายครึ่ง` |

---

## 4. หน้า UI (Index.html)

แอปเป็น SPA สลับหน้าด้วย `switchPage()` มี navbar ล่าง 5 แท็บ

| แท็บ | page id | หน้าที่หลัก |
|------|---------|------------|
| 📝 ป้อนยอด | `input` | คีย์โพย, แก้/ลบรายการ, เลือกงวด+คนส่ง |
| 💰 สรุปยอด | `summary` | สรุปยอดรายคน, ส่งบิล LINE, ตรวจรางวัล |
| 📊 ความเสี่ยง | `dashboard` | เปรียบเทียบ 3 กลยุทธ์หน้าตัก, ส่งใบตัดส่ง LINE |
| ⚙️ ตั้งค่า | `settings` | เรท/งบ/LINE, เลขอั้น, เปิด-ปิดงวด |
| 👥 คนส่งโพย | `users` | CRUD รายชื่อ + คอมมิชชั่น |

### Frontend สำคัญ

- **UI:** Tailwind CSS v4 (CDN)
- **เรียก backend:** `google.script.run.withSuccessHandler(...).functionName(...)`
- **Modal มือถือ:** ใช้ `showAppAlert()` / `showAppConfirm()` แทน `alert()` / `confirm()` ของเบราว์เซอร์ (แก้ปัญหาไม่แสดงบนมือถือ/LINE in-app browser)

### ประเภทหวยที่รองรับ

| กลุ่ม UI | type ที่บันทึก | ช่องยอด 1 | ช่องยอด 2 |
|----------|---------------|-----------|-----------|
| 3ตัว | 3ตัวบน, 3ตัวโต๊ด | บน (ตรง) | โต๊ด |
| 2ตัว | 2ตัวบน, 2ตัวล่าง | บน | ล่าง |
| วิ่ง | วิ่งบน, วิ่งล่าง | วิ่งบน | วิ่งล่าง |

---

## 5. Backend API (รหัส.js) — แผนที่ฟังก์ชัน

### งวด / ตั้งค่า
| ฟังก์ชัน | เรียกจาก UI | หน้าที่ |
|---------|------------|--------|
| `getDrawDates()` | ทุกหน้า (โหลดครั้งแรก) | ดึงรายการงวด |
| `getSystemSettings()` | ตั้งค่า, คำนวณ | อ่าน Settings |
| `updateSystemSettings(...)` | บันทึกตั้งค่า | เขียน Settings |
| `addNewDrawDate(date)` | เปิดงวด | เพิ่มแถว Open |
| `closeDrawDate(date)` | ปิดงวด | เปลี่ยนเป็น Closed |

### คนส่งโพย
| ฟังก์ชัน | หน้าที่ |
|---------|--------|
| `getSellerList()` | รายชื่อสำหรับ dropdown |
| `getSellerListDetailed()` | รายชื่อ + คอมมิชชั่น |
| `addUpdateSeller(name, %)` | เพิ่ม/แก้คอมมิชชั่น |
| `deleteSellerRow(name)` | ลบรายชื่อ |
| `getSingleSellerCommission(name)` | ดึง rate ทศนิยม |

### โพย / เลขอั้น
| ฟังก์ชัน | หน้าที่ |
|---------|--------|
| `saveBatchTransactions(date, num, entries[], seller)` | บันทึกหลาย type พร้อมกัน, ตรวจเลขอั้นปิดรับ, ป้องกันงวด Closed |
| `getTransactionsByDate(date)` | ประวัติโพยงวด |
| `deleteTransaction(txId, date)` | ลบรายการ |
| `getHotNumbersByDate(date)` | รายการเลขอั้น |
| `saveHotNumber(...)` | เพิ่ม/อัปเดตเลขอั้น |
| `deleteHotNumberRow(rowIndex, date)` | ลบเลขอั้น |

### รายงาน / ความเสี่ยง
| ฟังก์ชัน | หน้าที่ |
|---------|--------|
| `getSellerSummaryReport(date)` | สรุปยอดรายคน (gross, discount, net) |
| `processLotteryRisk(date)` | คำนวณ 3 กลยุทธ์คู่ขนาน |

### LINE
| ฟังก์ชัน | หน้าที่ |
|---------|--------|
| `sendLineTestMessage(token, targetId)` | ทดสอบส่ง "ทดสอบ" |
| `exportConsolidatedAllSellersToLine(date, strategyKey)` | ส่งสรุปรวมทุกคน (ยอดดิบ ไม่หัก %) แยกส่งเจ้า/เก็บเอง จำนวนเต็ม (Flex) |
| `executeExportStrategy(date, stratName, detailsJson)` | ส่งใบตัดส่งเจ้าใหญ่ตามกลยุทธ์ (Flex) |
| `exportSingleSellerBillToLine(date, seller)` | ส่งบิลโพยดิบรายคน (Flex) |
| `processDrawResultsAndSendLine(date, top3, bottom2)` | ตรวจรางวัล + ส่งใบเคลียร์รายคน (Flex) |

### LINE Webhook (`doPost`)
คำสั่งข้อความในกลุ่ม (case-insensitive สำหรับ help):

| คำสั่ง | ผลลัพธ์ |
|--------|---------|
| (บอทถูกเชิญเข้ากลุ่ม) | ส่ง Group ID |
| `ขอไอดีกลุ่ม` | ส่ง Group ID |
| `ขอลิงก์แอป` / `ขอลิงก์` / `ป้อน` | ส่ง URL Web App |
| `help` / `ช่วยเหลือ` | ส่งคู่มือคำสั่ง |

---

## 6. ตรรกะธุรกิจสำคัญ

### คอมมิชชั่น
- เก็บในชีตเป็น **ทศนิยม** (20% → 0.2)
- UI แสดงเป็น **เปอร์เซ็นต์** (×100 ตอนอ่าน, ÷100 ตอนบันทึก)
- `netCost` บันทึกตอนคีย์โพย = `amount × (1 - commRate)`

### เลขอั้น
- `ปิดรับ` → ห้ามบันทึกโพย (throw Error)
- `จ่ายครึ่ง` → ใช้เรทจ่าย × 0.5 ตอนคำนวณความเสี่ยง

### 3 กลยุทธ์หน้าตัก (`processLotteryRisk`)

รวมยอดโพยตาม `type_number` แล้วคำนวณแต่ละกลยุทธ์:

1. **ตัดยอดนิ่งรายตัวเลข (Static Limit)** — `maxHold = maxLoss / rate` ต่อเลข
2. **เฉลี่ยพูลผันแปร (Dynamic Pool)** — `maxHold = (maxLoss + totalNetVolume) / rate`
3. **คัดส่งเลขดังกระจุก (Selective Hedging)** — เลขที่ `amount × rate > maxLoss × 0.3` ส่งทั้งหมด, เลขอื่นใช้พูล

แต่ละกลยุทธ์คืนค่า: `revenue`, `worst` (กรณีแย่สุด), `totalSend`, `details[]`

### ตรวจรางวัล (`processDrawResultsAndSendLine`)

อินพุต: เลข 3 ตัวบน, 2 ตัวล่าง

| ประเภท | เงื่อนไขถูก |
|--------|------------|
| 3ตัวบน | ตรงกับ top3 |
| 3ตัวโต๊ด | อยู่ใน permutation 6 แบบของ top3 |
| 2ตัวบน | ตรงกับ 2 หลักท้ายของ top3 |
| 2ตัวล่าง | ตรงกับ bottom2 |
| วิ่งบน | เลข 1 หลักปรากฏใน top3 |
| วิ่งล่าง | เลข 1 หลักปรากฏใน bottom2 |

ยอดเคลียร์ต่อคน: `finalSettle = totalNetCost - totalWinPay`
- ≥ 0 → คนเดินโพยต้องส่งเงินให้เรา
- < 0 → เราต้องจ่ายรางวัลให้คนเดินโพย

---

## 7. การ Deploy (clasp)

```bash
cd LOTTO
clasp push                              # อัปโหลดโค้ด
clasp deploy -i <DEPLOYMENT_ID> -d "คำอธิบาย"   # อัปเดต deployment เดิม (URL ไม่เปลี่ยน)
clasp deployments                       # ดูรายการ deployment
```

### ข้อมูลโปรเจ็กต์ปัจจุบัน

| รายการ | ค่า |
|--------|-----|
| Script ID | `1CveNfQOphDhdctTYJuBP4SppCJcq5B_FPV9mxByfJ2T2ApioxS7iS-J8` |
| Deployment ID (production ล่าสุด) | `AKfycbyTdHedOSoz75nSU9J-wgwLDSgMl-izm2iQtj1UiXAkcPDU5otzZwJOt_CFhdCBUWyc` |
| Web App URL | `https://script.google.com/macros/s/AKfycbyTdHedOSoz75nSU9J-wgwLDSgMl-izm2iQtj1UiXAkcPDU5otzZwJOt_CFhdCBUWyc/exec` |
| Version ล่าสุดที่ deploy | @19 (V18 - แก้ modal รองรับมือถือ) |

> สร้าง deployment ใหม่ (`clasp deploy` ไม่มี `-i`) จะได้ URL ใหม่ — ระวังลิงก์ใน LINE Bot จะไม่ตรง

### ตั้งค่า LINE Webhook
- Deploy แอปเป็น Web App (execute as: USER_DEPLOYING, access: Anyone)
- ตั้ง Webhook URL ของ LINE Messaging API ชี้ไปที่ URL เดียวกัน (ใช้ `doPost`)
- ใส่ Channel Access Token + Target ID (Group ID) ในหน้าตั้งค่าแอป

---

## 8. ข้อจำกัด / จุดระวัง

1. **งวด Closed** — ห้ามบันทึกโพยเพิ่ม (`saveBatchTransactions` throw error)
2. **โครงสร้างชีต Settings** — backend เขียนล็อกตำแหน่ง A2:D7
3. **เลขในชีต** — ใส่ prefix `'` ตอน append ป้องกัน Sheet แปลงเลข
4. **มือถือ** — ห้ามใช้ `alert()` / `confirm()` ใช้ `showAppAlert` / `showAppConfirm` เท่านั้น
5. **Performance** — อ่าน Sheet ทีละช่วงด้วย `getLastRow()` ไม่ใช้ `getDataRange()` ทั้งชีต (ออกแบบมาเพื่อความเร็ว)
6. **Timezone** — ใช้ `Asia/Bangkok` ทุกที่ที่ format วันที่

---

## 9. แนวทางแก้ไขในอนาคต (สำหรับ AI / นักพัฒนา)

เมื่อแก้โครงสร้าง ให้อัปเดตเอกสารนี้ด้วยเสมอ โดยเฉพาะ:

- [ ] เพิ่ม/ลบชื่อชีตหรือคอลัมน์
- [ ] เพิ่มเมนู UI หรือเปลี่ยน `switchPage` pages
- [ ] เพิ่มฟังก์ชัน `google.script.run` ใหม่ → บันทึกในตาราง API ข้างบน
- [ ] เปลี่ยน deployment ID หรือ logic กลยุทธ์ความเสี่ยง
- [ ] เปลี่ยนวิธีแจ้งเตือน UI (modal)

### ไฟล์ที่มักต้องแก้คู่กัน

| งาน | ไฟล์ |
|-----|------|
| เพิ่มฟีเจอร์ UI | `Index.html` |
| เพิ่ม logic / Sheet | `รหัส.js` |
| เปลี่ยน permission webapp | `appsscript.json` |

---

## 10. Changelog

| วันที่ | เวอร์ชัน | การเปลี่ยนแปลง |
|--------|---------|----------------|
| 2026-06-10 | V20 (@21) | สรุปรวมทุกคน: 3 คอลัมน์ เต็ม/เจ้า(แดง)/เก็บ(เขียว) |
| 2026-06-10 | V19 | เพิ่มส่งสรุปรวมทุกคนเข้า LINE (ยอดดิบ ไม่หัก %) หน้าสรุปยอด |
| 2026-06-10 | V18 (@19) | แทน `alert`/`confirm` ด้วย HTML modal รองรับมือถือ |
