/**
 * NZERU EDUCATION HUB — REGISTRATION BACKEND
 * ============================================
 * Free forever on a normal Google account. Deployed as a Google Apps Script
 * Web App. Receives registration form submissions from the website, logs
 * each one to a Google Sheet (acts as your applicant database / future
 * dashboard source), generates a PDF (application + invoice combined),
 * and emails it automatically to NZERU and to the applicant.
 *
 * ── ONE-TIME SETUP ──────────────────────────────────────────────────────
 * 1. Go to https://script.google.com → New Project. Delete the default
 *    code and paste this whole file in.
 * 2. Create a Google Sheet (anywhere in your Drive) to act as the database.
 *    Copy its ID from the URL:
 *    https://docs.google.com/spreadsheets/d/  <-- THIS PART -->  /edit
 *    Paste it into SHEET_ID below.
 * 3. (Optional) Create a Drive folder for payment receipts, copy its ID,
 *    paste into RECEIPTS_FOLDER_ID below. Leave blank to use My Drive root.
 * 4. Click Deploy → New deployment → type: Web app.
 *      - Execute as: Me
 *      - Who has access: Anyone
 * 5. Authorize the requested permissions (Sheets, Docs, Drive, Gmail) —
 *    this is your own Google account, so this is safe and free.
 * 6. Copy the deployed Web App URL. Paste it into js/main.js as
 *    NZERU_BACKEND_URL (see comment there).
 * 7. Whenever you edit this script, you must create a NEW deployment
 *    version (Deploy → Manage deployments → Edit → New version) for
 *    changes to take effect on the live URL.
 *
 * Quotas on a free personal Gmail account: 100 emails/day via GmailApp,
 * effectively unlimited Sheets/Docs usage. Plenty for a school's
 * registration volume. If you outgrow this, move to Google Workspace
 * (1,500 emails/day) — same code, no changes needed.
 * ==========================================================================
 */

const SHEET_ID = 'PASTE_YOUR_GOOGLE_SHEET_ID_HERE';
const RECEIPTS_FOLDER_ID = ''; // optional — leave blank to use My Drive root
const NOTIFY_EMAIL = 'nzerueducationhub@gmail.com';
const TIMEZONE = 'Africa/Blantyre';

function doPost(e) {
  try {
    const payload = JSON.parse(e.postData.contents);
    const formType = payload.formType === 'professional' ? 'professional' : 'school';

    if (!payload.applicationNumber) {
      payload.applicationNumber = generateTrackingNumber();
    }
    payload.submittedAt = payload.submittedAt || new Date().toISOString();

    // 1. Save the payment receipt to Drive, if one was uploaded
    let receiptUrl = '';
    if (payload.receiptBase64 && payload.receiptFileName) {
      receiptUrl = saveReceiptToDrive(payload.receiptBase64, payload.receiptFileName, payload.applicationNumber);
    }

    // 2. Log the application to the Sheet (your applicant database)
    logToSheet(formType, payload, receiptUrl);

    // 3. Generate a combined application + invoice PDF
    const pdfBlob = buildPdf(formType, payload);

    // 4. Email NZERU and the applicant automatically
    sendEmails(formType, payload, pdfBlob, receiptUrl);

    return jsonResponse({ success: true, trackingNumber: payload.applicationNumber });
  } catch (err) {
    return jsonResponse({ success: false, message: String(err && err.message ? err.message : err) });
  }
}

function doGet(e) {
  return ContentService.createTextOutput('NZERU registration backend is running.');
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function generateTrackingNumber() {
  const datePart = Utilities.formatDate(new Date(), TIMEZONE, 'yyyyMMdd');
  const randomPart = Math.floor(1000 + Math.random() * 9000);
  return `NZR-${datePart}-${randomPart}`;
}

function moneyFmt(n) {
  return 'MWK ' + Number(n || 0).toLocaleString('en-US');
}

/* ── SHEET LOGGING ───────────────────────────────────────────────────── */

function getSheet(formType) {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  const name = formType === 'professional' ? 'Professional Applications' : 'School Applications';
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    const headers = formType === 'professional'
      ? ['Tracking #', 'Submitted', 'Full Name', 'Email', 'Phone', 'Residence', 'Course', 'Mode', 'Fee', 'Payment Status', 'Receipt']
      : ['Tracking #', 'Submitted', 'Student Name', 'Gender', 'DOB', 'District', 'Phone', 'Email', 'Guardian', 'Guardian Phone', 'Programme', 'Compulsory Subjects', 'Extra Subjects', 'Fee', 'Payment Status', 'Receipt'];
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function logToSheet(formType, data, receiptUrl) {
  const sheet = getSheet(formType);
  if (formType === 'professional') {
    sheet.appendRow([
      data.applicationNumber, data.submittedAt, data.fullName, data.email, data.phone,
      data.residence, data.course, data.learningMode, data.fee, data.paymentStatus, receiptUrl
    ]);
  } else {
    sheet.appendRow([
      data.applicationNumber, data.submittedAt, data.studentName, data.studentGender, data.studentDob,
      data.studentDistrict, data.studentPhone, data.studentEmail, data.guardianName, data.guardianPhone,
      data.programme, (data.compulsorySubjects || []).join(', '), (data.extraSubjects || []).join(', '),
      data.fee, data.paymentStatus, receiptUrl
    ]);
  }
}

/* ── RECEIPT UPLOAD ──────────────────────────────────────────────────── */

function saveReceiptToDrive(base64DataUrl, fileName, trackingNumber) {
  const match = base64DataUrl.match(/^data:(.*);base64,(.*)$/);
  if (!match) return '';
  const contentType = match[1];
  const raw = match[2];
  const blob = Utilities.newBlob(Utilities.base64Decode(raw), contentType, `${trackingNumber}-${fileName}`);
  const folder = RECEIPTS_FOLDER_ID ? DriveApp.getFolderById(RECEIPTS_FOLDER_ID) : DriveApp.getRootFolder();
  const file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return file.getUrl();
}

/* ── PDF GENERATION (via a temporary Google Doc) ─────────────────────── */

function buildPdf(formType, data) {
  const doc = DocumentApp.create(`NZERU-${data.applicationNumber}`);
  const body = doc.getBody();
  body.setMarginTop(36).setMarginBottom(36).setMarginLeft(50).setMarginRight(50);

  body.appendParagraph('NZERU Education Hub').setHeading(DocumentApp.ParagraphHeading.HEADING1);
  body.appendParagraph(formType === 'professional' ? 'Professional Development Application & Invoice' : 'School Application & Invoice')
    .setHeading(DocumentApp.ParagraphHeading.HEADING2);
  body.appendParagraph(`Application No: ${data.applicationNumber}`);
  body.appendParagraph(`Date: ${Utilities.formatDate(new Date(data.submittedAt), TIMEZONE, 'dd/MM/yyyy')}`);

  if (formType === 'professional') {
    body.appendParagraph('Applicant Details').setHeading(DocumentApp.ParagraphHeading.HEADING3);
    body.appendParagraph(`Name: ${data.fullName || ''}`);
    body.appendParagraph(`Email: ${data.email || ''}`);
    body.appendParagraph(`Phone: ${data.phone || ''}`);
    body.appendParagraph(`Residence: ${data.residence || ''}`);

    body.appendParagraph('Course').setHeading(DocumentApp.ParagraphHeading.HEADING3);
    body.appendParagraph(`Course: ${data.course || ''}`);
    body.appendParagraph(`Learning Mode: ${data.learningMode || ''}`);

    body.appendParagraph('Invoice').setHeading(DocumentApp.ParagraphHeading.HEADING3);
    const table = body.appendTable([
      ['Description', 'Amount'],
      [data.course || 'Course Fee', moneyFmt(data.fee)]
    ]);
    boldRow(table, 0);
  } else {
    body.appendParagraph('Student Details').setHeading(DocumentApp.ParagraphHeading.HEADING3);
    body.appendParagraph(`Name: ${data.studentName || ''}`);
    body.appendParagraph(`Gender: ${data.studentGender || ''}`);
    body.appendParagraph(`DOB: ${data.studentDob || ''}`);
    body.appendParagraph(`District: ${data.studentDistrict || ''}`);
    body.appendParagraph(`Phone: ${data.studentPhone || ''}`);
    body.appendParagraph(`Email: ${data.studentEmail || ''}`);

    body.appendParagraph('Guardian Details').setHeading(DocumentApp.ParagraphHeading.HEADING3);
    body.appendParagraph(`Name: ${data.guardianName || ''}`);
    body.appendParagraph(`Relationship: ${data.guardianRelationship || ''}`);
    body.appendParagraph(`Phone: ${data.guardianPhone || ''}`);
    body.appendParagraph(`Email: ${data.guardianEmail || ''}`);

    body.appendParagraph('Programme & Subjects').setHeading(DocumentApp.ParagraphHeading.HEADING3);
    body.appendParagraph(`Programme: ${data.programme || ''}`);
    body.appendParagraph(`Compulsory Subjects: ${(data.compulsorySubjects || []).join(', ')}`);
    body.appendParagraph(`Extra Subjects: ${(data.extraSubjects || []).join(', ') || 'None'}`);

    body.appendParagraph('Invoice').setHeading(DocumentApp.ParagraphHeading.HEADING3);
    const rows = [['Description', 'Amount'], ['6 Compulsory Subjects', moneyFmt(30000)]];
    const extraCount = (data.extraSubjects || []).length;
    if (extraCount) {
      rows.push([`${extraCount} Extra Subject(s)`, moneyFmt(extraCount * 10000)]);
    }
    rows.push(['Total Due (Monthly)', moneyFmt(data.fee)]);
    const table = body.appendTable(rows);
    boldRow(table, 0);
  }

  body.appendParagraph(`Payment Status: ${data.paymentStatus || 'Pending'}`);
  doc.saveAndClose();

  const pdf = DriveApp.getFileById(doc.getId()).getAs('application/pdf').setName(`NZERU-${data.applicationNumber}.pdf`);
  DriveApp.getFileById(doc.getId()).setTrashed(true); // clean up the temp Doc; only the PDF is kept (attached to the emails)
  return pdf;
}

function boldRow(table, rowIndex) {
  const row = table.getRow(rowIndex);
  for (let i = 0; i < row.getNumCells(); i++) {
    row.getCell(i).editAsText().setBold(true);
  }
}

/* ── EMAIL DELIVERY ──────────────────────────────────────────────────── */

function sendEmails(formType, data, pdfBlob, receiptUrl) {
  const applicantEmail = formType === 'professional' ? data.email : data.studentEmail;
  const applicantName = formType === 'professional' ? data.fullName : data.studentName;
  const subject = `NZERU ${formType === 'professional' ? 'Professional Development' : 'School'} Application — ${data.applicationNumber}`;

  const internalBody = [
    'New application received.',
    '',
    `Tracking #: ${data.applicationNumber}`,
    `Applicant: ${applicantName || 'N/A'}`,
    `Payment status: ${data.paymentStatus || 'Pending'}`,
    receiptUrl ? `Receipt: ${receiptUrl}` : 'Receipt: not uploaded',
    '',
    'Full details are in the attached PDF and in the Google Sheet.'
  ].join('\n');

  GmailApp.sendEmail(NOTIFY_EMAIL, subject, internalBody, {
    attachments: [pdfBlob],
    name: 'NZERU Education Hub Website'
  });

  if (applicantEmail && /\S+@\S+\.\S+/.test(applicantEmail)) {
    const applicantBody = [
      `Dear ${applicantName || 'Applicant'},`,
      '',
      `Thank you for applying to NZERU Education Hub. Your application reference is ${data.applicationNumber}.`,
      '',
      'A copy of your application and invoice is attached for your records.',
      '',
      'Regards,',
      'NZERU Education Hub'
    ].join('\n');

    GmailApp.sendEmail(applicantEmail, `Your NZERU Application — ${data.applicationNumber}`, applicantBody, {
      attachments: [pdfBlob],
      name: 'NZERU Education Hub'
    });
  }
}
