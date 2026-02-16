
/**
 * Google Apps Script for TunSports AI
 * This script handles student search and saving analysis results to Sheets & Drive.
 * Deploy as a Web App with 'Execite as Me' and 'Access: Anyone'.
 */

const SPREADSHEET_ID = "1AFY-Ty35vcHvd2b1xlw2yUobP7aZexHgcCP6I8NLuYU";
const FOLDER_ID = "1iTo3_SFfLF41mOUavxZCPa3eNY_5qdVy";

function doGet(e) {
  const action = e.parameter.action;
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  
  if (action === 'getStudent') {
    const studentId = e.parameter.id;
    const sheet = ss.getSheetByName('Student');
    if (!sheet) return response({ status: 'error', message: 'Sheet "Student" not found' });
    
    const data = sheet.getDataRange().getValues();
    // Header format: [studentId, name, lastName, room, no]
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0]) === studentId) {
        return response({
          status: 'success',
          student: {
            studentId: String(data[i][0]),
            name: data[i][1],
            lastName: data[i][2],
            room: String(data[i][3]),
            no: String(data[i][4])
          }
        });
      }
    }
    return response({ status: 'not_found' });
  }
}

function doPost(e) {
  try {
    const payload = JSON.parse(e.postData.contents);
    const action = payload.action;
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);

    if (action === 'saveResult') {
      // 1. Ensure sheet "ผลวิเคราะห์" exists
      let resultSheet = ss.getSheetByName('ผลวิเคราะห์');
      if (!resultSheet) {
        resultSheet = ss.insertSheet('ผลวิเคราะห์');
        resultSheet.appendRow([
          "วันที่-เวลา", "เลขประจำตัว", "ชื่อ-นามสกุล", "ชั้น/เลขที่", 
          "วิชา", "ประเภทการทดสอบ", "คะแนนรวม", "ค่าเฉลี่ย", 
          "จุดเด่น", "จุดควรปรับปรุง", "คำแนะนำ", "ลิงก์วิดีโอ"
        ]);
        resultSheet.getRange(1, 1, 1, 12).setFontWeight("bold").setBackground("#f0f0f0");
      }

      // 2. Save video to Drive
      const folder = DriveApp.getFolderById(FOLDER_ID);
      const decodedVideo = Utilities.base64Decode(payload.videoBase64);
      const blob = Utilities.newBlob(decodedVideo, 'video/mp4', payload.fileName);
      const file = folder.createFile(blob);
      const videoLink = file.getUrl();

      // 3. Append to Sheet
      resultSheet.appendRow([
        payload.dateTime,
        payload.studentId,
        payload.fullName,
        payload.classNo,
        payload.sport,
        payload.testType,
        payload.totalScore,
        payload.averageScore,
        payload.strengths,
        payload.improvements,
        payload.recommendations,
        videoLink
      ]);

      return response({ status: 'success', videoLink: videoLink });
    }
  } catch (err) {
    return response({ status: 'error', message: err.toString() });
  }
}

function response(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
