// =========================================================================
// ⚙️ ระบบหลังบ้านคุมโพยและบริหารหน้าตัก (เวอร์ชันคำนวณหักลบหนี้ & ล็อกตรงชีตพี่ไท)
// =========================================================================

// 🌐 ฟังก์ชันหลักในการเปิดหน้ากากเว็บแอป (Web App Entry Point)
function doGet(e) {
  return HtmlService.createTemplateFromFile('Index')
      .evaluate()
      .setTitle('ระบบคุมโพยและบริหารหน้าตัก (Single Operator)')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
      .addMetaTag('viewport', 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no');
}

// 🔍 ฟังก์ชันพิเศษดักจับและส่งรหัส Group ID ออกหน้าแชทกลุ่มอัตโนมัติ
// 🔍 ฟังก์ชัน Webhook ดักจับคำสั่งในไลน์กลุ่ม (เพิ่มระบบพ่นลิงก์แอปอัตโนมัติ)
// 🔍 ฟังก์ชัน Webhook ดักจับคำสั่งในไลน์กลุ่ม (เพิ่มคำสั่ง help สรุปเมนูคำสั่งทั้งหมด)
function doPost(e) {
  try {
    var json = JSON.parse(e.postData.contents);
    var event = json.events[0];
    
    var settings = getSystemSettings();
    var token = settings.lineAccessToken;
    if (!token) return;

    var replyToken = event.replyToken;
    var userMessage = "";

    // 1. ถ้าบอทโดนลากเข้ากลุ่มปั๊บ ให้บอทประกาศรหัสกลุ่มทันที
    if (event.type === "join" && event.source.type === "group") {
      var targetGroupId = event.source.groupId;
      userMessage = "🟢 บอทเข้าร่วมกลุ่มสำเร็จแล้วครับพี่ไท!\n\n📌 นี่คือรหัส Group ID ของกลุ่มนี้:\n" + targetGroupId + "\n\n(ให้ก๊อปปี้รหัสตัว C ด้านบนนี้ ไปวางในช่อง Target ID หน้าตั้งค่าแอปได้เลยครับ)";
    }
    
    // 2. ดักจับข้อความพิมพ์สั่งงานกลางกลุ่มแชท
    if (event.type === "message" && event.message.type === "text") {
      var txt = event.message.text.trim().toLowerCase(); // ปรับให้รองรับการพิมพ์ help ตัวเล็กหรือตัวใหญ่ก็ได้
      
      // คำสั่ง: ขอรหัสไอดีกลุ่ม
      if (txt === "ขอไอดีกลุ่ม") {
        userMessage = "📌 นี่คือรหัส Group ID ของกลุ่มนี้ครับ:\n" + event.source.groupId;
      }
      
      // คำสั่ง: เรียกเอาลิงก์แอปคีย์โพยล่าสุด
      else if (txt === "ขอลิงก์แอป" || txt === "ขอลิงก์" || txt === "ป้อน") {
        var appUrl = ScriptApp.getService().getUrl(); 
        userMessage = "📝 ลิงก์ระบบคุมโพยหวย (เวอร์ชันล่าสุด) ประจำกลุ่มเราครับพี่ไท\n\n" + 
                      "👉 จิ้มเปิดแอปที่นี่ได้เลย:\n" + appUrl + "\n\n" +
                      "💡 คำแนะนำ: แนะนำให้เปิดคีย์บนมือถือผ่านแอป LINE ได้เลยครับระบบขยายเต็มจอเรียบร้อย";
      }
      
      // 🟢 คำสั่งใหม่: พิมพ์ "help" หรือ "ช่วยเหลือ" เพื่อกางคู่มือคำสั่งทั้งหมดของระบบ
      else if (txt === "help" || txt === "ช่วยเหลือ") {
        userMessage = "📖 [คู่มือแนะนำคำสั่งระบบบอทคุมโพย]\n" +
                      "พี่ไทและทีมงานสามารถพิมพ์คีย์เวิร์ดคำสั่งเหล่านี้ลงในกลุ่มแชทได้เลยครับ:\n\n" +
                      "📌 หมวดเรียกใช้งานระบบ\n" +
                      "• พิมพ์ 'ป้อน' หรือ 'ขอลิงก์' ➡️ เรียกเอาลิงก์หน้าแอปคีย์โพยเวอร์ชันล่าสุด\n\n" +
                      "📌 หมวดตั้งค่าระบบ\n" +
                      "• พิมพ์ 'ขอไอดีกลุ่ม' ➡️ ดึงรหัส Group ID (ตัว C) เพื่อเอาไปใส่ในช่องหน้าตั้งค่า\n\n" +
                      "📌 หมวดช่วยเหลือ\n" +
                      "• พิมพ์ 'help' หรือ 'ช่วยเหลือ' ➡️ แสดงรายการคำสั่งทั้งหมดนี้อีกครั้ง\n\n" +
                      "📊 ส่วนการ 'สรุปบิลรายบุคคล' และ 'ใบตรวจรางวัลเคลียร์เงิน' พี่สามารถกดสั่งงานผ่านหน้าจอมือถือในเมนู 'สรุปยอด' บอทจะดีดข้อความ Flex Message เข้ากลุ่มนี้ให้เองโดยอัตโนมัติครับ";
      }
    }

    // สั่งยิงข้อความตอบกลับเข้าไลน์กลุ่มอัตโนมัติ
    if (userMessage !== "") {
      var url = "https://api.line.me/v2/bot/message/reply";
      var payload = {
        "replyToken": replyToken,
        "messages": [{ "type": "text", "text": userMessage }]
      };
      var options = {
        "method": "post",
        "contentType": "application/json",
        "headers": { "Authorization": "Bearer " + token },
        "payload": JSON.stringify(payload)
      };
      UrlFetchApp.fetch(url, options);
    }
  } catch(err) {}
}

// 1. ดึงรายชื่อวันงวดหวยออกทั้งหมดจากแถบ Target_Dates
function getDrawDates() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(); 
  var sheet = ss.getSheetByName("Target_Dates"); 
  if (!sheet) return [];
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];
  
  var data = sheet.getRange(2, 1, lastRow - 1, 2).getValues(); 
  var dates = [];
  var tz = Session.getScriptTimeZone();
  
  for (var i = 0; i < data.length; i++) {
    if (data[i][0] && data[i][0] !== "") {
      try {
        var formattedDate = Utilities.formatDate(new Date(data[i][0]), tz, "yyyy-MM-dd");
        if (formattedDate !== "1970-01-01" && formattedDate !== "Invalid Date") { 
          dates.push({ date: formattedDate, status: data[i][1] || "Open" });
        }
      } catch(e) {}
    }
  }
  return dates.sort((a, b) => new Date(b.date) - new Date(a.date));
}

// 2. ดึงค่าระบบเชื่อมสัมพันธ์ตรงตามผังตารางหน้า Settings ตัวจริงของพี่ไท
function getSystemSettings() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("Settings");
  var settings = { maxLoss: 100000, lineAccessToken: "", lineTargetId: "", payouts: { "3ตัวบน": 500, "3ตัวโต๊ด": 100, "2ตัวบน": 70, "2ตัวล่าง": 70, "วิ่งบน": 3, "วิ่งล่าง": 4 } };
  if (!sheet) return settings;
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return settings;
  
  var data = sheet.getRange(2, 1, lastRow - 1, 4).getValues();
  for (var i = 0; i < data.length; i++) {
    var key = String(data[i][0]).trim();
    var val = data[i][1]; 
    var type = String(data[i][2]).trim(); 
    var rate = data[i][3];
    
    // เคลียร์ล็อกอ่านข้อมูลฝั่งซ้าย (คอลัมน์ A-B)
    if (key === "Max_Loss") settings.maxLoss = isNaN(Number(val)) ? 100000 : Number(val);
    if (key === "Line_Access_Token") settings.lineAccessToken = String(val).trim();
    if (key === "Line_Target_ID") settings.lineTargetId = String(val).trim();
    
    // เคลียร์ล็อกอ่านราคาจ่ายฝั่งขวา (คอลัมน์ C-D)
    if (type && type !== "" && type !== "undefined" && type !== "Lottery_Type") {
      settings.payouts[type] = isNaN(Number(rate)) ? 0 : Number(rate);
    }
  }
  return settings;
}

// 3. บันทึกหน้า Settings แบบล็อกแกนตรงพิกัดเดิม ไม่ให้โครงสร้างเบี้ยว
function updateSystemSettings(maxLoss, lineAccessToken, lineTargetId, p3Top, p3Tod, p2Top, p2Bottom, pWingTop, pWingBottom) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("Settings"); 
  if (!sheet) return "❌ ไม่พบหน้าชีต Settings";
  sheet.getRange(2, 1, 6, 4).clearContent();
  sheet.getRange("A2:D7").setValues([
    ["Max_Loss", Number(maxLoss), "3ตัวบน", Number(p3Top)], 
    ["", "", "3ตัวโต๊ด", Number(p3Tod)], 
    ["Line_Access_Token", String(lineAccessToken).trim(), "2ตัวบน", Number(p2Top)],
    ["Line_Target_ID", String(lineTargetId).trim(), "2ตัวล่าง", Number(p2Bottom)], 
    ["", "", "วิ่งบน", Number(pWingTop)],
    ["", "", "วิ่งล่าง", Number(pWingBottom)]
  ]);
  return "💾 บันทึกการตั้งค่าระบบเรียบร้อย!";
}

function addNewDrawDate(newDateStr) { 
  var ss = SpreadsheetApp.getActiveSpreadsheet(); 
  var sheet = ss.getSheetByName("Target_Dates");
  if (sheet) { sheet.appendRow([newDateStr, "Open"]); } 
  return getDrawDates(); 
}

function closeDrawDate(dateStr) { 
  var ss = SpreadsheetApp.getActiveSpreadsheet(); 
  var sheet = ss.getSheetByName("Target_Dates");
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return getDrawDates();
  
  var data = sheet.getRange(2, 1, lastRow - 1, 1).getValues(); 
  var tz = Session.getScriptTimeZone();
  for (var i = 0; i < data.length; i++) { 
    if (data[i][0]) { 
      var rowDate = Utilities.formatDate(new Date(data[i][0]), tz, "yyyy-MM-dd");
      if (rowDate === dateStr) { 
        sheet.getRange(i + 2, 2).setValue("Closed"); 
        break; 
      } 
    } 
  } 
  return getDrawDates();
}

// ================= ระบบจัดการรายชื่อคนส่งโพยและค่าคอมมิชชันรายบุคคล =================
function getSellerList() { 
  var ss = SpreadsheetApp.getActiveSpreadsheet(); 
  var sheet = ss.getSheetByName("Users"); 
  var sellers = [];
  if (!sheet) return ["ทั่วไป"]; 
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return ["ทั่วไป"];
  
  var data = sheet.getRange(2, 1, lastRow - 1, 1).getValues(); 
  for (var i = 0; i < data.length; i++) { 
    if (data[i][0] && String(data[i][0]).trim() !== "") { 
      sellers.push(String(data[i][0]).trim()); 
    } 
  } 
  return sellers.length > 0 ? sellers : ["ทั่วไป"]; 
}

function getSellerListDetailed() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(); 
  var sheet = ss.getSheetByName("Users"); 
  var sellers = [];
  if (!sheet) return []; 
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];
  
  var data = sheet.getRange(2, 1, lastRow - 1, 3).getValues(); 
  for (var i = 0; i < data.length; i++) { 
    if (data[i][0] && String(data[i][0]).trim() !== "") { 
      var rawComm = Number(data[i][2]);
      var finalCommPercent = isNaN(rawComm) ? 0 : rawComm * 100; 
      sellers.push({
        name: String(data[i][0]).trim(),
        lineId: data[i][1] ? String(data[i][1]).trim() : "",
        commission: finalCommPercent
      }); 
    } 
  } 
  return sellers;
}

function addUpdateSeller(sellerName, commissionPercent) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("Users");
  if (!sheet) {
    sheet = ss.insertSheet("Users");
    sheet.appendRow(["รายชื่อคนส่งโพย", "Line_User_ID", "Commission_Rate"]);
  }
  var lastRow = sheet.getLastRow();
  var commRate = Number(commissionPercent) / 100; 
  if (isNaN(commRate)) commRate = 0;
  
  if (lastRow > 1) {
    var data = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (var i = 0; i < data.length; i++) {
      if (String(data[i][0]).trim() === sellerName) {
        sheet.getRange(i + 2, 3).setValue(commRate);
        return { msg: "🔄 อัปเดตค่าคอมมิชชันของ [" + sellerName + "] เรียบร้อย!", sellers: getSellerListDetailed() };
      }
    }
  }
  sheet.appendRow([sellerName, "", commRate]);
  return { msg: "➕ เพิ่มรายชื่อคนส่งโพยและตั้งค่าคอมมิชชันสำเร็จ!", sellers: getSellerListDetailed() };
}

function deleteSellerRow(sellerName) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("Users");
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return getSellerListDetailed();
  
  var data = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (var i = 0; i < data.length; i++) {
    if (String(data[i][0]).trim() === sellerName) {
      sheet.deleteRow(i + 2);
      break;
    }
  }
  return getSellerListDetailed();
}

function getSingleSellerCommission(sellerName) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("Users");
  if (!sheet) return 0;
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return 0;
  
  var data = sheet.getRange(2, 1, lastRow - 1, 3).getValues();
  for (var i = 0; i < data.length; i++) {
    if (String(data[i][0]).trim() === sellerName) {
      var val = Number(data[i][2]);
      return isNaN(val) ? 0 : val;
    }
  }
  return 0; 
}

// ================= รายงานสรุปยอดบัญชีรายย่อยประจำงวด (ล้างท่อเร่งสปีด) =================
function getSellerSummaryReport(selectedDate) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("Transactions_Log");
  if (!sheet) return [];
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];
  
  var summaryMap = {};
  var sellerWithComm = getSellerListDetailed();
  var commMap = {};
  sellerWithComm.forEach(function(s) { commMap[s.name] = s.commission / 100; });
  
  var data = sheet.getRange(2, 1, lastRow - 1, 7).getValues();
  var tz = Session.getScriptTimeZone();
  
  for (var i = 0; i < data.length; i++) {
    if (!data[i][1] || data[i][1] === "") continue;
    try {
      var rowDate = Utilities.formatDate(new Date(data[i][1]), tz, "yyyy-MM-dd");
      if (rowDate === selectedDate) {
        var seller = data[i][6] ? String(data[i][6]).trim() : "ทั่วไป";
        var amount = Number(data[i][4]) || 0;
        if (!summaryMap[seller]) summaryMap[seller] = 0;
        summaryMap[seller] += amount;
      }
    } catch(e) {}
  }
  
  var reportRows = [];
  for (var name in summaryMap) {
    var gross = summaryMap[name];
    var specificCommRate = commMap[name] !== undefined && !isNaN(commMap[name]) ? commMap[name] : 0;
    var discount = gross * specificCommRate;
    var net = gross - discount;
    reportRows.push({
      sellerName: name,
      totalAmount: gross,
      discountAmount: discount,
      netAmount: net,
      commPercent: specificCommRate * 100
    });
  }
  return reportRows;
}

// ================= ระบบบริหารจัดการเลขอั้น / เลขจ่ายครึ่ง =================
function getHotNumbersSheet() { 
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("Hot_Numbers"); 
  if (!sheet) { 
    sheet = ss.insertSheet("Hot_Numbers"); 
    sheet.appendRow(["Draw_Date", "Lottery_Type", "Number", "Condition"]); 
  } 
  return sheet;
}

function getHotNumbersByDate(drawDate) { 
  var sheet = getHotNumbersSheet(); 
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return []; 
  
  var data = sheet.getRange(2, 1, lastRow - 1, 4).getValues(); 
  var filtered = [];
  var tz = Session.getScriptTimeZone();
  for (var i = 0; i < data.length; i++) { 
    if (data[i][0] && Utilities.formatDate(new Date(data[i][0]), tz, "yyyy-MM-dd") === drawDate) { 
      filtered.push({ type: data[i][1], number: String(data[i][2]), condition: data[i][3], rowIndex: i + 2 });
    } 
  } 
  return filtered; 
}

function saveHotNumber(drawDate, type, number, condition) { 
  var sheet = getHotNumbersSheet(); 
  var lastRow = sheet.getLastRow();
  var tz = Session.getScriptTimeZone();
  
  if (lastRow > 1) {
    var data = sheet.getRange(2, 1, lastRow - 1, 3).getValues();
    for (var i = 0; i < data.length; i++) { 
      var rDate = Utilities.formatDate(new Date(data[i][0]), tz, "yyyy-MM-dd");
      if (rDate === drawDate && String(data[i][1]) === type && String(data[i][2]) === number) { 
        sheet.getRange(i + 2, 4).setValue(condition); 
        return getHotNumbersByDate(drawDate);
      } 
    } 
  }
  sheet.appendRow([drawDate, type, "'" + number, condition]); 
  return getHotNumbersByDate(drawDate); 
}

function deleteHotNumberRow(rowIndex, drawDate) { 
  var sheet = getHotNumbersSheet(); 
  sheet.deleteRow(rowIndex);
  return getHotNumbersByDate(drawDate); 
}

// ================= ระบบบันทึกโพยย่อยแบบ Batch เพื่อความเร็วสูงสุด =================
function saveBatchTransactions(drawDate, number, entries, sellerName) {
  var ss = SpreadsheetApp.getActiveSpreadsheet(); 
  var dates = getDrawDates();
  var currentDraw = dates.find(d => d.date === drawDate);
  if (currentDraw && currentDraw.status === "Closed") { 
    throw new Error("งวดนี้ปิดรับโพยไปแล้ว ไม่สามารถกรอกเลขเพิ่มได้");
  }
  
  var hotList = getHotNumbersByDate(drawDate); 
  var hotMap = {}; 
  hotList.forEach(function(h) { hotMap[h.type + "_" + h.number] = h.condition; });
  
  for (var i = 0; i < entries.length; i++) { 
    var amt = Number(entries[i].amount);
    if (amt > 0) { 
      var checkKey = entries[i].type + "_" + number;
      if (hotMap[checkKey] === "ปิดรับ") { 
        throw new Error("❌ เลข [" + number + "] ในประเภท " + entries[i].type + " ถูกตั้งเป็น 'เลขอั้นปิดรับ' ประจำงวดนี้แล้ว");
      } 
    } 
  }
  
  var comRate = getSingleSellerCommission(sellerName); 
  var sheet = ss.getSheetByName("Transactions_Log");
  
  var rowsToAppend = [];
  var timestamp = new Date().getTime();
  
  entries.forEach(function(item) { 
    var amt = Number(item.amount); 
    if (amt > 0) { 
      var txId = "TX_" + timestamp + "_" + Math.floor(Math.random() * 1000); 
      var netCost = amt * (1 - comRate); 
      rowsToAppend.push([txId, drawDate, item.type, "'" + number, amt, netCost, sellerName]); 
    } 
  });
  
  if (rowsToAppend.length > 0) {
    var lastRow = sheet.getLastRow();
    sheet.getRange(lastRow + 1, 1, rowsToAppend.length, 7).setValues(rowsToAppend);
  }
  
  return getTransactionsByDate(drawDate);
}

function deleteTransaction(txId, drawDate) { 
  var ss = SpreadsheetApp.getActiveSpreadsheet(); 
  var sheet = ss.getSheetByName("Transactions_Log"); 
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return getTransactionsByDate(drawDate);
  
  var data = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (var i = 0; i < data.length; i++) { 
    if (data[i][0] === txId) { 
      sheet.deleteRow(i + 2); 
      break;
    } 
  } 
  return getTransactionsByDate(drawDate); 
}

function getTransactionsByDate(selectedDate) {
  var ss = SpreadsheetApp.getActiveSpreadsheet(); 
  var sheet = ss.getSheetByName("Transactions_Log");
  var filtered = []; 
  if (!sheet) return filtered;
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return filtered;
  
  var data = sheet.getRange(2, 1, lastRow - 1, 7).getValues();
  var tz = Session.getScriptTimeZone();
  
  for (var i = data.length - 1; i >= 0; i--) {
    if (!data[i][1] || data[i][1] === "") continue;
    try {
      var rowDate = Utilities.formatDate(new Date(data[i][1]), tz, "yyyy-MM-dd"); 
      var rowUser = data[i][6] ? String(data[i][6]).trim() : "ทั่วไป";
      if (rowDate === selectedDate) { 
        filtered.push({ txId: data[i][0], type: data[i][2], number: String(data[i][3]), amount: data[i][4], user: rowUser });
      }
    } catch(e) {}
  }
  return filtered;
}

// ================= ระบบคำนวณ 3 กลยุทธ์คู่ขนาน =================
function processLotteryRisk(selectedDate) {
  var ss = SpreadsheetApp.getActiveSpreadsheet(); 
  var settings = getSystemSettings();
  var logSheet = ss.getSheetByName("Transactions_Log"); 
  var summaryMap = {};
  var hotList = getHotNumbersByDate(selectedDate); 
  var hotMap = {};
  hotList.forEach(function(h) { hotMap[h.type + "_" + h.number] = h.condition; });

  var sellerWithComm = getSellerListDetailed();
  var commMap = {};
  sellerWithComm.forEach(function(s) { commMap[s.name] = s.commission / 100; });

  if (logSheet) {
    var lastRow = logSheet.getLastRow();
    if (lastRow > 1) {
      var logData = logSheet.getRange(2, 1, lastRow - 1, 7).getValues();
      var tz = Session.getScriptTimeZone();
      for (var j = 0; j < logData.length; j++) {
        if (!logData[j][1] || logData[j][1] === "") continue;
        try {
          if (Utilities.formatDate(new Date(logData[j][1]), tz, "yyyy-MM-dd") === selectedDate) {
            var type = String(logData[j][2]).trim();
            var num = String(logData[j][3]).trim(); 
            var amount = Number(logData[j][4]); 
            var sName = logData[j][6] ? String(logData[j][6]).trim() : "ทั่วไป";
            var uComm = commMap[sName] !== undefined && !isNaN(commMap[sName]) ? commMap[sName] : 0;
            
            var mapKey = type + "_" + num;
            if (!summaryMap[mapKey]) { 
              summaryMap[mapKey] = { type: type, number: num, totalAmount: 0, totalNetRevenue: 0 };
            }
            summaryMap[mapKey].totalAmount += amount;
            summaryMap[mapKey].totalNetRevenue += (amount * (1 - uComm));
          }
        } catch(e) {}
      }
    }
  }
  
  var totalNetVolume = 0;
  for (var key in summaryMap) { totalNetVolume += summaryMap[key].totalNetRevenue; }
  var estimatedPoolFund = settings.maxLoss + totalNetVolume;

  // --- กลยุทธ์ที่ 1: Static Limit ---
  var s1Revenue = 0; var s1Details = [];
  for (var key in summaryMap) {
    var item = summaryMap[key]; 
    var rate = settings.payouts[item.type] || 1;
    if (hotMap[item.type + "_" + item.number] === "จ่ายครึ่ง") { rate = rate * 0.5; }
    var maxHold = settings.maxLoss / rate; 
    var holdPercent = item.totalAmount > 0 ? Math.min(item.totalAmount, maxHold) / item.totalAmount : 1;
    var holdNetRevenue = item.totalNetRevenue * holdPercent;
    var sendWholesalerAmount = Math.max(0, item.totalAmount - maxHold);
    
    s1Revenue += holdNetRevenue;
    s1Details.push({ type: item.type, number: item.number, totalAmount: item.totalAmount, holdAmount: Math.min(item.totalAmount, maxHold), sendWholesaler: sendWholesalerAmount, maxPay: Math.min(item.totalAmount, maxHold) * rate });
  }
  var s1Worst = s1Revenue; if(s1Details.length > 0) { var m = Infinity; s1Details.forEach(d => { var out = s1Revenue - d.maxPay; if(out < m) m = out; }); s1Worst = m; }

  // --- กลยุทธ์ที่ 2: Dynamic Pool ---
  var s2Revenue = 0; var s2Details = [];
  for (var key in summaryMap) {
    var item = summaryMap[key]; 
    var rate = settings.payouts[item.type] || 1;
    if (hotMap[item.type + "_" + item.number] === "จ่ายครึ่ง") { rate = rate * 0.5; }
    var maxHold = estimatedPoolFund / rate; 
    var holdPercent = item.totalAmount > 0 ? Math.min(item.totalAmount, maxHold) / item.totalAmount : 1;
    var holdNetRevenue = item.totalNetRevenue * holdPercent;
    var sendWholesalerAmount = Math.max(0, item.totalAmount - maxHold);
    
    s2Revenue += holdNetRevenue;
    s2Details.push({ type: item.type, number: item.number, totalAmount: item.totalAmount, holdAmount: Math.min(item.totalAmount, maxHold), sendWholesaler: sendWholesalerAmount, maxPay: Math.min(item.totalAmount, maxHold) * rate });
  }
  var s2Worst = s2Revenue; if(s2Details.length > 0) { var m = Infinity; s2Details.forEach(d => { var out = s2Revenue - d.maxPay; if(out < m) m = out; }); s2Worst = m; }

  // --- กลยุทธ์ที่ 3: Selective Hedging ---
  var s3Revenue = 0; var s3Details = [];
  for (var key in summaryMap) {
    var item = summaryMap[key]; 
    var rate = settings.payouts[item.type] || 1;
    if (hotMap[item.type + "_" + item.number] === "จ่ายครึ่ง") { rate = rate * 0.5; }
    var isHotNumber = (item.totalAmount * rate) > (settings.maxLoss * 0.3); 
    var holdAmount = 0; var sendWholesalerAmount = item.totalAmount; var holdNetRevenue = 0;
    
    if (!isHotNumber) { 
      var maxHold = estimatedPoolFund / rate; 
      holdAmount = Math.min(item.totalAmount, maxHold);
      sendWholesalerAmount = Math.max(0, item.totalAmount - maxHold);
      var holdPercent = item.totalAmount > 0 ? holdAmount / item.totalAmount : 1;
      holdNetRevenue = item.totalNetRevenue * holdPercent;
    }
    s3Revenue += holdNetRevenue;
    s3Details.push({ type: item.type, number: item.number, totalAmount: item.totalAmount, holdAmount: holdAmount, sendWholesaler: sendWholesalerAmount, maxPay: holdAmount * rate });
  }
  var s3Worst = s3Revenue; if(s3Details.length > 0) { var m = Infinity; s3Details.forEach(d => { var out = s3Revenue - d.maxPay; if(out < m) m = out; }); s3Worst = m; }

  return {
    success: true, maxLoss: settings.maxLoss, selectedDate: selectedDate,
    strat1: { label: "1. ตัดยอดนิ่งรายตัวเลข", revenue: s1Revenue, worst: s1Worst, totalSend: s1Details.reduce((a,b)=>a+b.sendWholesaler, 0), details: s1Details },
    strat2: { label: "2. เฉลี่ยพูลผันแปร", revenue: s2Revenue, worst: s2Worst, totalSend: s2Details.reduce((a,b)=>a+b.sendWholesaler, 0), details: s2Details },
    strat3: { label: "3. คัดส่งเลขดังกระจุก", revenue: s3Revenue, worst: s3Worst, totalSend: s3Details.reduce((a,b)=>a+b.sendWholesaler, 0), details: s3Details }
  };
}

// ================= LINE Flex helpers (ป้องกันตัวเลขถูกตัด ...) =================

function flexTextFull(text, opts) {
  var safe = String(text == null ? "" : text);
  if (safe.trim() === "") safe = "\u00a0";
  var item = { "type": "text", "text": safe, "wrap": true };
  if (opts) {
    for (var k in opts) { item[k] = opts[k]; }
  }
  return item;
}

function flexAmountRow(label, amountText, labelColor, valueColor) {
  return {
    "type": "box", "layout": "vertical", "flex": 1, "spacing": "xs",
    "contents": [
      flexTextFull(label, { "size": "xs", "weight": "bold", "align": "center", "color": labelColor }),
      flexTextFull(amountText, { "size": "sm", "weight": "bold", "align": "center", "color": valueColor })
    ]
  };
}

function flexPairAmount(a, b) {
  return Math.floor(a) + "x" + Math.floor(b);
}

/** บรรทัดเดียว หลายสี — ตัวใหญ่ wrap ต่อบรรทัดใหม่ ไม่ย่อ/ไม่ตัด ... */
function flexLineSpans(segments, lineSize) {
  var size = lineSize || "sm";
  var full = "";
  var contents = [];
  segments.forEach(function(seg) {
    var t = String(seg.text);
    full += t;
    var span = { "type": "span", "text": t, "color": seg.color || "#0F172A", "size": seg.size || size };
    if (seg.weight) span.weight = seg.weight;
    contents.push(span);
  });
  return { "type": "text", "text": full, "wrap": true, "size": size, "margin": "xs", "contents": contents };
}

/** คอลัมน์ grid — ระยะห่างเท่ากัน หัวตรงกับตัวเลข */
function flexGridCol(text, color, weight, flexSize, textSize) {
  return {
    "type": "box", "layout": "vertical", "flex": flexSize,
    "contents": [
      flexTextFull(String(text), { "size": textSize || "sm", "color": color, "weight": weight || "regular", "align": "center" })
    ]
  };
}

function flexGridRow(cols, spacing, margin) {
  return {
    "type": "box", "layout": "horizontal", "spacing": spacing || "md", "margin": margin || "xs",
    "contents": cols
  };
}

// ================= สรุปรวมทุกคน (ยอดดิบ ไม่หักคอมมิชชั่น) =================

function buildHotMapForDate(selectedDate) {
  var hotList = getHotNumbersByDate(selectedDate);
  var hotMap = {};
  hotList.forEach(function(h) { hotMap[h.type + "_" + h.number] = h.condition; });
  return hotMap;
}

function buildGrossSummaryMap(selectedDate) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var logSheet = ss.getSheetByName("Transactions_Log");
  var summaryMap = {};
  if (!logSheet) return summaryMap;
  var lastRow = logSheet.getLastRow();
  if (lastRow <= 1) return summaryMap;

  var logData = logSheet.getRange(2, 1, lastRow - 1, 7).getValues();
  var tz = Session.getScriptTimeZone();
  for (var j = 0; j < logData.length; j++) {
    if (!logData[j][1] || logData[j][1] === "") continue;
    try {
      if (Utilities.formatDate(new Date(logData[j][1]), tz, "yyyy-MM-dd") === selectedDate) {
        var type = String(logData[j][2]).trim();
        var num = String(logData[j][3]).trim();
        var amount = Math.floor(Number(logData[j][4]) || 0);
        if (amount <= 0) continue;
        var mapKey = type + "_" + num;
        if (!summaryMap[mapKey]) {
          summaryMap[mapKey] = { type: type, number: num, totalAmount: 0 };
        }
        summaryMap[mapKey].totalAmount += amount;
      }
    } catch(e) {}
  }
  return summaryMap;
}

function splitHoldSendInt(totalAmount, maxHoldCap) {
  totalAmount = Math.floor(Number(totalAmount) || 0);
  if (totalAmount <= 0) return { holdAmount: 0, sendWholesaler: 0 };
  var holdAmount = Math.floor(Math.min(totalAmount, maxHoldCap));
  return { holdAmount: holdAmount, sendWholesaler: totalAmount - holdAmount };
}

function computeGrossStrategyDetails(summaryMap, strategyKey, settings, hotMap) {
  var totalGrossVolume = 0;
  for (var k in summaryMap) { totalGrossVolume += summaryMap[k].totalAmount; }
  var estimatedPoolFund = settings.maxLoss + totalGrossVolume;
  var details = [];

  for (var key in summaryMap) {
    var item = summaryMap[key];
    var rate = settings.payouts[item.type] || 1;
    if (hotMap[item.type + "_" + item.number] === "จ่ายครึ่ง") { rate = rate * 0.5; }

    var holdAmount = 0;
    var sendWholesaler = 0;

    if (strategyKey === "strat1") {
      var split1 = splitHoldSendInt(item.totalAmount, settings.maxLoss / rate);
      holdAmount = split1.holdAmount;
      sendWholesaler = split1.sendWholesaler;
    } else if (strategyKey === "strat2") {
      var split2 = splitHoldSendInt(item.totalAmount, estimatedPoolFund / rate);
      holdAmount = split2.holdAmount;
      sendWholesaler = split2.sendWholesaler;
    } else if (strategyKey === "strat3") {
      var isHotNumber = (item.totalAmount * rate) > (settings.maxLoss * 0.3);
      if (isHotNumber) {
        holdAmount = 0;
        sendWholesaler = item.totalAmount;
      } else {
        var split3 = splitHoldSendInt(item.totalAmount, estimatedPoolFund / rate);
        holdAmount = split3.holdAmount;
        sendWholesaler = split3.sendWholesaler;
      }
    } else {
      var splitDefault = splitHoldSendInt(item.totalAmount, settings.maxLoss / rate);
      holdAmount = splitDefault.holdAmount;
      sendWholesaler = splitDefault.sendWholesaler;
    }

    details.push({
      type: item.type,
      number: item.number,
      totalAmount: item.totalAmount,
      holdAmount: holdAmount,
      sendWholesaler: sendWholesaler
    });
  }
  return details;
}

function buildConsolidatedExportFlex(headerTitle, selectedDate, stratName, details) {
  var map3 = {}; var map2 = {}; var mapW = {};

  details.forEach(function(d) {
    var totalAmt = Math.floor(Number(d.totalAmount) || 0);
    var sendWholesaler = Math.floor(Number(d.sendWholesaler) || 0);
    var holdAmount = Math.floor(Number(d.holdAmount) || 0);
    if (totalAmt <= 0) return;

    var num = d.number;
    if (d.type === "3ตัวบน") {
      if (!map3[num]) map3[num] = { grossTop: 0, grossTod: 0, sendTop: 0, sendTod: 0, holdTop: 0, holdTod: 0 };
      map3[num].grossTop += totalAmt; map3[num].sendTop += sendWholesaler; map3[num].holdTop += holdAmount;
    } else if (d.type === "3ตัวโต๊ด") {
      if (!map3[num]) map3[num] = { grossTop: 0, grossTod: 0, sendTop: 0, sendTod: 0, holdTop: 0, holdTod: 0 };
      map3[num].grossTod += totalAmt; map3[num].sendTod += sendWholesaler; map3[num].holdTod += holdAmount;
    } else if (d.type === "2ตัวบน") {
      if (!map2[num]) map2[num] = { grossTop: 0, grossBottom: 0, sendTop: 0, sendBottom: 0, holdTop: 0, holdBottom: 0 };
      map2[num].grossTop += totalAmt; map2[num].sendTop += sendWholesaler; map2[num].holdTop += holdAmount;
    } else if (d.type === "2ตัวล่าง") {
      if (!map2[num]) map2[num] = { grossTop: 0, grossBottom: 0, sendTop: 0, sendBottom: 0, holdTop: 0, holdBottom: 0 };
      map2[num].grossBottom += totalAmt; map2[num].sendBottom += sendWholesaler; map2[num].holdBottom += holdAmount;
    } else if (d.type === "วิ่งบน") {
      if (!mapW[num]) mapW[num] = { grossTop: 0, grossBottom: 0, sendTop: 0, sendBottom: 0, holdTop: 0, holdBottom: 0 };
      mapW[num].grossTop += totalAmt; mapW[num].sendTop += sendWholesaler; mapW[num].holdTop += holdAmount;
    } else if (d.type === "วิ่งล่าง") {
      if (!mapW[num]) mapW[num] = { grossTop: 0, grossBottom: 0, sendTop: 0, sendBottom: 0, holdTop: 0, holdBottom: 0 };
      mapW[num].grossBottom += totalAmt; mapW[num].sendBottom += sendWholesaler; mapW[num].holdBottom += holdAmount;
    }
  });

  var COLOR_FULL = "#0F172A";
  var COLOR_SEND = "#DC2626";
  var COLOR_HOLD = "#10B981";
  var COLOR_HEADER = "#64748B";
  var COL_NUM = 2;
  var COL_AMT = 3;

  function sumMapTotals(mapObj) {
    var gross = 0, send = 0, hold = 0;
    Object.keys(mapObj).forEach(function(num) {
      var gTop = Math.floor(mapObj[num].grossTop || 0);
      var gSecond = Math.floor(mapObj[num].grossTod !== undefined ? mapObj[num].grossTod : (mapObj[num].grossBottom || 0));
      var sTop = Math.floor(mapObj[num].sendTop || 0);
      var sSecond = Math.floor(mapObj[num].sendTod !== undefined ? mapObj[num].sendTod : (mapObj[num].sendBottom || 0));
      var hTop = Math.floor(mapObj[num].holdTop || 0);
      var hSecond = Math.floor(mapObj[num].holdTod !== undefined ? mapObj[num].holdTod : (mapObj[num].holdBottom || 0));
      gross += (gTop + gSecond);
      send += (sTop + sSecond);
      hold += (hTop + hSecond);
    });
    return { gross: gross, send: send, hold: hold };
  }

  function fillCategoryBody(bodyContents, mapObj, textSize) {
    var rowSize = textSize || "sm";
    var hdrSize = (rowSize === "xs") ? "xxs" : "xs";

    bodyContents.push(flexGridRow([
      flexGridCol("เลข", COLOR_HEADER, "bold", COL_NUM, hdrSize),
      flexGridCol("เต็ม", COLOR_HEADER, "bold", COL_AMT, hdrSize),
      flexGridCol("เจ้า", COLOR_SEND, "bold", COL_AMT, hdrSize),
      flexGridCol("เก็บ", COLOR_HOLD, "bold", COL_AMT, hdrSize)
    ], "md", "sm"));

    var groupTotalGross = 0; var groupTotalSend = 0; var groupTotalHold = 0;
    var keys = Object.keys(mapObj);

    keys.forEach(function(num) {
      var gTop = Math.floor(mapObj[num].grossTop || 0);
      var gSecond = Math.floor(mapObj[num].grossTod !== undefined ? mapObj[num].grossTod : (mapObj[num].grossBottom || 0));
      var sTop = Math.floor(mapObj[num].sendTop || 0);
      var sSecond = Math.floor(mapObj[num].sendTod !== undefined ? mapObj[num].sendTod : (mapObj[num].sendBottom || 0));
      var hTop = Math.floor(mapObj[num].holdTop || 0);
      var hSecond = Math.floor(mapObj[num].holdTod !== undefined ? mapObj[num].holdTod : (mapObj[num].holdBottom || 0));

      groupTotalGross += (gTop + gSecond);
      groupTotalSend += (sTop + sSecond);
      groupTotalHold += (hTop + hSecond);

      bodyContents.push(flexGridRow([
        flexGridCol(num, COLOR_FULL, "bold", COL_NUM, rowSize),
        flexGridCol(flexPairAmount(gTop, gSecond), COLOR_FULL, "bold", COL_AMT, rowSize),
        flexGridCol(flexPairAmount(sTop, sSecond), COLOR_SEND, "bold", COL_AMT, rowSize),
        flexGridCol(flexPairAmount(hTop, hSecond), COLOR_HOLD, "bold", COL_AMT, rowSize)
      ]));
    });

    bodyContents.push({
      "type": "box", "layout": "vertical", "margin": "md", "backgroundColor": "#F1F5F9", "cornerRadius": "md",
      "contents": [{
        "type": "box", "layout": "vertical", "margin": "md", "contents": [
          flexTextFull("💰 รวมซื้อจริง: " + groupTotalGross.toLocaleString('th-TH') + " ฿", { "size": rowSize, "weight": "bold", "color": COLOR_FULL }),
          flexTextFull("📤 รวมส่งเจ้า: " + groupTotalSend.toLocaleString('th-TH') + " ฿", { "size": rowSize, "weight": "bold", "color": COLOR_SEND, "margin": "xs" }),
          flexTextFull("🛑 รวมเก็บเอง: " + groupTotalHold.toLocaleString('th-TH') + " ฿", { "size": rowSize, "weight": "bold", "color": COLOR_HOLD, "margin": "xs" })
        ]
      }]
    });
    return { gross: groupTotalGross, send: groupTotalSend, hold: groupTotalHold };
  }

  function makeCategoryBubble(categoryTitle, mapObj, hint, textSize) {
    var bodyContents = [];
    fillCategoryBody(bodyContents, mapObj, textSize);
    return {
      "type": "bubble",
      "styles": { "header": { "backgroundColor": "#F8FAFC" }, "body": { "backgroundColor": "#FFFFFF" } },
      "header": {
        "type": "box", "layout": "vertical",
        "contents": [
          { "type": "text", "text": headerTitle, "weight": "bold", "size": "md", "color": "#0F172A" },
          { "type": "text", "text": "📅 งวด: " + selectedDate, "size": "xs", "color": "#64748B", "margin": "xs" },
          { "type": "text", "text": "📌 " + categoryTitle + " " + hint, "size": "xs", "color": "#4F46E5", "weight": "bold", "margin": "xs" },
          { "type": "text", "text": "⚙️ " + stratName, "size": "xxs", "color": "#64748B", "margin": "xs" }
        ]
      },
      "body": { "type": "box", "layout": "vertical", "spacing": "sm", "contents": bodyContents }
    };
  }

  function makeGrandTotalBubble() {
    var t3 = sumMapTotals(map3);
    var t2 = sumMapTotals(map2);
    var tW = sumMapTotals(mapW);
    var allGross = t3.gross + t2.gross + tW.gross;
    var allSend = t3.send + t2.send + tW.send;
    var allHold = t3.hold + t2.hold + tW.hold;
    var bodyContents = [];

    function addCatSummaryRow(label, t) {
      if (t.gross <= 0 && t.send <= 0 && t.hold <= 0) return;
      bodyContents.push(flexTextFull(
        "📌 " + label + "  เต็ม " + t.gross.toLocaleString('th-TH') + " | เจ้า " + t.send.toLocaleString('th-TH') + " | เก็บ " + t.hold.toLocaleString('th-TH'),
        { "size": "xs", "color": COLOR_FULL, "margin": "sm" }
      ));
    }

    addCatSummaryRow("สามตัว", t3);
    addCatSummaryRow("สองตัว", t2);
    addCatSummaryRow("เลขวิ่ง", tW);

    bodyContents.push({ "type": "separator", "margin": "lg" });
    bodyContents.push({
      "type": "box", "layout": "vertical", "margin": "md", "backgroundColor": "#EEF2FF", "cornerRadius": "md",
      "contents": [{
        "type": "box", "layout": "vertical", "margin": "md", "contents": [
          flexTextFull("🏁 ยอดรวมทุกชุด (ทั้งงวด)", { "size": "sm", "weight": "bold", "color": "#4F46E5" }),
          flexTextFull("💰 รวมซื้อจริง: " + allGross.toLocaleString('th-TH') + " ฿", { "size": "sm", "weight": "bold", "color": COLOR_FULL, "margin": "sm" }),
          flexTextFull("📤 รวมส่งเจ้า: " + allSend.toLocaleString('th-TH') + " ฿", { "size": "sm", "weight": "bold", "color": COLOR_SEND, "margin": "xs" }),
          flexTextFull("🛑 รวมเก็บเอง: " + allHold.toLocaleString('th-TH') + " ฿", { "size": "sm", "weight": "bold", "color": COLOR_HOLD, "margin": "xs" })
        ]
      }]
    });

    return {
      "type": "bubble",
      "styles": { "header": { "backgroundColor": "#EEF2FF" }, "body": { "backgroundColor": "#FFFFFF" } },
      "header": {
        "type": "box", "layout": "vertical",
        "contents": [
          { "type": "text", "text": "📊 สรุปยอดรวมทุกชุด", "weight": "bold", "size": "md", "color": "#4F46E5" },
          { "type": "text", "text": "📅 งวด: " + selectedDate, "size": "xs", "color": "#64748B", "margin": "xs" },
          { "type": "text", "text": "⚙️ " + stratName, "size": "xxs", "color": "#64748B", "margin": "xs" }
        ]
      },
      "body": { "type": "box", "layout": "vertical", "spacing": "sm", "contents": bodyContents }
    };
  }

  var bubbles = [];
  bubbles.push(makeGrandTotalBubble());
  if (Object.keys(map3).length > 0) bubbles.push(makeCategoryBubble("สามตัว", map3, "(ตรง x โต๊ด)", "xs"));
  if (Object.keys(map2).length > 0) bubbles.push(makeCategoryBubble("สองตัว", map2, "(บน x ล่าง)", "sm"));
  if (Object.keys(mapW).length > 0) bubbles.push(makeCategoryBubble("เลขวิ่ง", mapW, "(บน x ล่าง)", "sm"));

  if (bubbles.length === 0) {
    return {
      "type": "bubble",
      "body": {
        "type": "box", "layout": "vertical", "contents": [
          { "type": "text", "text": "⚠️ งวดนี้ยังไม่มีข้อมูลโพย", "size": "sm", "color": "#94A3B8", "wrap": true }
        ]
      }
    };
  }
  if (bubbles.length === 1) return bubbles[0];
  return { "type": "carousel", "contents": bubbles };
}

function buildWholesalerExportFlex(headerTitle, selectedDate, stratName, details) {
  var map3 = {}; var map2 = {}; var mapW = {};

  details.forEach(function(d) {
    var totalAmt = Math.floor(Number(d.totalAmount) || 0);
    var sendWholesaler = Math.floor(Number(d.sendWholesaler) || 0);
    var holdAmount = Math.floor(Number(d.holdAmount) || 0);
    if (totalAmt <= 0) return;

    var num = d.number;
    if (d.type === "3ตัวบน") {
      if (!map3[num]) map3[num] = { sendTop: 0, sendTod: 0, holdTop: 0, holdTod: 0 };
      map3[num].sendTop += sendWholesaler; map3[num].holdTop += holdAmount;
    } else if (d.type === "3ตัวโต๊ด") {
      if (!map3[num]) map3[num] = { sendTop: 0, sendTod: 0, holdTop: 0, holdTod: 0 };
      map3[num].sendTod += sendWholesaler; map3[num].holdTod += holdAmount;
    } else if (d.type === "2ตัวบน") {
      if (!map2[num]) map2[num] = { sendTop: 0, sendBottom: 0, holdTop: 0, holdBottom: 0 };
      map2[num].sendTop += sendWholesaler; map2[num].holdTop += holdAmount;
    } else if (d.type === "2ตัวล่าง") {
      if (!map2[num]) map2[num] = { sendTop: 0, sendBottom: 0, holdTop: 0, holdBottom: 0 };
      map2[num].sendBottom += sendWholesaler; map2[num].holdBottom += holdAmount;
    } else if (d.type === "วิ่งบน") {
      if (!mapW[num]) mapW[num] = { sendTop: 0, sendBottom: 0, holdTop: 0, holdBottom: 0 };
      mapW[num].sendTop += sendWholesaler; mapW[num].holdTop += holdAmount;
    } else if (d.type === "วิ่งล่าง") {
      if (!mapW[num]) mapW[num] = { sendTop: 0, sendBottom: 0, holdTop: 0, holdBottom: 0 };
      mapW[num].sendBottom += sendWholesaler; mapW[num].holdBottom += holdAmount;
    }
  });

  var flexContents = {
    "type": "bubble",
    "styles": { "header": { "backgroundColor": "#F8FAFC" }, "body": { "backgroundColor": "#FFFFFF" } },
    "header": {
      "type": "box", "layout": "vertical",
      "contents": [
        { "type": "text", "text": headerTitle, "weight": "bold", "size": "md", "color": "#0F172A" },
        { "type": "text", "text": "📅 งวดวันที่: " + selectedDate, "size": "xs", "color": "#64748B", "margin": "xs" },
        { "type": "text", "text": "⚙️ บริหารความเสี่ยงด้วย: " + stratName, "size": "xs", "color": "#4F46E5", "weight": "bold", "margin": "xs" }
      ]
    },
    "body": { "type": "box", "layout": "vertical", "spacing": "sm", "contents": [] }
  };

  var bodyContents = [];

  function addCategoryToFlex(title, mapObj, displayFormatHint) {
    var keys = Object.keys(mapObj); if (keys.length === 0) return;
    if (bodyContents.length > 0) bodyContents.push({ "type": "separator", "margin": "lg" });

    bodyContents.push({ "type": "text", "text": "📌 กลุ่ม" + title + " " + displayFormatHint, "weight": "bold", "size": "sm", "color": "#334155", "margin": "md" });
    var groupTotalSend = 0; var groupTotalHold = 0;

    keys.forEach(function(num) {
      var sTop = Math.floor(mapObj[num].sendTop || 0);
      var sTodOrBottom = Math.floor(mapObj[num].sendTod !== undefined ? mapObj[num].sendTod : (mapObj[num].sendBottom || 0));
      var hTop = Math.floor(mapObj[num].holdTop || 0);
      var hTodOrBottom = Math.floor(mapObj[num].holdTod !== undefined ? mapObj[num].holdTod : (mapObj[num].holdBottom || 0));

      groupTotalSend += (sTop + sTodOrBottom); groupTotalHold += (hTop + hTodOrBottom);

      bodyContents.push(flexLineSpans([
        { "text": num + " ", "weight": "bold" },
        { "text": flexPairAmount(sTop, sTodOrBottom) + " ", "color": "#0F172A" },
        { "text": " เก็บ" + flexPairAmount(hTop, hTodOrBottom), "color": "#DC2626", "weight": "bold" }
      ]));
    });

    bodyContents.push({
      "type": "box", "layout": "vertical", "margin": "md", "backgroundColor": "#F1F5F9", "cornerRadius": "md",
      "contents": [{
        "type": "box", "layout": "vertical", "margin": "md", "contents": [
          flexTextFull("💰 รวมส่งเจ้าใหญ่: " + groupTotalSend.toLocaleString('th-TH') + " ฿", { "size": "sm", "weight": "bold", "color": "#1E293B" }),
          flexTextFull("🛑 รวมตัดเก็บเอง: " + groupTotalHold.toLocaleString('th-TH') + " ฿", { "size": "sm", "weight": "bold", "color": "#DC2626", "margin": "xs" })
        ]
      }]
    });
  }

  addCategoryToFlex("สามตัว", map3, "(ส่งจริง ตรง x โต๊ด)");
  addCategoryToFlex("สองตัว", map2, "(ส่งจริง บน x ล่าง)");
  addCategoryToFlex("เลขวิ่ง", mapW, "(ส่งจริง บน x ล่าง)");

  if (bodyContents.length === 0) {
    bodyContents.push({ "type": "text", "text": "⚠️ งวดนี้ยังไม่มีข้อมูลตัวเลขที่ส่งออก", "size": "sm", "color": "#94A3B8", "align": "center", "margin": "md" });
  }
  flexContents.body.contents = bodyContents;
  return flexContents;
}

function pushFlexToLine(flexContents, altText) {
  var settings = getSystemSettings();
  if (!settings.lineAccessToken || !settings.lineTargetId || settings.lineAccessToken === "" || settings.lineTargetId === "") {
    return { ok: false, error: "ยังไม่ได้กรอก Token หรือ Target ID ในหน้าตั้งค่า" };
  }
  try {
    var url = "https://api.line.me/v2/bot/message/push";
    var payload = {
      "to": String(settings.lineTargetId).trim(),
      "messages": [{ "type": "flex", "altText": altText, "contents": flexContents }]
    };
    var options = {
      "method": "post",
      "contentType": "application/json",
      "headers": { "Authorization": "Bearer " + String(settings.lineAccessToken).trim() },
      "payload": JSON.stringify(payload),
      "muteHttpExceptions": true
    };
    var res = UrlFetchApp.fetch(url, options);
    if (res.getResponseCode() === 200) return { ok: true };
    return { ok: false, error: "LINE ปฏิเสธ (HTTP " + res.getResponseCode() + "): " + res.getContentText() };
  } catch (err) {
    return { ok: false, error: "เชื่อมต่อ LINE ล้มเหลว: " + err.message };
  }
}

// 📋 สรุปรวมทุกคน — ยอดดิบไม่หักคอมมิชชั่น แยกส่งเจ้า/เก็บเอง (จำนวนเต็ม)
function exportConsolidatedAllSellersToLine(selectedDate, strategyKey) {
  var stratLabels = {
    strat1: "1. ตัดยอดนิ่งรายตัวเลข",
    strat2: "2. เฉลี่ยพูลผันแปร",
    strat3: "3. คัดส่งเลขดังกระจุก"
  };
  var stratName = stratLabels[strategyKey] || stratLabels.strat1;
  var settings = getSystemSettings();
  var hotMap = buildHotMapForDate(selectedDate);
  var summaryMap = buildGrossSummaryMap(selectedDate);

  if (Object.keys(summaryMap).length === 0) {
    return "⚠️ งวดนี้ยังไม่มีข้อมูลโพยจากทุกคน";
  }

  var details = computeGrossStrategyDetails(summaryMap, strategyKey, settings, hotMap);
  var flexContents = buildConsolidatedExportFlex("📋 สรุปรวมโพยทุกคน", selectedDate, stratName, details);
  var pushResult = pushFlexToLine(flexContents, "📋 สรุปรวมโพยทุกคน งวด " + selectedDate);

  if (pushResult.ok) {
    return "🚀 ส่งสรุปรวมทุกคนเข้า LINE เรียบร้อย!\n👉 3 คอลัมน์: เต็ม | เจ้า(แดง) | เก็บ(เขียว)";
  }
  return "❌ ส่ง LINE ไม่สำเร็จ: " + pushResult.error;
}

// 📋 ฟังก์ชันส่งข้อความกลุ่มตัดยอดรวมส่งต่อเจ้ามือใหญ่เข้า LINE
function executeExportStrategy(selectedDate, stratName, detailsJson) {
  var details = JSON.parse(detailsJson);
  var flexContents = buildWholesalerExportFlex("📋 ใบตัดส่งโพยเจ้าใหญ่ (ยอดส่งจริง)", selectedDate, stratName, details);

  var pushResult = pushFlexToLine(flexContents, "📋 ใบตัดส่งโพยหวยสรุปยอดเด้งเข้า");
  if (pushResult.ok) {
    return "🚀 ดีดใบโพยสรุปยอดส่งจริง + ยอดตัดเก็บสีแดง เข้าสู่แชท LINE เรียบร้อยแล้ว!";
  }
  return "❌ ส่ง LINE ไม่สำเร็จ: " + pushResult.error;
}

function sendLineTestMessage(testToken, testTargetId) {
  if (!testToken || !testTargetId) return "⚠️ ข้อมูลไม่ครบ: กรุณากรอก Token และ Target ID ก่อนทดสอบครับ";
  var url = "https://api.line.me/v2/bot/message/push";
  var payload = { "to": testTargetId, "messages": [{ "type": "text", "text": "ทดสอบ" }] };
  var options = { "method" : "post", "contentType": "application/json", "headers": { "Authorization": "Bearer " + testToken }, "payload": JSON.stringify(payload), "muteHttpExceptions": true };
  try {
    var response = UrlFetchApp.fetch(url, options);
    if (response.getResponseCode() === 200) {
      return "🚀 [LINE Connected] ส่งข้อความคำว่า 'ทดสอบ' ดีดเข้า LINE เรียบร้อยแล้วครับ!";
    }
    return "❌ LINE Server ปฏิเสธ (Error " + response.getResponseCode() + "): " + response.getContentText();
  } catch(err) { return "❌ เชื่อมต่อล้มเหลว: " + err.message; }
}

// 👤 ฟังก์ชันส่งบิลโพยดิบแยกรายบุคคลคืนให้ลูกค้ายืนยันยอด (ไม่มีการโชว์ยอดตัดเก็บ)
function exportSingleSellerBillToLine(selectedDate, sellerName) {
  var ss = SpreadsheetApp.getActiveSpreadsheet(); 
  var sheet = ss.getSheetByName("Transactions_Log");
  if (!sheet) return "❌ ไม่พบหน้าชีต Transactions_Log";
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return "⚠️ ไม่พบข้อมูลตัวเลขในงวดนี้";
  
  var data = sheet.getRange(2, 1, lastRow - 1, 7).getValues();
  var tz = Session.getScriptTimeZone();
  var map3 = {}; var map2 = {}; var mapW = {}; var totalGross = 0;

  for (var i = 0; i < data.length; i++) {
    if (!data[i][1] || data[i][1] === "") continue;
    try {
      var rowDate = Utilities.formatDate(new Date(data[i][1]), tz, "yyyy-MM-dd");
      var rowUser = data[i][6] ? String(data[i][6]).trim() : "ทั่วไป";
      
      if (rowDate === selectedDate && rowUser === sellerName) {
        var num = String(data[i][3]).trim(); var type = String(data[i][2]).trim(); var amt = Number(data[i][4]) || 0;
        if (amt <= 0) continue;
        totalGross += amt;

        if (type === "3ตัวบน") { if (!map3[num]) map3[num] = { top: 0, tod: 0 }; map3[num].top += amt; } 
        else if (type === "3ตัวโต๊ด") { if (!map3[num]) map3[num] = { top: 0, tod: 0 }; map3[num].tod += amt; } 
        else if (type === "2ตัวบน") { if (!map2[num]) map2[num] = { top: 0, bottom: 0 }; map2[num].top += amt; } 
        else if (type === "2ตัวล่าง") { if (!map2[num]) map2[num] = { top: 0, bottom: 0 }; map2[num].bottom += amt; } 
        else if (type === "วิ่งบน") { if (!mapW[num]) mapW[num] = { top: 0, bottom: 0 }; mapW[num].top += amt; } 
        else if (type === "วิ่งล่าง") { if (!mapW[num]) mapW[num] = { top: 0, bottom: 0 }; mapW[num].bottom += amt; }
      }
    } catch(e) {}
  }

  if (totalGross === 0) return "⚠️ ไม่พบยอดซื้อของ [" + sellerName + "]";

  var flexContents = {
    "type": "bubble",
    "styles": { "header": { "backgroundColor": "#F1F5F9" }, "body": { "backgroundColor": "#FFFFFF" } },
    "header": {
      "type": "box", "layout": "vertical",
      "contents": [
        { "type": "text", "text": "📝 ใบรับโพยสรุปยอดซื้อยืนยันลูกค้า", "weight": "bold", "size": "sm", "color": "#0F172A" },
        { "type": "text", "text": "👤 ผู้ส่งโพย: " + sellerName, "weight": "bold", "size": "md", "color": "#4F46E5", "margin": "xs" },
        { "type": "text", "text": "📅 งวดวันที่: " + selectedDate, "size": "xs", "color": "#64748B", "margin": "xs" }
      ]
    },
    "body": { "type": "box", "layout": "vertical", "spacing": "xs", "contents": [] }
  };

  var bodyContents = [];
  function addCatToIndividualFlex(title, mapObj, hint) {
    var keys = Object.keys(mapObj); if (keys.length === 0) return;
    if (bodyContents.length > 0) bodyContents.push({ "type": "separator", "margin": "md" });
    bodyContents.push({ "type": "text", "text": title + " " + hint, "weight": "bold", "size": "sm", "color": "#475569", "margin": "sm" });
    keys.forEach(function(num) {
      var val1 = Math.floor(mapObj[num].top || 0);
      var val2 = Math.floor(mapObj[num].tod !== undefined ? mapObj[num].tod : (mapObj[num].bottom || 0));
      bodyContents.push(flexLineSpans([
        { "text": num + "=", "weight": "bold" },
        { "text": flexPairAmount(val1, val2), "color": "#0F172A" }
      ]));
    });
  }

  addCatToIndividualFlex("สามตัว", map3, "(ตรง x โต๊ด)");
  addCatToIndividualFlex("สองตัว", map2, "(บน x ล่าง)");
  addCatToIndividualFlex("เลขวิ่ง", mapW, "(บน x ล่าง)");

  var commRate = getSingleSellerCommission(sellerName); var discount = totalGross * commRate; var netAmount = totalGross - discount;
  bodyContents.push({ "type": "separator", "margin": "md" });
  bodyContents.push({
    "type": "box", "layout": "vertical", "margin": "md", "backgroundColor": "#F8FAFC", "cornerRadius": "md",
    "contents": [{
      "type": "box", "layout": "vertical", "margin": "md", "contents": [
        { "type": "text", "text": "💰 ยอดรวมซื้อทั้งหมด: " + totalGross.toLocaleString() + " ฿", "size": "xs", "weight": "bold", "color": "#334155" },
        { "type": "text", "text": "✂️ คอมมิชชั่นส่วนลด (" + (commRate * 100) + "%): -" + discount.toLocaleString() + " ฿", "size": "xs", "weight": "bold", "color": "#EF4444", "margin": "xs" },
        { "type": "text", "text": "🟢 ยอดเงินสุทธิที่คีย์งาน: " + netAmount.toLocaleString() + " ฿", "size": "sm", "weight": "bold", "color": "#10B981", "margin": "xs" }
      ]
    }]
  });

  flexContents.body.contents = bodyContents;
  var settings = getSystemSettings();
  if (settings.lineAccessToken && settings.lineTargetId) {
    try {
      var pushResult = pushFlexToLine(flexContents, "📝 บิลโพยสรุปยอดของ " + sellerName);
      if (pushResult.ok) return "🚀 ส่งบิลของ [" + sellerName + "] เข้ากลุ่ม LINE เรียบร้อย!";
      return "❌ ส่ง LINE ไม่สำเร็จ: " + pushResult.error;
    } catch(e) { return "❌ ส่งไลน์ล้มเหลว: " + e.message; }
  }
  return "⚠️ ไม่พบ Token ตั้งค่า";
}

// 🏆 ฟังก์ชันตรวจผลรางวัลอัตโนมัติ คิดเงินหักลบกลบหนี้รายบุคคล ดีดเข้ากลุ่ม LINE
function processDrawResultsAndSendLine(drawDate, top3, bottom2) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var logSheet = ss.getSheetByName("Transactions_Log");
  if (!logSheet) return "❌ ไม่พบหน้าชีต Transactions_Log";
  
  var lastRow = logSheet.getLastRow();
  if (lastRow <= 1) return "⚠️ ไม่มีข้อมูลโพยหวยในงวดนี้";
  
  var settings = getSystemSettings(); 
  var logData = logSheet.getRange(2, 1, lastRow - 1, 7).getValues();
  var tz = Session.getScriptTimeZone();
  
  // 1. แตกเลขสลับโต๊ด 6 ประตูอัตโนมัติ
  var digits = String(top3).split("");
  var todSet = {};
  if (digits.length === 3) {
    var permutations = [
      digits[0]+digits[1]+digits[2], digits[0]+digits[2]+digits[1],
      digits[1]+digits[0]+digits[2], digits[1]+digits[2]+digits[0],
      digits[2]+digits[0]+digits[1], digits[2]+digits[1]+digits[0]
    ];
    permutations.forEach(function(p) { todSet[p] = true; });
  }
  
  var top2 = String(top3).substring(1, 3); 
  var sellerBills = {}; 

  // 2. กวาดตั๋วโพยหาผลคนถูกรางวัลและคำนวณกำไรสุทธิ
  for (var i = 0; i < logData.length; i++) {
    if (!logData[i][1] || logData[i][1] === "") continue;
    try {
      var rowDate = Utilities.formatDate(new Date(logData[i][1]), tz, "yyyy-MM-dd");
      if (rowDate !== drawDate) continue; 

      var type = String(logData[i][2]).trim();
      var num = String(logData[i][3]).trim();
      var amt = Number(logData[i][4]) || 0;
      var netCost = Number(logData[i][5]) || 0;
      var sName = logData[i][6] ? String(logData[i][6]).trim() : "ทั่วไป";

      if (!sellerBills[sName]) {
        sellerBills[sName] = { name: sName, totalGross: 0, totalNetCost: 0, winItems: [], totalWinPay: 0 };
      }

      sellerBills[sName].totalGross += amt;
      sellerBills[sName].totalNetCost += netCost; 

      var isWin = false;
      var prizeRate = settings.payouts[type] || 0;
      
      if (type === "3ตัวบน" && num === String(top3)) isWin = true;
      else if (type === "3ตัวโต๊ด" && todSet[num]) isWin = true;
      else if (type === "2ตัวบน" && num === String(top2)) isWin = true;
      else if (type === "2ตัวล่าง" && num === String(bottom2)) isWin = true;
      else if (type === "วิ่งบน" && String(top3).indexOf(num) !== -1) isWin = true;
      else if (type === "วิ่งล่าง" && String(bottom2).indexOf(num) !== -1) isWin = true;

      if (isWin && prizeRate > 0) {
        var winPay = amt * prizeRate;
        sellerBills[sName].totalWinPay += winPay;
        sellerBills[sName].winItems.push({ type: type, number: num, amount: amt, prize: winPay });
      }
    } catch(e) {}
  }

  if (Object.keys(sellerBills).length === 0) return "⚠️ งวดนี้ยังไม่มีข้อมูลการส่งยอดงานเข้ามาเลยครับ";

  // 3. วาดผังประกอบกล่อง Flex Message แยกดีดทีละบิลส่งเข้ากลุ่มไลน์กลาง
  var successCount = 0;
  for (var sKey in sellerBills) {
    var bill = sellerBills[sKey];
    var finalSettle = bill.totalNetCost - bill.totalWinPay;
    var resultText = ""; var resultColor = "#10B981"; 
    
    if (finalSettle >= 0) {
      resultText = "💵 คนเดินโพยต้องส่งเงินให้เรา: " + finalSettle.toLocaleString() + " ฿";
    } else {
      resultText = "🚨 เราต้องจ่ายเงินรางวัลให้คนเดินโพย: " + Math.abs(finalSettle).toLocaleString() + " ฿";
      resultColor = "#EF4444"; 
    }

    var flexContents = {
      "type": "bubble",
      "styles": { "header": { "backgroundColor": "#F8FAFC" }, "body": { "backgroundColor": "#FFFFFF" } },
      "header": {
        "type": "box", "layout": "vertical",
        "contents": [
          { "type": "text", "text": "🏆 ใบสรุปผลรางวัลและยอดเคลียร์เงินประจำงวด", "weight": "bold", "size": "sm", "color": "#64748B" },
          { "type": "text", "text": "👤 คนเดินโพย: " + bill.name, "weight": "bold", "size": "lg", "color": "#4F46E5", "margin": "xs" },
          { "type": "text", "text": "🎯 ผลรางวัล ➡️ บน ["+top3+"] | ล่าง ["+bottom2+"]", "size": "xs", "weight": "bold", "color": "#0F172A", "margin": "xs" }
        ]
      },
      "body": {
        "type": "box", "layout": "vertical", "spacing": "sm",
        "contents": [
          { "type": "text", "text": "📊 บัญชีฝั่งยอดรับโพย (หักคอมมิชชั่นเรียบร้อย)", "weight": "bold", "size": "xs", "color": "#475569", "margin": "xs" },
          { "type": "text", "text": "• ยอดแทงดิบรวม: " + bill.totalGross.toLocaleString() + " ฿", "size": "sm", "color": "#334155" },
          { "type": "text", "text": "• ยอดรับสุทธิ (เราถือสู้สุทธิ): " + bill.totalNetCost.toLocaleString() + " ฿", "size": "sm", "weight": "bold", "color": "#1E293B" },
          { "type": "separator", "margin": "sm" },
          { "type": "text", "text": "🎉 รายการที่ลูกค้าแทงถูกรางวัล", "weight": "bold", "size": "xs", "color": "#475569" }
        ]
      }
    };

    if (bill.winItems.length === 0) {
      flexContents.body.contents.push(flexTextFull("❌ งวดนี้ไม่มีรายการถูกรางวัล", { "size": "sm", "color": "#94A3B8" }));
    } else {
      bill.winItems.forEach(function(item) {
        flexContents.body.contents.push(flexTextFull(
          "👉 [" + item.type + "] " + item.number + " = " + item.amount + " ฿ ➡️ ได้รางวัล " + item.prize.toLocaleString() + " ฿",
          { "size": "sm", "color": "#DC2626", "weight": "bold" }
        ));
      });
    }

    flexContents.body.contents.push({ "type": "separator", "margin": "md" });
    flexContents.body.contents.push({
      "type": "box", "layout": "vertical", "margin": "sm", "backgroundColor": resultColor + "10", "cornerRadius": "md",
      "contents": [{
        "type": "box", "layout": "vertical", "margin": "md", "contents": [
          { "type": "text", "text": "💵 ยอดเงินรางวัลรวมทั้งหมด: " + bill.totalWinPay.toLocaleString() + " ฿", "size": "xs", "weight": "bold", "color": "#EF4444" },
          { "type": "text", "text": resultText, "size": "sm", "weight": "bold", "color": resultColor, "margin": "xs" }
        ]
      }]
    });

    if (settings.lineAccessToken && settings.lineTargetId) {
      try {
        var url = "https://api.line.me/v2/bot/message/push";
        var payload = { "to": settings.lineTargetId, "messages": [{ "type": "flex", "altText": "🏆 ใบสรุปยอดเคลียร์เงินของ " + bill.name, "contents": flexContents }] };
        var options = { "method": "post", "contentType": "application/json", "headers": { "Authorization": "Bearer " + settings.lineAccessToken }, "payload": JSON.stringify(payload), "muteHttpExceptions": true };
        var res = UrlFetchApp.fetch(url, options);
        if (res.getResponseCode() === 200) successCount++;
      } catch(e) {}
    }
  }
  
  return "🚀 ตรวจโพยเสร็จสิ้น! ดีดใบสรุปผลรางวัลหักลบกลบหนี้แยกบุคคลจำนวน " + successCount + " บิล เข้ากลุ่ม LINE เรียบร้อยครับพี่ไท!";
}