const SS_ID = '1R-m4pW5qqep3N_mAULUszpIBXz4Hjg-ZYndzEuWLsNs'; // Done
var TEST_SS_ID = '1D8yPuLpxj3_aCvaElJOZ1kzauwaq_K3AXSs6shFj0k8';
var FMS_SS_ID = '1wuNtuEZQIeQEn79K_E2RRZ8DNkd0hB307rJdU7aYgNY';

var FMS_SHEET_NAME = 'FMS';
var FMS_DRIVE_FOLDER_ID = '1bGHDO2yOWrsn31hiSioRoSnsMOLWXrcH';
var FMS_HEADER_ROW = 6;
var FMS_DATA_START = 7;
var FMS_HEADERS = [
  'Timestamp', 'Lead Id', 'Dealer Name', 'Phone Number', 'Requirement', 'CRM Name',
  'State', 'Executive Name', 'Category', 'Incoming', 'Priority', 'Call Recording',
  'Planned_1', 'Actual_1', 'Status_1', 'Voice_Note_1',
  'Planned_2', 'Actual_2', 'Status_2', 'Ask_for_the_Business_Card_2', 'Requirement_of_Client_2',
  'Next_Follow-up_Date_2', 'Voice_Note_2', 'Remark(JSON)_2',
  'Planned_3', 'Actual_3', 'Status_3', 'Executive_Name_3', 'Selection_3',
  'Next_Follow-up_Date_3', 'Voice_Note_3', 'Remark(JSON)_3',
  'Planned_4', 'Actual_4', 'Status_4', 'Checklist_4', 'Pricing_Question_4',
  'Next_Follow-up_Date_4', 'Voice_Note_4', 'Remark(JSON)_4',
  'Planned_5', 'Actual_5', 'Status_5', 'Quotation_form_submitted_5', 'Quotation_5', 'Quotation_Value_5',
  'Next_Follow-up_Date_5', 'Voice_Note_5', 'Remark(JSON)_5',
  'Planned_6', 'Actual_6', 'Status_6', 'Next_Follow-up_Date_6', 'Voice_Note_6', 'Remark(JSON)_6',
  'Planned_7', 'Actual_7', 'Status_7', 'Approved_Value_7', 'Approved_Quotation_7',
  'Next_Follow-up_Date_7', 'Voice_Note_7', 'Remark(JSON)_7',
  'Planned_8', 'Actual_8', 'Status(Won/Lost)_8', 'Reason_8', 'O2D_form_submitted_8',
  'Next_Follow-up_Date_8', 'Voice_Note_8', 'Remark(JSON)_8'
];

/* ═══════════════════════════════════════════════════════════════
   TEST PORTAL — External spreadsheet 
   Single tab TestPapers: 1 row per paper, two JSON columns:
     ContentJSON    { sections: [{ questions: [...] }] }
     ResponsesJSON  [{ attempt..., responses: [...] }]
   Extra tabs are merged then deleted.
   ═══════════════════════════════════════════════════════════════ */

var TEST_ADMIN_ROLES = ['admin', 'hr', 'super admin'];
var TEST_TAB_PAPERS = 'TestPapers';
var TEST_ENSURING_ = false;
var TEST_READY_ = false;
var TEST_PAPERS_CACHE_ = null;

var TEST_PAPER_HEADERS = ['TestID', 'WeekLabel', 'Year', 'Month', 'Quarter', 'Title', 'Status', 'CreatedBy', 'CreatedAt', 'PublishedAt', 'ContentJSON', 'ResponsesJSON'];

/**
 * Entry point for the web app.
 */
// Allow iframe embedding in ERP Suite
function doGet(e) {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)  // This Line add by Arjun Rajawat for resolve I frame issue 
    .setTitle('ERP Suite')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * Returns the HTML content for the requested page.
 * Make sure Dashboard.html exists.
 */
function getHtmlContent(pageName) {
  try {
    if (pageName === 'dashboard') {
      return HtmlService.createHtmlOutputFromFile('Dashboard').getContent();
    } else if (pageName === 'sales') {
      return HtmlService.createHtmlOutputFromFile('Sales').getContent();
    } else if (pageName === 'users') {
      return HtmlService.createHtmlOutputFromFile('Users').getContent();
    } else if (pageName === 'leadToSales') {
      return HtmlService.createHtmlOutputFromFile('LeadToSales').getContent();
    } else if (pageName === 'leadToSalesDashboard') {
      try {
        return HtmlService.createHtmlOutputFromFile('leadToSalesDashboard').getContent();
      } catch (ltsdErr) {
        return HtmlService.createHtmlOutputFromFile('LeadToSalesDashboard').getContent();
      }
    } else {
      return '<p>Page not found</p>';
    }
  } catch (err) {
    throw new Error('Could not load ' + pageName + '.html. Please ensure the file exists.');
  }
}

/**
 * Single client entry point for the Weekly Test portal.
 * Test.html calls only this function via google.script.run.
 */
function testApi(action, payload) {
  payload = payload || {};
  try {
    switch (String(action || '')) {
      case 'bootstrap':
        return getTestBootstrap(payload.username, payload.role);
      case 'paperFull':
        return getTestPaperFull(payload.testId, payload.username, payload.role);
      case 'papersList':
        return getTestPapersList(payload.role, payload.filters || {});
      case 'savePaper':
        return saveTestPaper(payload);
      case 'savePaperFull':
        return saveTestPaperFull(payload);
      case 'saveSection':
        return saveTestSection(payload);
      case 'saveQuestion':
        return saveTestQuestion(payload);
      case 'deleteItem':
        return deleteTestItem(payload);
      case 'publish':
        return publishTestPaper(payload.testId, payload.username, payload.role);
      case 'startAttempt':
        return startTestAttempt(payload.testId, payload.username);
      case 'submitAttempt':
        return submitTestAttempt(payload);
      case 'result':
        return getTestResult(payload.attemptId, payload.username, payload.role);
      case 'library':
        return getTestLibrary(payload.role, payload.filters || {});
      case 'reports':
        return getTestReports(payload.role, payload.filters || {});
      case 'filterOptions':
        return getTestFilterOptions(payload.role);
      case 'weekOptions':
        return getTestWeekOptions(payload.role);
      default:
        return { success: false, message: 'Unknown test action: ' + action };
    }
  } catch (e) {
    return {
      success: false,
      message: 'Test module error: ' + (e.message || e) +
        '. Copy the full Code.gs from code.txt (including the TEST PORTAL section) and redeploy.'
    };
  }
}

/**
 * Gets a unique list of usernames from the 'Users' sheet for the login dropdown.
 */
function getUsernames() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Users');
  if (!sheet) return [];
  
  const data = sheet.getDataRange().getValues();
  if (data.length <= 1) return []; // Only headers or empty
  
  // Find the 'Username' column index (default to 0 if not found)
  const headers = data[0];
  const userColIdx = headers.indexOf('Username') !== -1 ? headers.indexOf('Username') : 0;
  
  const usernames = [];
  for (let i = 1; i < data.length; i++) {
    const uname = data[i][userColIdx];
    // Push if it's not empty and not already in the list
    if (uname && usernames.indexOf(uname) === -1) {
      usernames.push(uname);
    }
  }
  
  // Sort alphabetically
  return usernames.sort();
}

function getAllAppPageIds_() {
  return [
    'dashboard', 'sales', 'leadToSales', 'leadToSalesDashboard', 'matrixFms', 'clientDatabaseFms',
    'expenseVsSales', 'meca', 'delegation', 'checklist', 'users', 'salesReport',
    'office', 'metrixReport', 'serviceReport', 'interiorReport', 'test'
  ];
}

function isAdminRole_(role) {
  const r = String(role || '').trim().toLowerCase();
  return r === 'admin' || r === 'super admin';
}

function findHeaderIndex_(headers, names) {
  const list = (names || []).map(function(n) { return String(n || '').trim().toLowerCase(); });
  for (let i = 0; i < headers.length; i++) {
    if (list.indexOf(String(headers[i] || '').trim().toLowerCase()) !== -1) return i;
  }
  return -1;
}

function parseUserPages_(raw, role, checklistDelegationVal) {
  if (isAdminRole_(role)) return getAllAppPageIds_();
  const text = String(raw || '').trim();
  const aliases = {
    dashboard: 'dashboard',
    sales: 'sales',
    leadtosales: 'leadToSales',
    'lead to sales': 'leadToSales',
    leadtosalesdashboard: 'leadToSalesDashboard',
    'lead to sales dashboard': 'leadToSalesDashboard',
    leaddashboard: 'leadToSalesDashboard',
    'lead dashboard': 'leadToSalesDashboard',
    matrixfms: 'matrixFms',
    'matrix fms': 'matrixFms',
    clientdatabasefms: 'clientDatabaseFms',
    'client database fms': 'clientDatabaseFms',
    expensevssales: 'expenseVsSales',
    'expense vs sales': 'expenseVsSales',
    meca: 'meca',
    delegation: 'delegation',
    checklist: 'checklist',
    users: 'users',
    salesreport: 'salesReport',
    'sales reports': 'salesReport',
    'sales report': 'salesReport',
    office: 'office',
    metrixreport: 'metrixReport',
    'metrix report': 'metrixReport',
    servicereport: 'serviceReport',
    'service report': 'serviceReport',
    interiorreport: 'interiorReport',
    'interior report': 'interiorReport',
    test: 'test'
  };
  
  let ids = [];
  if (text.toLowerCase() === 'all' || text === '*') {
    ids = getAllAppPageIds_();
  } else if (text) {
    String(text).split(/[,;|]/).forEach(function(part) {
      const key = String(part || '').trim().toLowerCase();
      if (!key) return;
      const id = aliases[key] || aliases[key.replace(/\s+/g, '')];
      if (id && ids.indexOf(id) === -1) ids.push(id);
    });
  }

  // Check Column F ('Checklist & Delegation') for "Access" or truthy permission
  const cdVal = String(checklistDelegationVal || '').trim().toLowerCase();
  if (cdVal === 'access' || cdVal === 'yes' || cdVal === 'true' || cdVal === '1') {
    if (ids.indexOf('checklist') === -1) ids.push('checklist');
    if (ids.indexOf('delegation') === -1) ids.push('delegation');
  }

  return ids;
}

function getUsersSheetContext_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName('Users');
  if (!sheet) {
    sheet = ss.insertSheet('Users');
    sheet.getRange(1, 1, 1, 5).setValues([['Username', 'Password', 'Role', 'Email', 'Page Visibility']]);
  }

  const lastCol = Math.max(sheet.getLastColumn(), 1);
  const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function(h) {
    return String(h || '').trim();
  });

  function colFor(name, aliases) {
    let idx = findHeaderIndex_(headers, [name].concat(aliases || []));
    if (idx !== -1) return idx;
    const col = headers.length;
    sheet.getRange(1, col + 1).setValue(name);
    headers.push(name);
    return col;
  }

  return {
    sheet: sheet,
    headers: headers,
    userCol: colFor('Username', ['user name']),
    passCol: colFor('Password'),
    roleCol: colFor('Role'),
    emailCol: colFor('Email', ['e-mail']),
    pagesCol: colFor('Page Visibility', ['pages', 'pagevisibility', 'visibility']),
    checklistDelegationCol: colFor('Checklist & Delegation', ['checklist & delegation', 'checklist and delegation', 'checklist delegation'])
  };
}

/**
 * Authenticates the user against the 'Users' sheet.
 */
function authenticateUser(username, password) {
  const ctx = getUsersSheetContext_();
  const sheet = ctx.sheet;
  const data = sheet.getDataRange().getValues();
  if (data.length <= 1) return { success: false, message: 'No users are configured in the Users sheet' };

  for (let i = 1; i < data.length; i++) {
    if (data[i][ctx.userCol] === username) {
      if (data[i][ctx.passCol] == password) {
        const role = data[i][ctx.roleCol] || 'User';
        const cdVal = ctx.checklistDelegationCol !== -1 ? data[i][ctx.checklistDelegationCol] : '';
        return {
          success: true,
          username: username,
          role: role,
          pages: parseUserPages_(data[i][ctx.pagesCol], role, cdVal)
        };
      } else {
        return { success: false, message: 'Incorrect password' };
      }
    }
  }

  return { success: false, message: 'User not found' };
}

/**
 * Returns role and allowed pages for a logged-in username.
 */
function getUserAccess(username) {
  try {
    const target = String(username || '').trim().toLowerCase();
    if (!target) return { success: false, message: 'Username is required' };
    const ctx = getUsersSheetContext_();
    const data = ctx.sheet.getDataRange().getValues();
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][ctx.userCol] || '').trim().toLowerCase() === target) {
        const role = data[i][ctx.roleCol] || 'User';
        const cdVal = ctx.checklistDelegationCol !== -1 ? data[i][ctx.checklistDelegationCol] : '';
        return {
          success: true,
          username: data[i][ctx.userCol],
          role: role,
          pages: parseUserPages_(data[i][ctx.pagesCol], role, cdVal)
        };
      }
    }
    return { success: false, message: 'User not found' };
  } catch (error) {
    return { success: false, message: error.message };
  }
}



/**
 * Fetches product rates from the 'Master' sheet.
 * Column A = Product Name, Column B = Rate
 * Returns { success: true, rates: { "ProductName": rate, ... } }
 */
function getMasterRates() {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName('Master');

    if (!sheet) {
      return { success: false, message: 'Master sheet not found' };
    }

    const lastRow = sheet.getLastRow();
    if (lastRow < 1) {
      return { success: true, rates: {} };
    }

    // Read columns A and B (all rows including header if any)
    const data = sheet.getRange(1, 1, lastRow, 2).getValues();
    const rates = {};

    data.forEach(function(row) {
      const productName = (row[0] || '').toString().trim();
      const rate = row[1];
      if (productName) {
        const numRate = parseFloat(rate);
        rates[productName] = isNaN(numRate) ? 0 : numRate;
      }
    });

    return { success: true, rates: rates };
  } catch (error) {
    return { success: false, message: 'Error fetching Master rates: ' + error.message };
  }
}

/**
 * Fetches all records from the 'Sales' sheet.
 */
/**
 * Best-effort chunked cache helpers (CacheService caps each value at 100KB
 * and the whole cache at ~10MB per script, so large payloads are split into
 * chunks and capped; any failure here must never break the caller).
 */
var SHEET_CACHE_CHUNK_SIZE_ = 90000;
var SHEET_CACHE_MAX_CHUNKS_ = 80; // ~7MB ceiling, stays safely under the ~10MB script-wide cache budget
var SHEET_CACHE_TTL_SECONDS_ = 300; // 5 minutes

function sheetCacheGet_(key) {
  try {
    const cache = CacheService.getScriptCache();
    const meta = cache.get(key + '_meta');
    if (!meta) return null;
    const count = parseInt(meta, 10);
    if (!count || count < 1) return null;
    const chunkKeys = [];
    for (let i = 0; i < count; i++) chunkKeys.push(key + '_' + i);
    const chunks = cache.getAll(chunkKeys);
    let str = '';
    for (let i = 0; i < count; i++) {
      const part = chunks[key + '_' + i];
      if (part === undefined || part === null) return null; // partial/expired cache — treat as miss
      str += part;
    }
    return JSON.parse(str);
  } catch (e) {
    return null; // any cache problem = treat as a normal cache miss
  }
}

function sheetCachePut_(key, obj) {
  try {
    const str = JSON.stringify(obj);
    const count = Math.ceil(str.length / SHEET_CACHE_CHUNK_SIZE_);
    if (count > SHEET_CACHE_MAX_CHUNKS_) return; // too large to cache safely — skip silently
    const cache = CacheService.getScriptCache();
    const payload = {};
    for (let i = 0; i < count; i++) {
      payload[key + '_' + i] = str.slice(i * SHEET_CACHE_CHUNK_SIZE_, (i + 1) * SHEET_CACHE_CHUNK_SIZE_);
    }
    payload[key + '_meta'] = String(count);
    cache.putAll(payload, SHEET_CACHE_TTL_SECONDS_);
  } catch (e) {
    // Caching is a pure optimization — never let it break the actual data fetch
  }
}

function sheetCacheClear_(key) {
  try {
    const cache = CacheService.getScriptCache();
    const meta = cache.get(key + '_meta');
    if (!meta) return;
    const count = parseInt(meta, 10) || 0;
    const keys = [key + '_meta'];
    for (let i = 0; i < count; i++) keys.push(key + '_' + i);
    cache.removeAll(keys);
  } catch (e) {}
}

var SALES_CACHE_KEY_ = 'sales_sheet_v1';

/**
 * Returns Sales sheet data in a compact wire format — {headers, rows} with
 * rows as arrays (not one object per row) — to minimize payload size for
 * very large sheets. Client reconstructs the same row-object shape it always
 * used, so no downstream logic changes. Cached for a few minutes; writes
 * (saveSalesBill/deleteSalesBill/bulkSaveSalesBills) invalidate the cache.
 */
function getSalesSheetData() {
  try {
    const cached = sheetCacheGet_(SALES_CACHE_KEY_);
    if (cached) return cached;

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName('Sales');

    if (!sheet) {
      return { success: false, message: 'Sales sheet not found' };
    }

    // Sheets Advanced Service (REST-based v4 API) instead of SpreadsheetApp —
    // a single batched values.get call, same "as displayed" formatting via
    // FORMATTED_VALUE, avoiding SpreadsheetApp's per-cell range overhead on
    // very large sheets.
    const valueRange = Sheets.Spreadsheets.Values.get(ss.getId(), sheet.getName(), {
      valueRenderOption: 'FORMATTED_VALUE',
      dateTimeRenderOption: 'FORMATTED_STRING'
    });
    const data = valueRange.values || [];
    if (data.length <= 1) {
      const empty = { success: true, headers: ['_rowIndex'], rows: [] };
      sheetCachePut_(SALES_CACHE_KEY_, empty);
      return empty;
    }

    const rawHeaders = data[0];
    const safeHeaders = rawHeaders.map((header, index) => (header || `Column${index}`).toString().trim());
    const headers = ['_rowIndex'].concat(safeHeaders);
    const rows = [];

    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      // Skip completely empty rows
      if (!row.join('').trim()) continue;

      const compactRow = [i + 1];
      for (let c = 0; c < safeHeaders.length; c++) {
        compactRow.push(row[c] !== undefined ? row[c] : '');
      }
      rows.push(compactRow);
    }

    rows.reverse(); // Newest first
    const result = { success: true, headers: headers, rows: rows };
    sheetCachePut_(SALES_CACHE_KEY_, result);
    return result;

  } catch (error) {
    return { success: false, message: 'Error fetching Sales data: ' + error.message };
  }
}

/**
 * Saves a Bill (Master + Detail rows) to the 'Sales' sheet.
 * @param {Object} billData - { master: {DocDate, Bill No, Party, AGENT}, products: [{Product, PRODUCT GRP, ...}, ...] }
 */
function saveSalesBill(billData) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName('Sales');
    
    if (!sheet) {
      return { success: false, message: 'Sales sheet not found' };
    }
    
    const expectedHeaders = ['UUID', 'DocDate', 'Bill No', 'Party', 'AGENT', 'Product', 'PRODUCT GRP', 'Qty1', 'Rate', 'Amount', 'Purc Rate', 'Profit %', 'Profit Amount'];
    
    // Ensure headers exist
    let actualHeaders = [];
    if (sheet.getLastColumn() > 0) {
      actualHeaders = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    }
    if (actualHeaders.length === 0 || actualHeaders[0] === "") {
       sheet.getRange(1, 1, 1, expectedHeaders.length).setValues([expectedHeaders]);
       actualHeaders = expectedHeaders;
    }
    
    const billNo = billData.master['Bill No'];
    if (!billNo) return { success: false, message: 'Bill No is required' };
    
    const data = sheet.getDataRange().getValues();
    const billNoIndex = actualHeaders.indexOf('Bill No');
    const uuidIndex = actualHeaders.indexOf('UUID');
    
    // 1. Delete all existing rows for this Bill No (to cleanly replace them)
    if (billNoIndex !== -1) {
      for (let i = data.length - 1; i >= 1; i--) {
        // use loose equality since sheets might return numbers and JS sends strings
        if (data[i][billNoIndex] == billNo) { 
          sheet.deleteRow(i + 1);
        }
      }
    }
    
    // Re-fetch data to find the current max UUID
    const newData = sheet.getDataRange().getValues();
    let maxId = 0;
    if (uuidIndex !== -1) {
      for (let i = 1; i < newData.length; i++) {
        const val = newData[i][uuidIndex];
        if (val && val.toString().startsWith('Sales-')) {
          const num = parseInt(val.toString().replace('Sales-', ''), 10);
          if (!isNaN(num) && num > maxId) maxId = num;
        }
      }
    }
    
    // 2. Append new rows for each product
    const rowsToInsert = [];
    billData.products.forEach((prod, index) => {
      const rowData = [];
      maxId++;
      const newUUID = 'Sales-' + maxId;
      
      for (let i = 0; i < actualHeaders.length; i++) {
        const h = (actualHeaders[i] || '').toString().trim();
        if (h === 'UUID') {
          rowData.push(newUUID);
        } else if (billData.master[h] !== undefined) {
          rowData.push(billData.master[h]);
        } else if (prod[h] !== undefined) {
          rowData.push(prod[h]);
        } else {
          rowData.push('');
        }
      }
      rowsToInsert.push(rowData);
    });
    
    if (rowsToInsert.length > 0) {
      sheet.getRange(sheet.getLastRow() + 1, 1, rowsToInsert.length, rowsToInsert[0].length).setValues(rowsToInsert);
    }

    sheetCacheClear_(SALES_CACHE_KEY_);
    return { success: true, message: 'Bill saved successfully' };

  } catch (error) {
    return { success: false, message: 'Error saving bill: ' + error.message };
  }
}

/**
 * Deletes all records for a specific Bill No.
 */
function deleteSalesBill(billNo) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName('Sales');
    
    if (!sheet) {
      return { success: false, message: 'Sales sheet not found' };
    }
    
    const data = sheet.getDataRange().getValues();
    if (data.length <= 1) return { success: false, message: 'No data to delete' };
    
    const headers = data[0];
    const billNoIndex = headers.indexOf('Bill No');
    if (billNoIndex === -1) return { success: false, message: 'Bill No column not found' };
    
    let deletedCount = 0;
    for (let i = data.length - 1; i >= 1; i--) {
      if (data[i][billNoIndex] == billNo) {
        sheet.deleteRow(i + 1);
        deletedCount++;
      }
    }
    
    if (deletedCount > 0) {
      sheetCacheClear_(SALES_CACHE_KEY_);
      return { success: true, message: `Successfully deleted ${deletedCount} item(s) for Bill ${billNo}` };
    } else {
      return { success: false, message: 'Bill not found' };
    }
    
  } catch (error) {
    return { success: false, message: 'Error deleting bill: ' + error.message };
  }
}

/**
 * Bulk saves multiple Bills to the 'Sales' sheet.
 * @param {Array} billsDataArray - Array of billData objects.
 */
function bulkSaveSalesBills(billsDataArray) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName('Sales');
    
    if (!sheet) {
      return { success: false, message: 'Sales sheet not found' };
    }
    
    if (!billsDataArray || billsDataArray.length === 0) {
      return { success: true, message: 'No data to save' };
    }
    
    const expectedHeaders = ['UUID', 'DocDate', 'Bill No', 'Party', 'AGENT', 'Product', 'PRODUCT GRP', 'Qty1', 'Rate', 'Amount', 'Purc Rate', 'Profit %', 'Profit Amount'];
    
    // Ensure headers exist
    let actualHeaders = [];
    if (sheet.getLastColumn() > 0) {
      actualHeaders = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    }
    if (actualHeaders.length === 0 || actualHeaders[0] === "") {
       sheet.getRange(1, 1, 1, expectedHeaders.length).setValues([expectedHeaders]);
       actualHeaders = expectedHeaders;
    }
    
    const billNoIndex = actualHeaders.indexOf('Bill No');
    const uuidIndex = actualHeaders.indexOf('UUID');
    
    // Extract all Bill Nos to replace
    const billNosToReplace = new Set();
    billsDataArray.forEach(b => {
      if (b.master && b.master['Bill No']) {
        billNosToReplace.add(b.master['Bill No'].toString());
      }
    });
    
    // 1. Delete existing rows for these Bill Nos
    if (billNoIndex !== -1 && billNosToReplace.size > 0) {
      const data = sheet.getDataRange().getValues();
      for (let i = data.length - 1; i >= 1; i--) {
        const rowBillNo = data[i][billNoIndex];
        if (rowBillNo !== undefined && billNosToReplace.has(rowBillNo.toString())) { 
          sheet.deleteRow(i + 1);
        }
      }
    }
    
    // 2. Find current max UUID
    const newData = sheet.getDataRange().getValues();
    let maxId = 0;
    if (uuidIndex !== -1) {
      for (let i = 1; i < newData.length; i++) {
        const val = newData[i][uuidIndex];
        if (val && val.toString().startsWith('Sales-')) {
          const num = parseInt(val.toString().replace('Sales-', ''), 10);
          if (!isNaN(num) && num > maxId) maxId = num;
        }
      }
    }
    
    // 3. Build new rows
    const rowsToInsert = [];
    billsDataArray.forEach(billData => {
      if (!billData.master || !billData.master['Bill No']) return; // skip invalid
      
      if (!billData.products || billData.products.length === 0) return;
      
      billData.products.forEach(prod => {
        const rowData = [];
        maxId++;
        const newUUID = 'Sales-' + maxId;
        
        for (let i = 0; i < actualHeaders.length; i++) {
          const h = (actualHeaders[i] || '').toString().trim();
          if (h === 'UUID') {
            rowData.push(newUUID);
          } else if (billData.master[h] !== undefined) {
            rowData.push(billData.master[h]);
          } else if (prod[h] !== undefined) {
            rowData.push(prod[h]);
          } else {
            rowData.push('');
          }
        }
        rowsToInsert.push(rowData);
      });
    });
    
    // 4. Insert all rows
    if (rowsToInsert.length > 0) {
      sheet.getRange(sheet.getLastRow() + 1, 1, rowsToInsert.length, rowsToInsert[0].length).setValues(rowsToInsert);
    }
    
    sheetCacheClear_(SALES_CACHE_KEY_);
    return { success: true, message: `Successfully imported ${billsDataArray.length} bills.` };

  } catch (error) {
    return { success: false, message: 'Error in bulk save: ' + error.message };
  }
}

var EVS_HEADERS = ['Name', 'Date', 'Sales', 'Expense', 'Salary'];

/**
 * Gets or creates the ExpenseVsSales sheet with the expected headers.
 */
function getExpenseVsSalesSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName('ExpenseVsSales');
  if (!sheet) {
    sheet = ss.insertSheet('ExpenseVsSales');
    sheet.getRange(1, 1, 1, EVS_HEADERS.length).setValues([EVS_HEADERS]);
    sheet.getRange(1, 1, 1, EVS_HEADERS.length).setFontWeight('bold');
    return sheet;
  }

  let actualHeaders = [];
  if (sheet.getLastColumn() > 0) {
    actualHeaders = sheet.getRange(1, 1, 1, Math.max(sheet.getLastColumn(), EVS_HEADERS.length)).getValues()[0];
  }
  const firstHeader = String(actualHeaders[0] || '').trim();
  if (!firstHeader) {
    sheet.getRange(1, 1, 1, EVS_HEADERS.length).setValues([EVS_HEADERS]);
    sheet.getRange(1, 1, 1, EVS_HEADERS.length).setFontWeight('bold');
  }
  return sheet;
}

function parseEvsNumber_(val) {
  if (val === null || val === undefined || val === '') return 0;
  if (typeof val === 'number' && !isNaN(val)) return val;
  let str = String(val).trim();
  if (!str || str === '-' || str === '--') return 0;
  let isNegative = false;
  if (str.charAt(0) === '(' && str.charAt(str.length - 1) === ')') {
    isNegative = true;
    str = str.slice(1, -1);
  } else if (str.charAt(0) === '-') {
    isNegative = true;
    str = str.substring(1);
  }
  str = str.replace(/,/g, '').replace(/ /g, '').replace(/₹/g, '').replace(/Rs\.?/gi, '');
  const num = parseFloat(str);
  if (isNaN(num)) return 0;
  return isNegative ? -num : num;
}

function mapEvsRow_(headers, row, rowIndex) {
  const obj = { _rowIndex: rowIndex };
  headers.forEach(function(header, index) {
    const h = String(header || '').trim();
    if (!h) return;
    let val = row[index];
    if (h === 'Date') {
      obj[h] = formatDateForSheet(val);
    } else if (h === 'Sales' || h === 'Expense' || h === 'Salary') {
      obj[h] = parseEvsNumber_(val);
    } else {
      obj[h] = val !== undefined && val !== null ? val : '';
    }
  });
  return obj;
}

/**
 * Fetches all records from the ExpenseVsSales sheet.
 */
function getExpenseVsSalesData() {
  try {
    const sheet = getExpenseVsSalesSheet_();
    const lastRow = sheet.getLastRow();
    if (lastRow <= 1) return { success: true, data: [] };

    const lastCol = Math.max(sheet.getLastColumn(), EVS_HEADERS.length);
    const data = sheet.getRange(1, 1, lastRow, lastCol).getValues();
    const headers = data[0];
    const result = [];

    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      if (!row.join('').toString().trim()) continue;
      result.push(mapEvsRow_(headers, row, i + 1));
    }

    result.reverse();
    return { success: true, data: result };
  } catch (error) {
    return { success: false, message: 'Error fetching Expense vs Sales data: ' + error.message };
  }
}

function buildEvsRowValues_(headers, entry) {
  return headers.map(function(header) {
    const h = String(header || '').trim();
    if (h === 'Date') return parseDateForSheetWrite(entry.Date || entry.date || '');
    if (h === 'Name') return String(entry.Name || entry.name || '').trim();
    if (h === 'Sales') return parseEvsNumber_(entry.Sales !== undefined ? entry.Sales : entry.sales);
    if (h === 'Expense') return parseEvsNumber_(entry.Expense !== undefined ? entry.Expense : entry.expense);
    if (h === 'Salary') return parseEvsNumber_(entry.Salary !== undefined ? entry.Salary : entry.salary);
    return entry[h] !== undefined ? entry[h] : '';
  });
}

/**
 * Creates or updates a single ExpenseVsSales row.
 * Pass _rowIndex to update an existing row.
 */
function saveExpenseVsSalesEntry(entry) {
  try {
    entry = entry || {};
    const name = String(entry.Name || entry.name || '').trim();
    if (!name) return { success: false, message: 'Name is required' };
    if (!entry.Date && !entry.date) return { success: false, message: 'Date is required' };

    const sheet = getExpenseVsSalesSheet_();
    const lastCol = Math.max(sheet.getLastColumn(), EVS_HEADERS.length);
    let headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
    if (!String(headers[0] || '').trim()) {
      sheet.getRange(1, 1, 1, EVS_HEADERS.length).setValues([EVS_HEADERS]);
      headers = EVS_HEADERS.slice();
    }

    const rowValues = buildEvsRowValues_(headers, entry);
    const rowIndex = parseInt(entry._rowIndex, 10);

    if (rowIndex && rowIndex > 1) {
      if (rowIndex > sheet.getLastRow()) {
        return { success: false, message: 'Entry not found. Please refresh and try again.' };
      }
      sheet.getRange(rowIndex, 1, 1, headers.length).setValues([rowValues]);
      return { success: true, message: 'Entry updated successfully' };
    }

    sheet.getRange(sheet.getLastRow() + 1, 1, 1, headers.length).setValues([rowValues]);
    return { success: true, message: 'Entry created successfully' };
  } catch (error) {
    return { success: false, message: 'Error saving entry: ' + error.message };
  }
}

/**
 * Deletes a single ExpenseVsSales row by sheet row index.
 */
function deleteExpenseVsSalesEntry(rowIndex) {
  try {
    const idx = parseInt(rowIndex, 10);
    if (!idx || idx <= 1) return { success: false, message: 'Invalid row' };

    const sheet = getExpenseVsSalesSheet_();
    if (idx > sheet.getLastRow()) return { success: false, message: 'Entry not found' };

    sheet.deleteRow(idx);
    return { success: true, message: 'Entry deleted successfully' };
  } catch (error) {
    return { success: false, message: 'Error deleting entry: ' + error.message };
  }
}

/**
 * Bulk-appends ExpenseVsSales rows from import.
 */
function bulkSaveExpenseVsSales(rowsArray) {
  try {
    if (!rowsArray || rowsArray.length === 0) {
      return { success: true, message: 'No data to import' };
    }

    const sheet = getExpenseVsSalesSheet_();
    const lastCol = Math.max(sheet.getLastColumn(), EVS_HEADERS.length);
    let headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
    if (!String(headers[0] || '').trim()) {
      sheet.getRange(1, 1, 1, EVS_HEADERS.length).setValues([EVS_HEADERS]);
      headers = EVS_HEADERS.slice();
    }

    const rowsToInsert = [];
    rowsArray.forEach(function(entry) {
      const name = String((entry && (entry.Name || entry.name)) || '').trim();
      if (!name) return;
      rowsToInsert.push(buildEvsRowValues_(headers, entry));
    });

    if (rowsToInsert.length === 0) {
      return { success: false, message: 'No valid rows found. Name is required on every row.' };
    }

    sheet.getRange(sheet.getLastRow() + 1, 1, rowsToInsert.length, headers.length).setValues(rowsToInsert);
    return { success: true, message: 'Successfully imported ' + rowsToInsert.length + ' row(s).' };
  } catch (error) {
    return { success: false, message: 'Error in bulk import: ' + error.message };
  }
}

var EVS_TARGET_SHEET_NAME = 'ExpenseVsSales Target';
var EVS_TARGET_HEADERS = ['Name', 'Type', 'Q1', 'Q2', 'Q3', 'Q4'];

function normalizeEvsTargetType_(val) {
  const t = String(val || '').trim().toLowerCase();
  if (!t) return '';
  if (t === 'salary' || t === 'sal' || t.indexOf('salary') !== -1) return 'Salary';
  if (t === 'expense' || t === 'exp' || t.indexOf('exp') !== -1 || t.indexOf('convey') !== -1) return 'Expense';
  return String(val || '').trim();
}

function getExpenseVsSalesTargetSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(EVS_TARGET_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(EVS_TARGET_SHEET_NAME);
    sheet.getRange(1, 1, 1, EVS_TARGET_HEADERS.length).setValues([EVS_TARGET_HEADERS]);
    sheet.getRange(1, 1, 1, EVS_TARGET_HEADERS.length).setFontWeight('bold');
    return sheet;
  }

  let actualHeaders = [];
  if (sheet.getLastColumn() > 0) {
    actualHeaders = sheet.getRange(1, 1, 1, Math.max(sheet.getLastColumn(), EVS_TARGET_HEADERS.length)).getValues()[0];
  }
  if (!String(actualHeaders[0] || '').trim()) {
    sheet.getRange(1, 1, 1, EVS_TARGET_HEADERS.length).setValues([EVS_TARGET_HEADERS]);
    sheet.getRange(1, 1, 1, EVS_TARGET_HEADERS.length).setFontWeight('bold');
  }
  return sheet;
}

/**
 * Fetches quarterly Expense / Salary plans from 'ExpenseVsSales Target'.
 * Headers: Name, Type, Q1, Q2, Q3, Q4
 */
function getExpenseVsSalesTargetData() {
  try {
    const sheet = getExpenseVsSalesTargetSheet_();
    const lastRow = sheet.getLastRow();
    if (lastRow <= 1) return { success: true, data: [] };

    const lastCol = Math.max(sheet.getLastColumn(), EVS_TARGET_HEADERS.length);
    const data = sheet.getRange(1, 1, lastRow, lastCol).getValues();
    const headers = data[0];
    const result = [];

    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      if (!row.join('').toString().trim()) continue;
      const obj = { _sheetRow: i + 1 };
      headers.forEach(function(header, index) {
        const h = String(header || '').trim();
        if (!h) return;
        let val = row[index];
        if (h === 'Type') val = normalizeEvsTargetType_(val);
        else if (h === 'Q1' || h === 'Q2' || h === 'Q3' || h === 'Q4') val = parseEvsNumber_(val);
        else if (h === 'Name') val = val !== undefined && val !== null ? String(val).trim() : '';
        obj[h] = val;
      });
      if (!obj.Name) continue;
      result.push(obj);
    }

    return { success: true, data: result };
  } catch (error) {
    return { success: false, message: 'Error fetching Expense vs Sales targets: ' + error.message };
  }
}

/**
 * Upserts Expense / Salary quarterly plans into 'ExpenseVsSales Target'
 * keyed by Name + Type. Does not clear other rows.
 */
function saveExpenseVsSalesTargetData(targetsArray) {
  try {
    const sheet = getExpenseVsSalesTargetSheet_();
    const headers = EVS_TARGET_HEADERS.slice();
    if (sheet.getLastRow() === 0) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    }

    const rowKey = function(r) {
      return String(r.Name || '').trim().toUpperCase() + '||' + normalizeEvsTargetType_(r.Type);
    };

    const toRowArray = function(t) {
      return [
        String(t.Name || '').trim(),
        normalizeEvsTargetType_(t.Type),
        parseEvsNumber_(t.Q1),
        parseEvsNumber_(t.Q2),
        parseEvsNumber_(t.Q3),
        parseEvsNumber_(t.Q4)
      ];
    };

    const lastRow = sheet.getLastRow();
    const keyToRow = {};
    if (lastRow > 1) {
      const existingData = sheet.getRange(2, 1, lastRow - 1, headers.length).getValues();
      for (let i = 0; i < existingData.length; i++) {
        const obj = {};
        headers.forEach(function(h, j) { obj[h] = existingData[i][j]; });
        if (!String(obj.Name || '').trim()) continue;
        const k = rowKey(obj);
        if (keyToRow[k] === undefined) keyToRow[k] = i + 2;
      }
    }

    let appendRow = Math.max(2, lastRow + 1);
    const usedSheetRows = {};
    let savedCount = 0;

    (targetsArray || []).forEach(function(t) {
      if (!t) return;
      const name = String(t.Name || '').trim();
      const type = normalizeEvsTargetType_(t.Type);
      if (!name || !type) return;

      const rowValues = toRowArray({ Name: name, Type: type, Q1: t.Q1, Q2: t.Q2, Q3: t.Q3, Q4: t.Q4 });
      let targetRow = null;

      if (t._sheetRow && t._sheetRow >= 2 && !usedSheetRows[t._sheetRow]) {
        targetRow = parseInt(t._sheetRow, 10);
      }
      if (!targetRow) {
        const k = rowKey({ Name: name, Type: type });
        if (keyToRow[k] !== undefined && !usedSheetRows[keyToRow[k]]) {
          targetRow = keyToRow[k];
        }
      }

      if (targetRow) {
        sheet.getRange(targetRow, 1, 1, headers.length).setValues([rowValues]);
        usedSheetRows[targetRow] = true;
      } else {
        if (appendRow > sheet.getMaxRows()) {
          sheet.insertRowsAfter(sheet.getMaxRows(), 1);
        }
        sheet.getRange(appendRow, 1, 1, headers.length).setValues([rowValues]);
        usedSheetRows[appendRow] = true;
        keyToRow[rowKey({ Name: name, Type: type })] = appendRow;
        appendRow++;
      }
      savedCount++;
    });

    return { success: true, message: 'Saved ' + savedCount + ' expense/salary plan row(s).' };
  } catch (error) {
    return { success: false, message: 'Error saving Expense vs Sales targets: ' + error.message };
  }
}

/** Normalise sheet date values to yyyy-MM-dd strings for the client. */
function formatDateForSheet(val) {
  if (val === null || val === undefined || val === '') return '';
  if (val instanceof Date && !isNaN(val.getTime())) {
    return Utilities.formatDate(val, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  }
  const s = String(val).trim();
  if (!s) return '';
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const slashMatch = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/);
  if (slashMatch) {
    const day = parseInt(slashMatch[1], 10);
    const mon = parseInt(slashMatch[2], 10);
    let yr = parseInt(slashMatch[3], 10);
    if (yr < 100) yr += 2000;
    return yr + '-' + String(mon).padStart(2, '0') + '-' + String(day).padStart(2, '0');
  }
  const d = new Date(s);
  if (!isNaN(d.getTime())) {
    return Utilities.formatDate(d, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  }
  return s;
}

/** Convert yyyy-MM-dd (or sheet date) to a Date object for writing to the sheet. */
function parseDateForSheetWrite(val) {
  const formatted = formatDateForSheet(val);
  if (!formatted) return '';
  const m = formatted.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) {
    return new Date(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10));
  }
  return formatted;
}

/**
 * Fetches all records from the 'Target' sheet.
 */
function getTargetData() {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName('Target');
    if (!sheet) {
      sheet = ss.insertSheet('Target');
      sheet.getRange('A1:L1').setValues([['Agent Name', 'Party', 'Q1', 'Q2', 'Q3', 'Q4', 'Zonal Head', 'Type of Dealer', 'Primary/Secondary', 'DOB', 'DOJ', 'DOA']]);
      return { success: true, data: [] };
    }
    const data = sheet.getDataRange().getValues();
    if (data.length <= 1) return { success: true, data: [] };
    
    const headers = data[0];
    const result = [];
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      let obj = { _sheetRow: i + 1 };
      headers.forEach((header, index) => {
        const h = (header || '').toString().trim();
        let val = row[index];
        if (h === 'DOB' || h === 'DOJ' || h === 'DOA') {
          val = formatDateForSheet(val);
        }
        obj[h] = val;
      });
      result.push(obj);
    }
    return { success: true, data: result };
  } catch (error) {
    return { success: false, message: error.message };
  }
}

/**
 * Saves targets — updates only matching sheet rows in place; never clears or deletes rows.
 */
function saveTargetData(targetsArray) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName('Target');
    if (!sheet) {
      sheet = ss.insertSheet('Target');
    }

    const headers = ['Agent Name', 'Party', 'Q1', 'Q2', 'Q3', 'Q4', 'Zonal Head', 'Type of Dealer', 'Primary/Secondary', 'DOB', 'DOJ', 'DOA'];
    if (sheet.getLastRow() === 0) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    }

    const rowKey = function(r) {
      return ((r.Party || '').toString().trim().toUpperCase() + '||' + (r['Agent Name'] || '').toString().trim().toUpperCase());
    };

    const toRowArray = function(t) {
      return [
        t['Agent Name'] || '',
        t.Party || '',
        t.Q1 || 0,
        t.Q2 || 0,
        t.Q3 || 0,
        t.Q4 || 0,
        t['Zonal Head'] || '',
        t['Type of Dealer'] || '',
        t['Primary/Secondary'] || '',
        parseDateForSheetWrite(t.DOB),
        parseDateForSheetWrite(t.DOJ),
        parseDateForSheetWrite(t.DOA)
      ];
    };

    const lastRow = sheet.getLastRow();
    const keyToRow = {};
    if (lastRow > 1) {
      const existingData = sheet.getRange(2, 1, lastRow - 1, headers.length).getValues();
      for (let i = 0; i < existingData.length; i++) {
        const obj = {};
        headers.forEach(function(h, j) { obj[h] = existingData[i][j]; });
        if (!(obj.Party || '').toString().trim()) continue;
        const k = rowKey(obj);
        if (keyToRow[k] === undefined) keyToRow[k] = i + 2;
      }
    }

    let appendRow = Math.max(2, lastRow + 1);
    const usedSheetRows = {};

    (targetsArray || []).forEach(function(t) {
      if (!t || !(t.Party || '').toString().trim()) return;

      const rowValues = toRowArray(t);
      let targetRow = null;

      if (t._sheetRow && t._sheetRow >= 2 && !usedSheetRows[t._sheetRow]) {
        targetRow = parseInt(t._sheetRow, 10);
      }
      if (!targetRow) {
        const k = rowKey(t);
        if (keyToRow[k] !== undefined && !usedSheetRows[keyToRow[k]]) {
          targetRow = keyToRow[k];
        }
      }

      if (targetRow) {
        sheet.getRange(targetRow, 1, 1, headers.length).setValues([rowValues]);
        usedSheetRows[targetRow] = true;
      } else {
        if (appendRow > sheet.getMaxRows()) {
          sheet.insertRowsAfter(sheet.getMaxRows(), 1);
        }
        sheet.getRange(appendRow, 1, 1, headers.length).setValues([rowValues]);
        usedSheetRows[appendRow] = true;
        keyToRow[rowKey(t)] = appendRow;
        appendRow++;
      }
    });

    const dobCol = headers.indexOf('DOB') + 1;
    const doaCol = headers.indexOf('DOA') + 1;
    const fmtLast = sheet.getLastRow();
    if (fmtLast > 1 && dobCol > 0 && doaCol > 0) {
      sheet.getRange(2, dobCol, fmtLast, doaCol).setNumberFormat('yyyy-mm-dd');
    }

    return { success: true, message: 'Saved ' + (targetsArray || []).length + ' row(s).' };
  } catch (error) {
    return { success: false, message: error.message };
  }
}

/**
 * Fetches all records from the 'Category Target' sheet.
 */
function getCategoryTargetData() {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName('Category Target');
    if (!sheet) {
      sheet = ss.insertSheet('Category Target');
      sheet.getRange('A1:G1').setValues([['Zone', 'Agent Name', 'Category', 'Q1', 'Q2', 'Q3', 'Q4']]);
      return { success: true, data: [] };
    }
    const data = sheet.getDataRange().getValues();
    if (data.length <= 1) return { success: true, data: [] };
    
    const headers = data[0];
    const result = [];
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      let obj = { _sheetRow: i + 1 };
      headers.forEach((header, index) => {
        obj[(header || '').toString().trim()] = row[index];
      });
      result.push(obj);
    }
    return { success: true, data: result };
  } catch (error) {
    return { success: false, message: error.message };
  }
}

/**
 * Saves category targets universally.
 */
function saveCategoryTargetData(targetsArray) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName('Category Target');
    if (!sheet) {
      sheet = ss.insertSheet('Category Target');
    }
    
    sheet.clearContents();
    sheet.getRange('A1:G1').setValues([['Zone', 'Agent Name', 'Category', 'Q1', 'Q2', 'Q3', 'Q4']]);
    
    // Insert new
    if (targetsArray && targetsArray.length > 0) {
      const rowsToInsert = targetsArray.map(t => [t.Zone || '', t['Agent Name'] || '', t.Category || '', t.Q1 || 0, t.Q2 || 0, t.Q3 || 0, t.Q4 || 0]);
      sheet.getRange(2, 1, rowsToInsert.length, 7).setValues(rowsToInsert);
    }
    
    return { success: true };
  } catch (error) {
    return { success: false, message: error.message };
  }
}

/**
 * Fetches all records from the 'Reward' sheet.
 * Expected headers: ['Name', 'Slab/Reward', 'Q1', 'Q2', 'Q3', 'Q4']
 */
function getRewardData() {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName('Reward');
    if (!sheet) {
      sheet = ss.insertSheet('Reward');
      sheet.getRange('A1:F1').setValues([['Name', 'Slab/Reward', 'Q1', 'Q2', 'Q3', 'Q4']]);
      return { success: true, data: [] };
    }
    const data = sheet.getDataRange().getValues();
    if (data.length <= 1) return { success: true, data: [] };

    const headers = data[0];
    const result = [];
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      if (!row.join('').toString().trim()) continue;
      let obj = {};
      headers.forEach((header, index) => {
        obj[(header || '').toString().trim()] = row[index];
      });
      result.push(obj);
    }
    return { success: true, data: result };
  } catch (error) {
    return { success: false, message: error.message };
  }
}

/**
 * Saves reward slab rows to the 'Reward' sheet.
 */
function saveRewardData(rewardArray) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName('Reward');
    if (!sheet) {
      sheet = ss.insertSheet('Reward');
    }

    sheet.clearContents();
    sheet.getRange('A1:F1').setValues([['Name', 'Slab/Reward', 'Q1', 'Q2', 'Q3', 'Q4']]);

    if (rewardArray && rewardArray.length > 0) {
      const rowsToInsert = rewardArray.map(r => [
        r.Name || '',
        r['Slab/Reward'] || '',
        r.Q1 || 0,
        r.Q2 || 0,
        r.Q3 || 0,
        r.Q4 || 0
      ]);
      sheet.getRange(2, 1, rowsToInsert.length, 6).setValues(rowsToInsert);
    }

    return { success: true };
  } catch (error) {
    return { success: false, message: error.message };
  }
}

/**
 * Fetches all records from the 'Agent Planner' sheet.
 */
function getAgentPlannerData() {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName('Agent Planner');
    if (!sheet) {
      sheet = ss.insertSheet('Agent Planner');
      sheet.getRange('A1:H1').setValues([['Agent', 'Q1_M', 'Q2_M', 'Q3_M', 'Q4_M', 'DOB', 'DOJ', 'DOA']]);
      return { success: true, data: [] };
    }
    const data = sheet.getDataRange().getValues();
    if (data.length <= 1) return { success: true, data: [] };
    
    const headers = data[0];
    const result = [];
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      let obj = { _sheetRow: i + 1 };
      headers.forEach((header, index) => {
        const h = (header || '').toString().trim();
        let val = row[index];
        if (h === 'DOB' || h === 'DOJ' || h === 'DOA') {
          val = formatDateForSheet(val);
        }
        obj[h] = val;
      });
      result.push(obj);
    }
    return { success: true, data: result };
  } catch (error) {
    return { success: false, message: error.message };
  }
}

/**
 * Saves agent planner targets — updates only matching sheet rows in place; never clears or deletes rows.
 */
function saveAgentPlannerData(targetsArray) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName('Agent Planner');
    if (!sheet) {
      sheet = ss.insertSheet('Agent Planner');
    }

    const headers = ['Agent', 'Q1_M', 'Q2_M', 'Q3_M', 'Q4_M', 'DOB', 'DOJ', 'DOA'];
    if (sheet.getLastRow() === 0) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    }

    const agentKey = function(r) {
      return (r.Agent || '').toString().trim().toUpperCase();
    };

    const toRowArray = function(t) {
      return [
        t.Agent || '',
        t.Q1_M || 0,
        t.Q2_M || 0,
        t.Q3_M || 0,
        t.Q4_M || 0,
        parseDateForSheetWrite(t.DOB),
        parseDateForSheetWrite(t.DOJ),
        parseDateForSheetWrite(t.DOA)
      ];
    };

    const lastRow = sheet.getLastRow();
    const keyToRow = {};
    if (lastRow > 1) {
      const existingData = sheet.getRange(2, 1, lastRow - 1, headers.length).getValues();
      for (let i = 0; i < existingData.length; i++) {
        const obj = {};
        headers.forEach(function(h, j) { obj[h] = existingData[i][j]; });
        const k = agentKey(obj);
        if (!k) continue;
        if (keyToRow[k] === undefined) keyToRow[k] = i + 2;
      }
    }

    let appendRow = Math.max(2, lastRow + 1);
    const usedSheetRows = {};

    (targetsArray || []).forEach(function(t) {
      if (!t || !agentKey(t)) return;

      const rowValues = toRowArray(t);
      let targetRow = null;

      if (t._sheetRow && t._sheetRow >= 2 && !usedSheetRows[t._sheetRow]) {
        targetRow = parseInt(t._sheetRow, 10);
      }
      if (!targetRow) {
        const k = agentKey(t);
        if (keyToRow[k] !== undefined && !usedSheetRows[keyToRow[k]]) {
          targetRow = keyToRow[k];
        }
      }

      if (targetRow) {
        sheet.getRange(targetRow, 1, 1, headers.length).setValues([rowValues]);
        usedSheetRows[targetRow] = true;
      } else {
        if (appendRow > sheet.getMaxRows()) {
          sheet.insertRowsAfter(sheet.getMaxRows(), 1);
        }
        sheet.getRange(appendRow, 1, 1, headers.length).setValues([rowValues]);
        usedSheetRows[appendRow] = true;
        keyToRow[agentKey(t)] = appendRow;
        appendRow++;
      }
    });

    const dobCol = headers.indexOf('DOB') + 1;
    const doaCol = headers.indexOf('DOA') + 1;
    const fmtLast = sheet.getLastRow();
    if (fmtLast > 1 && dobCol > 0 && doaCol > 0) {
      sheet.getRange(2, dobCol, fmtLast, doaCol).setNumberFormat('yyyy-mm-dd');
    }

    return { success: true, message: 'Saved ' + (targetsArray || []).length + ' row(s).' };
  } catch (error) {
    return { success: false, message: error.message };
  }
}

/**
 * Fetches all records from the 'Meca' sheet.
 */
function getMecaSheetData() {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName('Meca');
    
    if (!sheet) {
      return { success: false, message: 'Meca sheet not found' };
    }
    
    const data = sheet.getDataRange().getValues();
    if (data.length <= 1) return { success: true, data: [] };
    
    const headers = data[0];
    const results = [];
    
    const tz = Session.getScriptTimeZone();
    
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      let obj = { _rowIndex: i + 1 };
      headers.forEach((header, index) => {
        if (header) {
          let val = row[index];
          if (val instanceof Date) {
            if (header === 'Date') {
              val = Utilities.formatDate(val, tz, "dd MMM yy");
            } else {
              val = Utilities.formatDate(val, tz, "dd MMM yy HH:mm:ss");
            }
          }
          obj[header] = val;
        }
      });
      results.push(obj);
    }
    
    return { success: true, data: results };
  } catch (error) {
    return { success: false, message: error.message };
  }
}

/**
 * Saves multiple records to the 'Meca' sheet.
 * Used for CSV bulk import.
 */
function saveMecaData(rowsData) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName('Meca');
    
    if (!sheet) {
      // Create if it doesn't exist
      sheet = ss.insertSheet('Meca');
      // Set headers from the first row of data if available
      if (rowsData && rowsData.length > 0) {
        const headers = Object.keys(rowsData[0]);
        sheet.appendRow(headers);
      }
    }
    
    if (!rowsData || rowsData.length === 0) return { success: true, message: 'No data to save' };
    
    // Get headers to map columns properly
    const headerRange = sheet.getRange(1, 1, 1, sheet.getLastColumn() || 1);
    const headers = headerRange.getValues()[0];
    
    const newRows = [];
    
    rowsData.forEach(row => {
      const rowArr = [];
      headers.forEach(header => {
        rowArr.push(row[header] !== undefined ? row[header] : '');
      });
      newRows.push(rowArr);
    });
    
    if (newRows.length > 0) {
      const startRow = sheet.getLastRow() + 1;
      sheet.getRange(startRow, 1, newRows.length, Math.max(1, newRows[0].length)).setValues(newRows);
    }
    
    return { success: true, message: `Successfully imported ${newRows.length} records.` };
  } catch (error) {
    return { success: false, message: error.message };
  }
}

/**
 * Fetches all users from 'Users' sheet.
 */
function getAllUsers() {
  try {
    const ctx = getUsersSheetContext_();
    const data = ctx.sheet.getDataRange().getValues();
    if (data.length <= 1) return { success: true, data: [] };

    const users = [];
    for (let i = 1; i < data.length; i++) {
      if (data[i][ctx.userCol]) {
        const role = data[i][ctx.roleCol] || 'User';
        const pageValue = data[i][ctx.pagesCol] || '';
        const cdVal = ctx.checklistDelegationCol !== -1 ? data[i][ctx.checklistDelegationCol] : '';
        users.push({
          Username: data[i][ctx.userCol],
          Password: data[i][ctx.passCol],
          Role: role,
          Email: data[i][ctx.emailCol] || '',
          PageVisibility: pageValue,
          ChecklistDelegation: cdVal,
          pages: parseUserPages_(pageValue, role, cdVal)
        });
      }
    }
    return { success: true, data: users };
  } catch (error) {
    return { success: false, message: error.message };
  }
}

/**
 * Returns the email address for a username from the Users sheet.
 * Checks both the active spreadsheet and the test spreadsheet.
 */
function getUserEmailByUsername_(username) {
  try {
    const target = String(username || '').trim().toLowerCase();
    if (!target) return '';

    const spreadsheets = [];
    try {
      const active = SpreadsheetApp.getActiveSpreadsheet();
      if (active) spreadsheets.push(active);
    } catch (e) {}
    try {
      if (typeof testSs_ === 'function') {
        const testSs = testSs_();
        if (testSs && spreadsheets.indexOf(testSs) === -1) spreadsheets.push(testSs);
      }
    } catch (e) {}

    for (let s = 0; s < spreadsheets.length; s++) {
      const sheet = spreadsheets[s].getSheetByName('Users');
      if (!sheet) continue;
      const data = sheet.getDataRange().getValues();
      if (data.length <= 1) continue;

      const headers = data[0].map(function(h) { return String(h || '').trim(); });
      let userCol = -1;
      let emailCol = -1;
      headers.forEach(function(h, idx) {
        const key = h.toLowerCase();
        if (key === 'username' || key === 'user name') userCol = idx;
        if (key === 'email' || key === 'e-mail') emailCol = idx;
      });
      if (userCol === -1) userCol = 0;
      if (emailCol === -1) emailCol = 3;

      for (let i = 1; i < data.length; i++) {
        if (String(data[i][userCol] || '').trim().toLowerCase() === target) {
          const email = String(data[i][emailCol] || '').trim();
          if (email && email.indexOf('@') !== -1) return email;
        }
      }
    }
    return '';
  } catch (e) {
    return '';
  }
}

/**
 * Saves or updates a user.
 */
function saveUserRecord(originalUsername, userObj) {
  try {
    const ctx = getUsersSheetContext_();
    const sheet = ctx.sheet;
    const data = sheet.getDataRange().getValues();

    if (!userObj.Username) return { success: false, message: 'Username is required' };

    const pageValue = isAdminRole_(userObj.Role)
      ? 'all'
      : String(userObj.PageVisibility || '').trim();

    if (originalUsername !== userObj.Username) {
      for (let i = 1; i < data.length; i++) {
        if (data[i][ctx.userCol] === userObj.Username) {
          return { success: false, message: 'Username already exists' };
        }
      }
    }

    if (originalUsername) {
      for (let i = 1; i < data.length; i++) {
        if (data[i][ctx.userCol] === originalUsername) {
          const row = i + 1;
          const numCols = Math.max(sheet.getLastColumn(), ctx.headers.length, ctx.pagesCol + 1);
          const newValues = new Array(numCols).fill('');
          for (let c = 0; c < data[i].length; c++) newValues[c] = data[i][c];

          newValues[ctx.userCol] = userObj.Username;
          newValues[ctx.passCol] = userObj.Password;
          newValues[ctx.roleCol] = userObj.Role;
          newValues[ctx.emailCol] = userObj.Email || '';
          newValues[ctx.pagesCol] = pageValue;

          sheet.getRange(row, 1, 1, numCols).setValues([newValues]);
          return { success: true };
        }
      }
    }

    const newValues = new Array(Math.max(ctx.headers.length, ctx.pagesCol + 1)).fill('');
    newValues[ctx.userCol] = userObj.Username;
    newValues[ctx.passCol] = userObj.Password;
    newValues[ctx.roleCol] = userObj.Role;
    newValues[ctx.emailCol] = userObj.Email || '';
    newValues[ctx.pagesCol] = pageValue;
    sheet.appendRow(newValues);

    return { success: true };
  } catch (error) {
    return { success: false, message: error.message };
  }
}

/**
 * Deletes a user.
 */
function deleteUserRecord(username) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName('Users');
    if (!sheet) return { success: false, message: 'Users sheet not found' };
    
    const data = sheet.getDataRange().getValues();
    if (data.length <= 1) return { success: false, message: 'No users to delete' };
    
    const headers = data[0];
    const userCol = headers.indexOf('Username') !== -1 ? headers.indexOf('Username') : 0;
    
    for (let i = data.length - 1; i >= 1; i--) {
      if (data[i][userCol] === username) {
        sheet.deleteRow(i + 1);
        return { success: true };
      }
    }
    
    return { success: false, message: 'User not found' };
  } catch (error) {
    return { success: false, message: error.message };
  }
}

/**
 * Fetches all records from the 'Holiday List' sheet.
 */
function getHolidaysData() {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName('Holiday List');
    
    if (!sheet) {
      return { success: false, message: 'Holiday List sheet not found' };
    }
    
    const data = sheet.getDataRange().getValues();
    if (data.length <= 1) return { success: true, data: [] };
    
    const headers = data[0];
    const results = [];
    
    const tz = Session.getScriptTimeZone();
    
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      let obj = {};
      headers.forEach((header, index) => {
        if (header) {
          let val = row[index];
          if (val instanceof Date) {
             val = Utilities.formatDate(val, tz, "yyyy-MM-dd");
          } else if (val) {
             const strVal = String(val).trim();
             const slashMatch = strVal.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/);
             if (slashMatch) {
               const day = parseInt(slashMatch[1], 10);
               const mon = parseInt(slashMatch[2], 10);
               let   yr  = parseInt(slashMatch[3], 10);
               if (yr < 100) yr += 2000;
               val = `${yr}-${String(mon).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
             }
          }
          obj[header] = val;
        }
      }); 
      if (obj.Date) {
         results.push(obj);
      }
    }
    
    return { success: true, data: results };
  } catch (error) {
    return { success: false, message: error.message };
  }
}

/**
 * Fetches Brand Report Data from external sheet.
 */
function getBrandReportDataExternal() {
  try {
    const ss = SpreadsheetApp.openById(SS_ID);
    const sheet = ss.getSheetByName('Sheet1');
    
    if (!sheet) {
      return { success: false, message: 'Sheet1 not found in the target spreadsheet' };
    }
    
    const data = sheet.getDataRange().getValues();
    const displayData = sheet.getDataRange().getDisplayValues();
    if (data.length <= 1) return { success: true, data: [] };
    
    const headers = data[0];
    const dataRows = data.slice(1);
    
    const docDateIdx = headers.indexOf('DocDate');
    const productGroupIdx = headers.indexOf('Product Group');
    const amountIdx = headers.indexOf('Amount');
    const agentIdx = headers.indexOf('Agent');
    
    if (docDateIdx === -1 || productGroupIdx === -1 || amountIdx === -1) {
      return { success: false, message: 'Required columns not found (DocDate, Product Group, Amount)' };
    }
    
    const result = dataRows.map((row, index) => {
      let displayRow = displayData[index + 1];
      let valDocDate = displayRow[docDateIdx];
      
      let rawAgent = agentIdx !== -1 ? (displayRow[agentIdx] || '').toString() : '';
      let cleanAgent = rawAgent.includes('*') ? rawAgent.split('*')[1].trim().toUpperCase() : rawAgent.trim().toUpperCase();
      
      return {
        DocDate: valDocDate,
        ProductGroup: row[productGroupIdx],
        Amount: row[amountIdx],
        Agent: cleanAgent
      };
    });
    
    return { success: true, data: result };
  } catch (error) {
    return { success: false, message: error.message };
  }
}

/**
 * Saves planned targets for agents to the external sheet.
 * @param {Array} targets Array of objects: { weekLabel, agent, meetings, converted, revenue }
 */
function saveAgentTargetsExternal(targets) {
  try {
    const ss = SpreadsheetApp.openById(SS_ID);
    let sheet = ss.getSheetByName('Sheet4');
    
    if (!sheet) {
      sheet = ss.insertSheet('Sheet4');
      sheet.appendRow(['Week Label', 'Agent', 'Planned Meetings', 'Planned Converted Clients', 'Planned Revenue', 'Timestamp']);
    }
    
    const timestamp = new Date();
    const data = sheet.getDataRange().getValues();
    
    targets.forEach(t => {
      let foundRowIdx = -1;
      // Search from bottom up to find the most recent matching week and agent
      for (let i = data.length - 1; i > 0; i--) {
        if (data[i][0] === t.weekLabel && data[i][1] === t.agent) {
          foundRowIdx = i + 1; // 1-indexed row number
          break;
        }
      }
      
      if (foundRowIdx !== -1) {
        // Update existing record
        sheet.getRange(foundRowIdx, 3, 1, 4).setValues([[t.meetings, t.converted, t.revenue, timestamp]]);
      } else {
        // Append new record
        sheet.appendRow([t.weekLabel, t.agent, t.meetings, t.converted, t.revenue, timestamp]);
      }
    });
    
    return { success: true, message: 'Targets saved successfully.' };
  } catch (error) {
    return { success: false, message: error.message };
  }
}

/**
 * Fetches planned targets for agents for a specific week from the external sheet.
 * @param {string} weekLabel The week string to match.
 */
function getAgentTargetsExternal(weekLabel) {
  try {
    const ss = SpreadsheetApp.openById(SS_ID);
    let sheet = ss.getSheetByName('Sheet4');
    
    if (!sheet) {
      return { success: true, data: [] }; // No data yet
    }
    
    const data = sheet.getDataRange().getValues();
    if (data.length <= 1) return { success: true, data: [] };
    
    let targets = {};
    
    // We scan from top to bottom, so newer entries overwrite older ones for the same agent/week in our map
    for (let i = 1; i < data.length; i++) {
      let row = data[i];
      if (row[0] === weekLabel) {
        let agent = row[1];
        targets[agent] = {
          meetings: row[2] || 0,
          converted: row[3] || 0,
          revenue: row[4] || 0
        };
      }
    }
    
    return { success: true, data: targets };
  } catch (error) {
    return { success: false, message: error.message };
  }
}

/**
 * Fetches all planned targets for agents from the external sheet.
 */
function getAllAgentTargetsExternal() {
  try {
    const ss = SpreadsheetApp.openById(SS_ID);
    let sheet = ss.getSheetByName('Sheet4');
    
    if (!sheet) {
      return { success: true, data: [] };
    }
    
    const data = sheet.getDataRange().getValues();
    if (data.length <= 1) return { success: true, data: [] };
    
    let result = [];
    for (let i = 1; i < data.length; i++) {
      let row = data[i];
      result.push({
        weekLabel: row[0],
        agent: row[1],
        meetings: parseFloat(row[2]) || 0,
        converted: parseFloat(row[3]) || 0,
        revenue: parseFloat(row[4]) || 0
      });
    }
    
    return { success: true, data: result };
  } catch (error) {
    return { success: false, message: error.message };
  }
}

/* ═══════════════════════════════════════════════════════════════
   TEST PORTAL — External spreadsheet 
   Single tab TestPapers: 1 row per paper, two JSON columns:
     ContentJSON    { sections: [{ questions: [...] }] }
     ResponsesJSON  [{ attempt..., responses: [...] }]
   Extra tabs are merged then deleted.
   ═══════════════════════════════════════════════════════════════ */

function testSs_() {
  return SpreadsheetApp.openById(TEST_SS_ID);
}

function testIsAdmin_(role) {
  const r = String(role || '').trim().toLowerCase();
  return TEST_ADMIN_ROLES.indexOf(r) !== -1;
}

function testNewId_(prefix) {
  return (prefix || 'TST') + '-' + Date.now() + '-' + Math.floor(Math.random() * 10000);
}

function testFormatDateTime_(d) {
  if (!d) d = new Date();
  if (!(d instanceof Date)) d = new Date(d);
  return Utilities.formatDate(d, Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm:ss');
}

function testNormalizeDateTime_(v) {
  if (v === null || v === undefined || v === '') return '';
  if (v instanceof Date) return testFormatDateTime_(v);
  const s = String(v).trim();
  if (!s) return '';
  if (/^\d{2}\/\d{2}\/\d{4}\s+\d{2}:\d{2}:\d{2}$/.test(s)) return s;
  const d = new Date(s);
  if (!isNaN(d.getTime())) return testFormatDateTime_(d);
  return s;
}

function testIsoWeekMeta_(date) {
  date = date || new Date();
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const isoYear = d.getUTCFullYear();
  const yearStart = new Date(Date.UTC(isoYear, 0, 1));
  const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  const month = date.getMonth() + 1;
  return {
    weekLabel: isoYear + '-W' + String(weekNo).padStart(2, '0'),
    year: isoYear,
    month: month,
    quarter: 'Q' + Math.ceil(month / 3)
  };
}

function testAddDays_(d, days) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() + days);
  return x;
}

function testFormatDateIso_(d) {
  return Utilities.formatDate(d, Session.getScriptTimeZone(), 'yyyy-MM-dd');
}

function testFormatDateShort_(d) {
  return Utilities.formatDate(d, Session.getScriptTimeZone(), 'dd MMM yyyy');
}

/** Upcoming Saturday for the active test cycle (Sun–Fri → next Sat; Sat → today). */
function testGetThisTestSaturday_() {
  const today = new Date();
  const dow = today.getDay();
  const sat = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (dow === 6) return sat;
  sat.setDate(sat.getDate() + (dow === 0 ? 6 : (6 - dow)));
  return sat;
}

function testSaturdayFromWeekLabel_(weekLabel) {
  const m = String(weekLabel || '').match(/^(\d{4})-W(\d{1,2})$/);
  if (!m) return null;
  const isoYear = parseInt(m[1], 10);
  const week = parseInt(m[2], 10);
  const jan4 = new Date(isoYear, 0, 4);
  const dayOfWeek = jan4.getDay() || 7;
  const mondayW1 = new Date(jan4.getFullYear(), jan4.getMonth(), jan4.getDate());
  mondayW1.setDate(jan4.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
  return testAddDays_(mondayW1, (week - 1) * 7 + 5);
}

function testMondayFromWeekLabel_(weekLabel) {
  const sat = testSaturdayFromWeekLabel_(weekLabel);
  return sat ? testAddDays_(sat, -5) : null;
}

function testWeekRangeDisplay_(weekLabel) {
  const mon = testMondayFromWeekLabel_(weekLabel);
  const sat = testSaturdayFromWeekLabel_(weekLabel);
  if (!mon || !sat) return '';
  return testFormatDateShort_(mon) + ' – ' + testFormatDateShort_(sat);
}

function testWeekDisplay_(weekLabel) {
  const range = testWeekRangeDisplay_(weekLabel);
  const sat = testSaturdayFromWeekLabel_(weekLabel);
  if (!range || !sat) return String(weekLabel || '');
  return range + ' · Test Sat ' + testFormatDateShort_(sat) + ' (' + weekLabel + ')';
}

function testGetCurrentWeekLabel_() {
  return testIsoWeekMeta_(testGetThisTestSaturday_()).weekLabel;
}

function testEnsureSheet_(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
  } else if (sheet.getLastRow() < 1) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function testSheetHeaders_(sheet) {
  if (!sheet || sheet.getLastColumn() < 1) return [];
  return sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(function(h) {
    return String(h || '').trim();
  });
}

function testEnsureHeaderRow_(sheet, headers) {
  if (!sheet) return;
  const lastCol = Math.max(sheet.getLastColumn(), headers.length);
  const existing = lastCol >= 1 ? sheet.getRange(1, 1, 1, lastCol).getValues()[0] : [];
  for (let i = 0; i < headers.length; i++) {
    if (String(existing[i] || '').trim() !== headers[i]) {
      sheet.getRange(1, i + 1).setValue(headers[i]).setFontWeight('bold');
    }
  }
  sheet.setFrozenRows(1);
}

function testParseJson_(raw, fallback) {
  if (raw === null || raw === undefined || raw === '') return fallback;
  if (typeof raw === 'object') return raw == null ? fallback : raw;
  try {
    const parsed = JSON.parse(String(raw));
    return parsed == null ? fallback : parsed;
  } catch (e) {
    return fallback;
  }
}

function testSafeJson_(obj) {
  const s = JSON.stringify(obj == null ? [] : obj);
  if (s.length > 49000) {
    throw new Error('JSON is too large for a single Google Sheet cell (50k limit). Reduce questions or attempts.');
  }
  return s;
}

function testEmptyContent_() {
  return { sections: [] };
}

function testGetContent_(paper) {
  const c = testParseJson_(paper ? paper.contentJson : '', testEmptyContent_());
  if (!c || typeof c !== 'object' || Array.isArray(c)) return testEmptyContent_();
  return { sections: Array.isArray(c.sections) ? c.sections : [] };
}

function testGetResponses_(paper) {
  const fromCol = testParseJson_(paper ? paper.responsesJson : '', []);
  if (Array.isArray(fromCol) && fromCol.length) return fromCol;
  const mixed = testParseJson_(paper ? paper.contentJson : '', {});
  if (mixed && Array.isArray(mixed.attempts) && mixed.attempts.length) return mixed.attempts;
  return Array.isArray(fromCol) ? fromCol : [];
}

function testInvalidateCache_() {
  TEST_PAPERS_CACHE_ = null;
}

function testQuestionsFromContent_(testId, content) {
  const out = [];
  (content && content.sections ? content.sections : []).forEach(function(s) {
    (s.questions || []).forEach(function(q) {
      out.push({
        questionId: String(q.questionId || ''),
        testId: testId,
        sectionId: String(s.sectionId || q.sectionId || ''),
        questionText: String(q.questionText || ''),
        optionA: String(q.optionA || ''),
        optionB: String(q.optionB || ''),
        optionC: String(q.optionC || ''),
        optionD: String(q.optionD || ''),
        correctOption: String(q.correctOption || '').toUpperCase(),
        sortOrder: parseInt(q.sortOrder, 10) || 0
      });
    });
  });
  return out;
}

function testWritePaperRow_(p) {
  const content = p.content || testGetContent_(p);
  const cleanContent = { sections: Array.isArray(content.sections) ? content.sections : [] };
  const attempts = Array.isArray(p.attempts) ? p.attempts : testGetResponses_(p);
  const values = [
    p.testId, p.weekLabel, p.year, p.month, p.quarter, p.title, p.status,
    p.createdBy, testNormalizeDateTime_(p.createdAt), testNormalizeDateTime_(p.publishedAt || ''),
    testSafeJson_(cleanContent),
    testSafeJson_(attempts)
  ];
  if (p._row) testUpdateCells_(TEST_TAB_PAPERS, p._row, values);
  else testAppendRow_(TEST_TAB_PAPERS, values);
}

function testReadRawSheet_(sheet, mapper) {
  if (!sheet) return [];
  const last = sheet.getLastRow();
  const lastCol = sheet.getLastColumn();
  if (last < 2 || lastCol < 1) return [];
  const values = sheet.getRange(2, 1, last - 1, lastCol).getValues();
  const out = [];
  for (let i = 0; i < values.length; i++) {
    const obj = mapper(values[i]);
    obj._row = i + 2;
    out.push(obj);
  }
  return out;
}

function testFindSheet_(ss, names) {
  for (let i = 0; i < names.length; i++) {
    const sh = ss.getSheetByName(names[i]);
    if (sh) return sh;
  }
  return null;
}

function testMigratePaperContent_(ss) {
  const papersSheet = ss.getSheetByName(TEST_TAB_PAPERS);
  if (!papersSheet) return;
  testEnsureHeaderRow_(papersSheet, TEST_PAPER_HEADERS);

  const secSheet = testFindSheet_(ss, ['TestSections', 'TestSections_Legacy']);
  const qSheet = testFindSheet_(ss, ['TestQuestions', 'TestQuestions_Legacy']);
  const secLegacy = secSheet && testSheetHeaders_(secSheet)[0] === 'SectionID';
  const qLegacy = qSheet && testSheetHeaders_(qSheet)[0] === 'QuestionID';
  if (!secLegacy && !qLegacy) return;

  const sections = secLegacy ? testReadRawSheet_(secSheet, function(r) {
    return {
      sectionId: String(r[0] || ''), testId: String(r[1] || ''), name: String(r[2] || ''),
      sortOrder: parseInt(r[3], 10) || 0
    };
  }) : [];
  const questions = qLegacy ? testReadRawSheet_(qSheet, function(r) {
    return {
      questionId: String(r[0] || ''), testId: String(r[1] || ''), sectionId: String(r[2] || ''),
      questionText: String(r[3] || ''), optionA: String(r[4] || ''), optionB: String(r[5] || ''),
      optionC: String(r[6] || ''), optionD: String(r[7] || ''),
      correctOption: String(r[8] || '').toUpperCase(), sortOrder: parseInt(r[9], 10) || 0
    };
  }) : [];

  const papers = testReadPapers_();
  papers.forEach(function(p) {
    const existing = testGetContent_(p);
    if (existing.sections && existing.sections.length) return;
    const pSecs = sections.filter(function(s) { return s.testId === p.testId; })
      .sort(function(a, b) { return a.sortOrder - b.sortOrder; });
    const pQs = questions.filter(function(q) { return q.testId === p.testId; });
    if (!pSecs.length && !pQs.length) return;
    const orphanQs = pQs.filter(function(q) {
      return !pSecs.some(function(s) { return s.sectionId === q.sectionId; });
    });
    const secList = pSecs.slice();
    if (orphanQs.length) {
      secList.push({
        sectionId: testNewId_('SEC'), testId: p.testId, name: 'Questions',
        sortOrder: secList.length + 1, _orphan: true
      });
    }
    p.content = {
      sections: secList.map(function(s) {
        const qs = s._orphan ? orphanQs : pQs.filter(function(q) { return q.sectionId === s.sectionId; });
        qs.sort(function(a, b) { return a.sortOrder - b.sortOrder; });
        return {
          sectionId: s.sectionId,
          name: s.name,
          sortOrder: s.sortOrder,
          questions: qs.map(function(q) {
            return {
              questionId: q.questionId, questionText: q.questionText,
              optionA: q.optionA, optionB: q.optionB, optionC: q.optionC, optionD: q.optionD,
              correctOption: q.correctOption, sortOrder: q.sortOrder
            };
          })
        };
      })
    };
    p.attempts = testGetResponses_(p);
    testWritePaperRow_(p);
  });
}

function testAttemptUsername_(a) {
  return String((a && (a.username || a.userName)) || '').trim();
}

function testNormalizeAttempt_(a, testId, weekLabel) {
  return {
    attemptId: String(a.attemptId || ''),
    weekLabel: String(a.weekLabel || weekLabel || ''),
    username: testAttemptUsername_(a),
    startedAt: testNormalizeDateTime_(a.startedAt),
    submittedAt: testNormalizeDateTime_(a.submittedAt),
    score: parseInt(a.score, 10) || 0,
    total: parseInt(a.total, 10) || 0,
    percentage: parseFloat(a.percentage) || 0,
    status: String(a.status || ''),
    responses: Array.isArray(a.responses) ? a.responses : []
  };
}

function testCollectAttemptsFromSheets_(ss) {
  const byTest = {};
  function addList(testId, list, weekLabel) {
    if (!testId || !list || !list.length) return;
    if (!byTest[testId]) byTest[testId] = [];
    list.forEach(function(raw) {
      const a = testNormalizeAttempt_(raw, testId, weekLabel);
      if (!a.attemptId) return;
      if (byTest[testId].some(function(x) { return x.attemptId === a.attemptId; })) return;
      byTest[testId].push(a);
    });
  }

  ss.getSheets().forEach(function(sheet) {
    const name = sheet.getName();
    if (name === TEST_TAB_PAPERS) return;
    const h = testSheetHeaders_(sheet);
    if (!h.length) return;

    if (h[0] === 'TestID' && (h[1] === 'AttemptsJSON' || name.indexOf('TestAttempts') === 0)) {
      testReadRawSheet_(sheet, function(r) {
        addList(String(r[0] || ''), testParseJson_(r[1], []));
        return {};
      });
      return;
    }

    if (h[0] === 'AttemptID') {
      const oldAttempts = testReadRawSheet_(sheet, function(r) {
        return {
          attemptId: String(r[0] || ''), testId: String(r[1] || ''), weekLabel: String(r[2] || ''),
          username: String(r[3] || ''), startedAt: testNormalizeDateTime_(r[4]),
          submittedAt: testNormalizeDateTime_(r[5]), score: parseInt(r[6], 10) || 0,
          total: parseInt(r[7], 10) || 0, percentage: parseFloat(r[8]) || 0,
          status: String(r[9] || '')
        };
      });
      const respSheet = testFindSheet_(ss, ['TestResponses', 'TestResponses_Legacy']);
      const respLegacy = respSheet && testSheetHeaders_(respSheet)[0] === 'ResponseID';
      const responses = respLegacy ? testReadRawSheet_(respSheet, function(r) {
        return {
          attemptId: String(r[1] || ''), questionId: String(r[2] || ''),
          selectedOption: String(r[3] || '').toUpperCase(),
          isCorrect: String(r[4] || '').toLowerCase() === 'true' || r[4] === true
        };
      }) : [];
      const respByAttempt = {};
      responses.forEach(function(r) {
        if (!respByAttempt[r.attemptId]) respByAttempt[r.attemptId] = [];
        respByAttempt[r.attemptId].push({
          questionId: r.questionId, selectedOption: r.selectedOption, isCorrect: !!r.isCorrect
        });
      });
      oldAttempts.forEach(function(a) {
        a.responses = respByAttempt[a.attemptId] || [];
        addList(a.testId, [a], a.weekLabel);
      });
    }
  });
  return byTest;
}

function testMigrateAttemptsIntoPapers_(ss) {
  const byTest = testCollectAttemptsFromSheets_(ss);
  if (!Object.keys(byTest).length) return;
  const papers = testReadPapers_();
  papers.forEach(function(p) {
    const incoming = byTest[p.testId];
    if (!incoming || !incoming.length) return;
    if (testGetResponses_(p).length) return;
    p.content = testGetContent_(p);
    p.attempts = incoming;
    testWritePaperRow_(p);
  });
}

function testSplitMixedContentIntoResponsesColumn_() {
  const papers = testReadPapers_();
  papers.forEach(function(p) {
    const parsed = testParseJson_(p.contentJson, {});
    const mixed = parsed && Array.isArray(parsed.attempts) ? parsed.attempts : [];
    const col = testParseJson_(p.responsesJson, []);
    const hasMixed = !!(parsed && Object.prototype.hasOwnProperty.call(parsed, 'attempts'));
    if (!hasMixed && Array.isArray(col)) return;
    p.content = { sections: parsed && Array.isArray(parsed.sections) ? parsed.sections : [] };
    p.attempts = (Array.isArray(col) && col.length) ? col : mixed;
    testWritePaperRow_(p);
  });
}

function testDeleteExtraTestSheets_(ss) {
  const keep = String(TEST_TAB_PAPERS).toLowerCase();
  ss.getSheets().slice().forEach(function(sh) {
    if (String(sh.getName()).toLowerCase() === keep) return;
    if (ss.getSheets().length <= 1) return;
    try { ss.deleteSheet(sh); } catch (e) {}
  });
}

function testNeedsCleanup_(ss) {
  const sheets = ss.getSheets();
  if (sheets.length !== 1 || String(sheets[0].getName()) !== TEST_TAB_PAPERS) return true;
  return testSheetHeaders_(sheets[0]).indexOf('ResponsesJSON') === -1;
}

var TEST_READY_PROPERTY_ = 'testSheetsReady_v1';

function ensureTestSheets_() {
  // TEST_READY_/TEST_ENSURING_ are plain script variables, which do NOT
  // persist between separate google.script.run executions in Apps Script —
  // so without a persistent flag this whole one-time migration (including a
  // sheet-wide setNumberFormat write) was re-running on every single call,
  // which is what made every Dashboard load slow. PropertiesService persists
  // across executions, so this now truly runs only once.
  if (TEST_READY_ || TEST_ENSURING_) return;
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty(TEST_READY_PROPERTY_) === '1') {
    TEST_READY_ = true;
    return;
  }
  TEST_ENSURING_ = true;
  try {
    const ss = testSs_();
    let papers = ss.getSheetByName(TEST_TAB_PAPERS);
    if (!papers) papers = testEnsureSheet_(ss, TEST_TAB_PAPERS, TEST_PAPER_HEADERS);
    else testEnsureHeaderRow_(papers, TEST_PAPER_HEADERS);

    if (testNeedsCleanup_(ss)) {
      testMigratePaperContent_(ss);
      testMigrateAttemptsIntoPapers_(ss);
      testDeleteExtraTestSheets_(ss);
    }
    testSplitMixedContentIntoResponsesColumn_();
    testFormatDateColumns_(ss);
    TEST_READY_ = true;
    props.setProperty(TEST_READY_PROPERTY_, '1');
  } finally {
    TEST_ENSURING_ = false;
  }
}

function testFormatDateColumns_(ss) {
  const papers = ss.getSheetByName(TEST_TAB_PAPERS);
  if (!papers) return;
  const last = papers.getLastRow();
  const lastCol = papers.getLastColumn();
  if (last >= 2) papers.getRange(2, 9, last - 1, 2).setNumberFormat('@');
  if (lastCol >= 11) papers.getRange(1, 11, Math.max(last, 1), Math.min(2, lastCol - 10)).setNumberFormat('@');
}

function testReadRows_(tabName, headers, mapper) {
  ensureTestSheets_();
  const sheet = testSs_().getSheetByName(tabName);
  if (!sheet) return [];
  const last = sheet.getLastRow();
  if (last < 2) return [];
  const col = headers.length;
  const values = sheet.getRange(2, 1, last - 1, col).getValues();
  const out = [];
  for (let i = 0; i < values.length; i++) {
    const obj = mapper(values[i]);
    obj._row = i + 2;
    out.push(obj);
  }
  return out;
}

function testReadPapers_() {
  if (TEST_PAPERS_CACHE_) return TEST_PAPERS_CACHE_;
  TEST_PAPERS_CACHE_ = testReadRows_(TEST_TAB_PAPERS, TEST_PAPER_HEADERS, function(r) {
    return {
      testId: String(r[0] || ''), weekLabel: String(r[1] || ''), year: parseInt(r[2], 10) || 0,
      month: parseInt(r[3], 10) || 0, quarter: String(r[4] || ''), title: String(r[5] || ''),
      status: String(r[6] || 'draft'), createdBy: String(r[7] || ''), createdAt: testNormalizeDateTime_(r[8]),
      publishedAt: testNormalizeDateTime_(r[9]), contentJson: r[10] || '', responsesJson: r[11] || ''
    };
  });
  return TEST_PAPERS_CACHE_;
}

function testFindPaper_(testId) {
  return testReadPapers_().find(function(p) { return p.testId === testId; }) || null;
}

function testReadSections_() {
  const out = [];
  testReadPapers_().forEach(function(p) {
    testGetContent_(p).sections.forEach(function(s) {
      out.push({
        sectionId: String(s.sectionId || ''), testId: p.testId,
        name: String(s.name || ''), sortOrder: parseInt(s.sortOrder, 10) || 0
      });
    });
  });
  return out;
}

function testReadQuestions_() {
  const out = [];
  testReadPapers_().forEach(function(p) {
    testQuestionsFromContent_(p.testId, testGetContent_(p)).forEach(function(q) { out.push(q); });
  });
  return out;
}

function testFlattenAttempt_(a, testId, weekLabel, row) {
  return {
    attemptId: String(a.attemptId || ''),
    testId: testId,
    weekLabel: String(a.weekLabel || weekLabel || ''),
    username: testAttemptUsername_(a),
    startedAt: testNormalizeDateTime_(a.startedAt),
    submittedAt: testNormalizeDateTime_(a.submittedAt),
    score: parseInt(a.score, 10) || 0,
    total: parseInt(a.total, 10) || 0,
    percentage: parseFloat(a.percentage) || 0,
    status: String(a.status || ''),
    responses: Array.isArray(a.responses) ? a.responses : [],
    _row: row
  };
}

function testReadAttempts_() {
  const out = [];
  testReadPapers_().forEach(function(p) {
    testGetResponses_(p).forEach(function(a) {
      out.push(testFlattenAttempt_(a, p.testId, p.weekLabel, p._row));
    });
  });
  return out;
}

function testWritePaperAttempts_(paper, attempts) {
  paper.content = testGetContent_(paper);
  paper.attempts = attempts || [];
  testWritePaperRow_(paper);
}

function testAppendRow_(tabName, row) {
  ensureTestSheets_();
  testInvalidateCache_();
  testSs_().getSheetByName(tabName).appendRow(row);
}

function testUpdateCells_(tabName, row, values) {
  ensureTestSheets_();
  testInvalidateCache_();
  const sheet = testSs_().getSheetByName(tabName);
  const normalized = values.map(function(v) {
    if (v instanceof Date) return testFormatDateTime_(v);
    return v;
  });
  sheet.getRange(row, 1, 1, normalized.length).setValues([normalized]);
}

function testDeleteRow_(tabName, row) {
  ensureTestSheets_();
  testInvalidateCache_();
  testSs_().getSheetByName(tabName).deleteRow(row);
}

function testPaperToPublic_(p) {
  const sat = testSaturdayFromWeekLabel_(p.weekLabel);
  const weekRangeDisplay = testWeekRangeDisplay_(p.weekLabel);
  return {
    testId: p.testId, weekLabel: p.weekLabel, year: p.year, month: p.month, quarter: p.quarter,
    title: p.title, status: p.status, createdBy: p.createdBy, createdAt: p.createdAt, publishedAt: p.publishedAt,
    testDate: sat ? testFormatDateIso_(sat) : '',
    testDateDisplay: sat ? testFormatDateShort_(sat) : '',
    weekRangeDisplay: weekRangeDisplay,
    weekDisplay: testWeekDisplay_(p.weekLabel)
  };
}

function testQuestionForUser_(q) {
  return {
    questionId: q.questionId, testId: q.testId, sectionId: q.sectionId, questionText: q.questionText,
    optionA: q.optionA, optionB: q.optionB, optionC: q.optionC, optionD: q.optionD, sortOrder: q.sortOrder
  };
}

function testQuestionForAdmin_(q) {
  const o = testQuestionForUser_(q);
  o.correctOption = q.correctOption;
  return o;
}

function testBuildPaperFull_(testId, includeAnswers) {
  const paper = testFindPaper_(testId);
  if (!paper) return null;
  const content = testGetContent_(paper);
  const sections = (content.sections || []).slice().sort(function(a, b) {
    return (parseInt(a.sortOrder, 10) || 0) - (parseInt(b.sortOrder, 10) || 0);
  });
  const questions = testQuestionsFromContent_(testId, content);
  const mapQ = includeAnswers ? testQuestionForAdmin_ : testQuestionForUser_;
  return {
    paper: testPaperToPublic_(paper),
    sections: sections.map(function(s) {
      const secQs = questions.filter(function(q) { return q.sectionId === s.sectionId; })
        .sort(function(a, b) { return a.sortOrder - b.sortOrder; });
      return {
        sectionId: s.sectionId, testId: testId, name: s.name, sortOrder: s.sortOrder,
        questions: secQs.map(mapQ)
      };
    }),
    questionCount: questions.length
  };
}

function testRequireAdmin_(role) {
  if (!testIsAdmin_(role)) throw new Error('Admin access required');
}

function testApplyFilters_(papers, filters) {
  filters = filters || {};
  return papers.filter(function(p) {
    if (filters.weekLabel && p.weekLabel !== filters.weekLabel) return false;
    if (filters.year && String(p.year) !== String(filters.year)) return false;
    if (filters.month && String(p.month) !== String(filters.month)) return false;
    if (filters.quarter && p.quarter !== filters.quarter) return false;
    if (filters.status && p.status !== filters.status) return false;
    return true;
  });
}

function testPaperHasAttempts_(testId) {
  const p = testFindPaper_(testId);
  return !!(p && testGetResponses_(p).length);
}

function testSavePaperContent_(paper, content) {
  const next = content || testEmptyContent_();
  paper.content = { sections: Array.isArray(next.sections) ? next.sections : [] };
  paper.attempts = testGetResponses_(paper);
  testWritePaperRow_(paper);
}

function testUserAttemptForPaper_(attempts, testId) {
  return attempts.find(function(a) {
    return a.testId === testId && a.status === 'submitted';
  }) || attempts.find(function(a) { return a.testId === testId; }) || null;
}

function testPaperForTake_(p, attempt, currentWeekLabel) {
  const pub = testPaperToPublic_(p);
  pub.isCurrentWeek = p.weekLabel === currentWeekLabel;
  pub.questionCount = testQuestionsFromContent_(p.testId, testGetContent_(p)).length;
  pub.attemptStatus = attempt ? attempt.status : '';
  pub.attemptId = attempt ? attempt.attemptId : '';
  pub.score = attempt ? attempt.score : null;
  pub.total = attempt ? attempt.total : null;
  pub.percentage = attempt ? attempt.percentage : null;
  pub.submittedAt = attempt ? testNormalizeDateTime_(attempt.submittedAt) : '';
  return pub;
}

function getTestBootstrap(username, role) {
  try {
    ensureTestSheets_();
    username = String(username || '').trim();
    role = String(role || '').trim();
    const weekLabel = testGetCurrentWeekLabel_();
    const papers = testReadPapers_();
    const attempts = testReadAttempts_().filter(function(a) { return a.username === username; });
    const published = papers.filter(function(p) { return p.status === 'published'; });
    published.sort(function(a, b) {
      if (a.weekLabel === weekLabel && b.weekLabel !== weekLabel) return -1;
      if (b.weekLabel === weekLabel && a.weekLabel !== weekLabel) return 1;
      return String(b.weekLabel).localeCompare(String(a.weekLabel));
    });
    const availablePapers = published.map(function(p) {
      return testPaperForTake_(p, testUserAttemptForPaper_(attempts, p.testId), weekLabel);
    });
    const pendingPaper = published.find(function(p) {
      const att = testUserAttemptForPaper_(attempts, p.testId);
      return !att || att.status !== 'submitted';
    });
    const currentPaper = published.find(function(p) { return p.weekLabel === weekLabel; }) ||
      pendingPaper || published[0] || null;
    const currentAttempt = currentPaper ? testUserAttemptForPaper_(attempts, currentPaper.testId) : null;
    const myAttempts = attempts.filter(function(a) { return a.status === 'submitted'; })
      .sort(function(a, b) { return String(b.submittedAt).localeCompare(String(a.submittedAt)); });
    return {
      success: true,
      isAdmin: testIsAdmin_(role),
      weekLabel: weekLabel,
      weekRangeDisplay: testWeekRangeDisplay_(weekLabel),
      weekDisplay: testWeekDisplay_(weekLabel),
      testDateDisplay: testFormatDateShort_(testGetThisTestSaturday_()),
      availablePapers: availablePapers,
      currentPaper: currentPaper ? testPaperToPublic_(currentPaper) : null,
      currentAttempt: currentAttempt ? {
        attemptId: currentAttempt.attemptId, testId: currentAttempt.testId, status: currentAttempt.status,
        score: currentAttempt.score, total: currentAttempt.total, percentage: currentAttempt.percentage,
        submittedAt: currentAttempt.submittedAt
      } : null,
      myAttempts: myAttempts.map(function(a) {
        const p = papers.find(function(x) { return x.testId === a.testId; });
        return {
          attemptId: a.attemptId, testId: a.testId, weekLabel: a.weekLabel, title: p ? p.title : '',
          year: p ? p.year : '', month: p ? p.month : '', quarter: p ? p.quarter : '',
          weekRangeDisplay: p ? testWeekRangeDisplay_(p.weekLabel) : '',
          weekDisplay: p ? testWeekDisplay_(p.weekLabel) : a.weekLabel,
          testDateDisplay: p ? testFormatDateShort_(testSaturdayFromWeekLabel_(p.weekLabel)) : '',
          score: a.score, total: a.total, percentage: a.percentage,
          submittedAt: testNormalizeDateTime_(a.submittedAt)
        };
      })
    };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

function getTestPaperFull(testId, username, role) {
  try {
    testId = String(testId || '').trim();
    const includeAnswers = testIsAdmin_(role);
    const full = testBuildPaperFull_(testId, includeAnswers);
    if (!full) return { success: false, message: 'Test paper not found' };
    if (!includeAnswers && full.paper.status !== 'published') {
      return { success: false, message: 'This test is not published yet' };
    }
    return { success: true, data: full };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

function getTestPapersList(role, filters) {
  try {
    testRequireAdmin_(role);
    filters = filters || {};
    let papers = testApplyFilters_(testReadPapers_(), filters);
    papers.sort(function(a, b) { return String(b.weekLabel).localeCompare(String(a.weekLabel)); });
    return { success: true, data: papers.map(testPaperToPublic_) };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

function saveTestPaper(payload) {
  try {
    payload = payload || {};
    testRequireAdmin_(payload.role);
    const title = String(payload.title || '').trim();
    if (!title) return { success: false, message: 'Title is required' };
    let weekLabel = String(payload.weekLabel || '').trim();
    const weekDateStr = String(payload.weekDate || '').trim();
    const meta = testIsoWeekMeta_(
      weekDateStr ? new Date(weekDateStr + 'T12:00:00') : testGetThisTestSaturday_()
    );
    if (weekDateStr) weekLabel = meta.weekLabel;
    else if (!weekLabel) weekLabel = testGetCurrentWeekLabel_();
    else if (weekLabel.indexOf('-W') === -1) weekLabel = meta.weekLabel;
    const createdBy = String(payload.username || '').trim();
    const testId = String(payload.testId || '').trim();
    const papers = testReadPapers_();
    const now = testFormatDateTime_(new Date());

    if (testId) {
      const existing = papers.find(function(p) { return p.testId === testId; });
      if (!existing) return { success: false, message: 'Test not found' };
      const dup = papers.find(function(p) { return p.weekLabel === weekLabel && p.testId !== testId; });
      if (dup) return { success: false, message: 'Another test already exists for week ' + weekLabel };
      existing.weekLabel = weekLabel;
      existing.year = meta.year;
      existing.month = meta.month;
      existing.quarter = meta.quarter;
      existing.title = title;
      existing.content = testGetContent_(existing);
      existing.attempts = testGetResponses_(existing);
      testWritePaperRow_(existing);
      return { success: true, testId: testId, message: 'Test updated' };
    }

    const dup = papers.find(function(p) { return p.weekLabel === weekLabel; });
    if (dup) return { success: false, message: 'A test for week ' + weekLabel + ' already exists. Edit it instead.' };
    const newId = testNewId_('TP');
    testWritePaperRow_({
      testId: newId, weekLabel: weekLabel, year: meta.year, month: meta.month, quarter: meta.quarter,
      title: title, status: 'draft', createdBy: createdBy, createdAt: now, publishedAt: '',
      content: testEmptyContent_(), attempts: []
    });
    return { success: true, testId: newId, message: 'Test created' };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

function saveTestSection(payload) {
  try {
    payload = payload || {};
    testRequireAdmin_(payload.role);
    const testId = String(payload.testId || '').trim();
    const name = String(payload.name || '').trim();
    if (!testId || !name) return { success: false, message: 'Test ID and section name required' };
    const paper = testFindPaper_(testId);
    if (!paper) return { success: false, message: 'Test not found' };
    const content = testGetContent_(paper);
    const sectionId = String(payload.sectionId || '').trim();

    if (sectionId) {
      const existing = content.sections.find(function(s) { return s.sectionId === sectionId; });
      if (!existing) return { success: false, message: 'Section not found' };
      existing.name = name;
      testSavePaperContent_(paper, content);
      return { success: true, sectionId: sectionId, message: 'Section updated' };
    }

    const sortOrder = content.sections.length
      ? Math.max.apply(null, content.sections.map(function(s) { return parseInt(s.sortOrder, 10) || 0; })) + 1
      : 1;
    const newId = testNewId_('SEC');
    content.sections.push({ sectionId: newId, name: name, sortOrder: sortOrder, questions: [] });
    testSavePaperContent_(paper, content);
    return { success: true, sectionId: newId, message: 'Section added' };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

function saveTestQuestion(payload) {
  try {
    payload = payload || {};
    testRequireAdmin_(payload.role);
    const testId = String(payload.testId || '').trim();
    const sectionId = String(payload.sectionId || '').trim();
    const questionText = String(payload.questionText || '').trim();
    const correct = String(payload.correctOption || '').trim().toUpperCase();
    if (!testId || !sectionId || !questionText) return { success: false, message: 'Test, section and question text required' };
    if (['A', 'B', 'C', 'D'].indexOf(correct) === -1) return { success: false, message: 'Correct option must be A, B, C or D' };
    const paper = testFindPaper_(testId);
    if (!paper) return { success: false, message: 'Test not found' };
    const content = testGetContent_(paper);
    const section = content.sections.find(function(s) { return s.sectionId === sectionId; });
    if (!section) return { success: false, message: 'Section not found' };
    if (!section.questions) section.questions = [];
    const questionId = String(payload.questionId || '').trim();
    const qObj = {
      questionId: questionId || testNewId_('Q'),
      questionText: questionText,
      optionA: String(payload.optionA || '').trim(),
      optionB: String(payload.optionB || '').trim(),
      optionC: String(payload.optionC || '').trim(),
      optionD: String(payload.optionD || '').trim(),
      correctOption: correct,
      sortOrder: parseInt(payload.sortOrder, 10) || 0
    };

    if (questionId) {
      const existing = section.questions.find(function(q) { return q.questionId === questionId; });
      if (!existing) return { success: false, message: 'Question not found' };
      qObj.sortOrder = existing.sortOrder;
      Object.keys(qObj).forEach(function(k) { existing[k] = qObj[k]; });
      testSavePaperContent_(paper, content);
      return { success: true, questionId: questionId, message: 'Question updated' };
    }

    qObj.questionId = testNewId_('Q');
    qObj.sortOrder = section.questions.length + 1;
    section.questions.push(qObj);
    testSavePaperContent_(paper, content);
    return { success: true, questionId: qObj.questionId, message: 'Question added' };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

function testClearPaperContent_(testId) {
  if (testPaperHasAttempts_(testId)) {
    throw new Error('Cannot replace content — users have attempts on this test');
  }
  const paper = testFindPaper_(testId);
  if (!paper) return;
  testSavePaperContent_(paper, testEmptyContent_());
}

function testBuildContentFromPayload_(sections) {
  return {
    sections: (sections || []).map(function(sec, si) {
      return {
        sectionId: String(sec.sectionId || '').trim() || testNewId_('SEC'),
        name: String(sec.name || '').trim(),
        sortOrder: si + 1,
        questions: (sec.questions || []).map(function(q, qi) {
          return {
            questionId: String(q.questionId || '').trim() || testNewId_('Q'),
            questionText: String(q.questionText || '').trim(),
            optionA: String(q.optionA || '').trim(),
            optionB: String(q.optionB || '').trim(),
            optionC: String(q.optionC || '').trim(),
            optionD: String(q.optionD || '').trim(),
            correctOption: String(q.correctOption || '').trim().toUpperCase(),
            sortOrder: qi + 1
          };
        })
      };
    })
  };
}

function saveTestPaperFull(payload) {
  try {
    payload = payload || {};
    testRequireAdmin_(payload.role);
    const title = String(payload.title || '').trim();
    if (!title) return { success: false, message: 'Title is required' };
    const sections = payload.sections || [];
    if (!sections.length) return { success: false, message: 'Add at least one sub-title section' };

    sections.forEach(function(sec, si) {
      const name = String(sec.name || '').trim();
      if (!name) throw new Error('Sub-title section ' + (si + 1) + ' needs a name');
      const qs = sec.questions || [];
      if (!qs.length) throw new Error('Sub-title "' + name + '" needs at least one question');
      qs.forEach(function(q, qi) {
        const questionText = String(q.questionText || '').trim();
        const correct = String(q.correctOption || '').trim().toUpperCase();
        if (!questionText) throw new Error('Question ' + (qi + 1) + ' in "' + name + '" needs text');
        ['A', 'B', 'C', 'D'].forEach(function(opt) {
          if (!String(q['option' + opt] || '').trim()) {
            throw new Error('Question ' + (qi + 1) + ' in "' + name + '" — option ' + opt + ' is required');
          }
        });
        if (['A', 'B', 'C', 'D'].indexOf(correct) === -1) {
          throw new Error('Question ' + (qi + 1) + ' in "' + name + '" — pick correct answer A–D');
        }
      });
    });

    const testId = String(payload.testId || '').trim();
    if (testId) {
      const existing = testFindPaper_(testId);
      if (!existing) return { success: false, message: 'Test not found' };
      if (existing.status === 'published') {
        return { success: false, message: 'Published tests cannot be edited' };
      }
      if (testPaperHasAttempts_(testId)) {
        return { success: false, message: 'Cannot replace content — users have attempts on this test' };
      }
    }

    const paperRes = saveTestPaper(payload);
    if (!paperRes.success) return paperRes;
    const finalTestId = paperRes.testId;
    const paper = testFindPaper_(finalTestId);
    if (!paper) return { success: false, message: 'Test not found after save' };
    testSavePaperContent_(paper, testBuildContentFromPayload_(sections));

    return { success: true, testId: finalTestId, message: 'Test paper saved' };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

function deleteTestItem(payload) {
  try {
    payload = payload || {};
    testRequireAdmin_(payload.role);
    const type = String(payload.type || '').trim().toLowerCase();
    const id = String(payload.id || '').trim();
    if (!id) return { success: false, message: 'ID required' };

    if (type === 'section') {
      const papers = testReadPapers_();
      let paper = null;
      let content = null;
      for (let i = 0; i < papers.length; i++) {
        const c = testGetContent_(papers[i]);
        if (c.sections.some(function(s) { return s.sectionId === id; })) {
          paper = papers[i];
          content = c;
          break;
        }
      }
      if (!paper) return { success: false, message: 'Section not found' };
      if (testPaperHasAttempts_(paper.testId)) {
        return { success: false, message: 'Cannot delete — users have attempts on this test' };
      }
      content.sections = content.sections.filter(function(s) { return s.sectionId !== id; });
      testSavePaperContent_(paper, content);
      return { success: true, message: 'Section deleted' };
    }

    if (type === 'question') {
      const papers = testReadPapers_();
      let paper = null;
      let content = null;
      for (let i = 0; i < papers.length; i++) {
        const c = testGetContent_(papers[i]);
        const hasQ = c.sections.some(function(s) {
          return (s.questions || []).some(function(q) { return q.questionId === id; });
        });
        if (hasQ) { paper = papers[i]; content = c; break; }
      }
      if (!paper) return { success: false, message: 'Question not found' };
      if (testPaperHasAttempts_(paper.testId)) {
        return { success: false, message: 'Cannot delete — users have attempts on this test' };
      }
      content.sections.forEach(function(s) {
        s.questions = (s.questions || []).filter(function(q) { return q.questionId !== id; });
      });
      testSavePaperContent_(paper, content);
      return { success: true, message: 'Question deleted' };
    }

    if (type === 'paper') {
      const p = testFindPaper_(id);
      if (!p) return { success: false, message: 'Test not found' };
      if (testPaperHasAttempts_(id)) {
        return { success: false, message: 'Cannot delete — attempts exist for this test' };
      }
      testDeleteRow_(TEST_TAB_PAPERS, p._row);
      return { success: true, message: 'Test deleted' };
    }

    return { success: false, message: 'Unknown type' };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

function publishTestPaper(testId, username, role) {
  try {
    testRequireAdmin_(role);
    testId = String(testId || '').trim();
    const paper = testFindPaper_(testId);
    if (!paper) return { success: false, message: 'Test not found' };
    const qs = testQuestionsFromContent_(testId, testGetContent_(paper));
    if (!qs.length) return { success: false, message: 'Add at least one question before publishing' };
    paper.status = 'published';
    paper.publishedAt = testFormatDateTime_(new Date());
    paper.content = testGetContent_(paper);
    paper.attempts = testGetResponses_(paper);
    testWritePaperRow_(paper);
    return { success: true, message: 'Test published' };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

function startTestAttempt(testId, username) {
  try {
    testId = String(testId || '').trim();
    username = String(username || '').trim();
    const paper = testFindPaper_(testId);
    if (!paper || paper.status !== 'published') return { success: false, message: 'Test not available' };
    const attempts = testGetResponses_(paper).slice();
    const submitted = attempts.find(function(a) { return testAttemptUsername_(a) === username && a.status === 'submitted'; });
    if (submitted) return { success: false, message: 'You have already submitted this test', attemptId: submitted.attemptId };
    const inProgress = attempts.find(function(a) { return testAttemptUsername_(a) === username && a.status === 'in_progress'; });
    if (inProgress) return { success: true, attemptId: inProgress.attemptId, message: 'Resuming attempt' };
    const attemptId = testNewId_('ATT');
    attempts.push({
      attemptId: attemptId,
      weekLabel: paper.weekLabel,
      username: username,
      startedAt: testFormatDateTime_(new Date()),
      submittedAt: '',
      score: 0,
      total: 0,
      percentage: 0,
      status: 'in_progress',
      responses: []
    });
    testWritePaperAttempts_(paper, attempts);
    return { success: true, attemptId: attemptId, message: 'Attempt started' };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

function testEscapeHtml_(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function testMultilineHtml_(s) {
  return testEscapeHtml_(s).replace(/\r\n/g, '\n').replace(/\r/g, '\n').replace(/\n/g, '<br>');
}

function testIsPass_(pct) {
  return Number(pct) > 79;
}

function testBuildAttemptReview_(attempt, paper) {
  const content = paper ? testGetContent_(paper) : testEmptyContent_();
  const questions = paper ? testQuestionsFromContent_(attempt.testId, content) : [];
  const sections = content.sections || [];
  const respMap = {};
  (attempt.responses || []).forEach(function(r) { respMap[r.questionId] = r; });

  return questions.sort(function(a, b) { return a.sortOrder - b.sortOrder; }).map(function(q) {
    const sec = sections.find(function(s) { return s.sectionId === q.sectionId; });
    const resp = respMap[q.questionId];
    const sel = resp ? String(resp.selectedOption || '').toUpperCase() : '';
    const cor = String(q.correctOption || '').toUpperCase();
    return {
      questionId: q.questionId, sectionName: sec ? sec.name : '', questionText: q.questionText,
      optionA: q.optionA, optionB: q.optionB, optionC: q.optionC, optionD: q.optionD,
      correctOption: cor, selectedOption: sel,
      selectedOptionText: sel ? String(q['option' + sel] || '') : '',
      correctOptionText: cor ? String(q['option' + cor] || '') : '',
      isCorrect: resp ? !!resp.isCorrect : false
    };
  });
}

function testBuildQuizResultEmailHtml_(data) {
  const attempt = data.attempt || {};
  const paper = data.paper || {};
  const review = data.review || [];
  const pct = Number(attempt.percentage) || 0;
  const passed = testIsPass_(pct);
  const score = attempt.score || 0;
  const total = attempt.total || 0;
  const title = paper.title || 'Quiz';
  const week = paper.weekDisplay || paper.weekLabel || '';
  const submittedAt = attempt.submittedAt || '';
  const username = attempt.username || '';
  const passColor = passed ? '#059669' : '#dc2626';
  const passBg = passed ? '#ecfdf5' : '#fef2f2';
  const passBorder = passed ? '#6ee7b7' : '#fca5a5';
  const passLabel = passed ? 'PASS' : 'FAIL';
  const passIcon = passed ? '&#127942;' : '&#10060;';

  let questionsHtml = '';
  let qNum = 0;
  let lastSection = '';
  review.forEach(function(r) {
    if (r.sectionName && r.sectionName !== lastSection) {
      lastSection = r.sectionName;
      questionsHtml += '<tr><td colspan="2" style="padding:18px 0 8px 0;">' +
        '<div style="display:inline-block;background:linear-gradient(135deg,#fffbeb,#dcfce7);color:#92400e;' +
        'font-size:12px;font-weight:800;padding:8px 14px;border-radius:999px;border:1px solid #fde68a;">' +
        testMultilineHtml_(r.sectionName) + '</div></td></tr>';
    }
    qNum++;
    const qBg = r.isCorrect ? '#f0fdf4' : '#fef2f2';
    const qBorder = r.isCorrect ? '#86efac' : '#fca5a5';
    const statusText = r.isCorrect ? 'Correct' : (r.selectedOption ? 'Wrong' : 'Not answered');
    const statusColor = r.isCorrect ? '#047857' : '#b91c1c';

    let optionsHtml = '';
    ['A', 'B', 'C', 'D'].forEach(function(opt) {
      const txt = r['option' + opt];
      if (!txt) return;
      const isSel = r.selectedOption === opt;
      const isCor = r.correctOption === opt;
      let bg = '#f8fafc';
      let border = '#e2e8f0';
      let tag = '';
      if (isSel && isCor) {
        bg = '#ecfdf5'; border = '#34d399'; tag = '<span style="color:#047857;font-size:10px;font-weight:800;margin-left:8px;">YOUR ANSWER &#10003;</span>';
      } else if (isSel && !isCor) {
        bg = '#fef2f2'; border = '#f87171'; tag = '<span style="color:#b91c1c;font-size:10px;font-weight:800;margin-left:8px;">YOUR ANSWER &#10007;</span>';
      } else if (!isSel && isCor && !r.isCorrect) {
        bg = '#ecfdf5'; border = '#6ee7b7'; tag = '<span style="color:#047857;font-size:10px;font-weight:800;margin-left:8px;">CORRECT ANSWER</span>';
      }

      optionsHtml += '<div style="margin:6px 0;padding:10px 12px;border-radius:10px;background:' + bg + ';border:1px solid ' + border + ';">' +
        '<span style="display:inline-block;width:22px;height:22px;line-height:22px;text-align:center;border-radius:6px;' +
        'background:#e2e8f0;color:#334155;font-size:11px;font-weight:800;margin-right:8px;">' + opt + '</span>' +
        '<span style="font-size:13px;color:#1e293b;">' + testMultilineHtml_(txt) + '</span>' + tag + '</div>';
    });

    questionsHtml += '<tr><td colspan="2" style="padding:0 0 14px 0;">' +
      '<div style="background:' + qBg + ';border:1px solid ' + qBorder + ';border-radius:14px;padding:16px;">' +
      '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:10px;">' +
      '<div style="font-size:13px;font-weight:800;color:#0f172a;">Q' + qNum + '. ' + testMultilineHtml_(r.questionText) + '</div>' +
      '<span style="flex-shrink:0;font-size:10px;font-weight:800;color:' + statusColor + ';background:#fff;padding:4px 10px;border-radius:999px;border:1px solid ' + qBorder + ';">' + statusText + '</span>' +
      '</div>' + optionsHtml + '</div></td></tr>';
  });

  return '<!DOCTYPE html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>' +
    '<body style="margin:0;padding:0;background:#f8fafc;font-family:Arial,Helvetica,sans-serif;color:#0f172a;">' +
    '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f8fafc;padding:24px 12px;">' +
    '<tr><td align="center">' +
    '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:680px;background:#ffffff;border-radius:20px;overflow:hidden;box-shadow:0 12px 40px rgba(15,23,42,0.08);">' +

    '<tr><td style="background:linear-gradient(135deg,#2d5c00,#1f4000);padding:28px 24px;text-align:center;">' +
    '<div style="font-size:28px;line-height:1;margin-bottom:10px;">&#127891;</div>' +
    '<div style="font-size:22px;font-weight:900;color:#ffffff;margin-bottom:6px;">Quiz Result</div>' +
    '<div style="font-size:14px;color:rgba(255,255,255,0.92);">' + testMultilineHtml_(title) + '</div>' +
    (week ? '<div style="font-size:12px;color:rgba(255,255,255,0.85);margin-top:6px;">' + testEscapeHtml_(week) + '</div>' : '') +
    '</td></tr>' +

    '<tr><td style="padding:24px;">' +
    '<table role="presentation" width="100%" cellspacing="0" cellpadding="0">' +
    '<tr><td align="center" style="padding-bottom:18px;">' +
    '<div style="display:inline-block;background:' + passBg + ';color:' + passColor + ';border:2px solid ' + passBorder + ';' +
    'font-size:18px;font-weight:900;letter-spacing:0.12em;padding:10px 22px;border-radius:999px;">' + passIcon + ' ' + passLabel + '</div>' +
  '</td></tr>' +
    '<tr><td align="center" style="padding-bottom:8px;">' +
    '<div style="font-size:42px;font-weight:900;color:' + passColor + ';line-height:1;">' + pct + '%</div>' +
    '<div style="font-size:15px;font-weight:700;color:#475569;margin-top:8px;">' + score + ' / ' + total + ' correct</div>' +
    '<div style="font-size:12px;color:#94a3b8;margin-top:8px;">' + testEscapeHtml_(username) + (submittedAt ? ' &middot; ' + testEscapeHtml_(submittedAt) : '') + '</div>' +
    '</td></tr>' +
    '</table>' +
    '</td></tr>' +

    '<tr><td style="padding:0 24px 24px 24px;">' +
    '<div style="font-size:13px;font-weight:800;color:#475569;text-transform:uppercase;letter-spacing:0.06em;margin-bottom:10px;">Answer Review</div>' +
    '<table role="presentation" width="100%" cellspacing="0" cellpadding="0">' + questionsHtml + '</table>' +
    '</td></tr>' +

    '<tr><td style="background:#fffbeb;padding:16px 24px;text-align:center;border-top:1px solid #fde68a;">' +
    '<div style="font-size:11px;color:#92400e;">Navbharath Quiz Arena &middot; Keep learning and improving!</div>' +
    '</td></tr>' +

    '</table></td></tr></table></body></html>';
}

function sendHtmlEmail_(to, subject, htmlBody, plainBody) {
  const body = plainBody || 'Your quiz result is ready. Please view this email in an HTML-capable client.';
  let lastErr = null;

  try {
    GmailApp.sendEmail(to, subject, body, { htmlBody: htmlBody });
    return { sent: true, via: 'gmail' };
  } catch (gmailErr) {
    lastErr = gmailErr;
  }

  try {
    MailApp.sendEmail({
      to: to,
      subject: subject,
      body: body,
      htmlBody: htmlBody,
      name: 'Navbharath Quiz Arena'
    });
    return { sent: true, via: 'mailapp' };
  } catch (mailErr) {
    lastErr = mailErr;
  }

  throw lastErr || new Error('Could not send email');
}

/**
 * Run once from Apps Script editor (Run) to grant Gmail/Mail permissions.
 * Extensions -> Apps Script -> select authorizeQuizEmail -> Run -> Allow.
 */
function authorizeQuizEmail() {
  MailApp.getRemainingDailyQuota();
  try { GmailApp.getAliases(); } catch (e) {}
  return 'Email permissions granted. Redeploy the web app, then submit a quiz again.';
}

function testSendQuizResultEmail_(attemptId, username, attemptOpt, paperOpt) {
  const lookupUser = String(username || testAttemptUsername_(attemptOpt) || '').trim();
  const email = getUserEmailByUsername_(lookupUser);
  if (!email || email.indexOf('@') === -1) {
    return { sent: false, reason: 'No email found for user: ' + (lookupUser || 'unknown') };
  }

  let attempt = attemptOpt || null;
  let paper = paperOpt || null;
  if (!attempt) {
    const attempts = testReadAttempts_();
    attempt = attempts.find(function(a) { return a.attemptId === attemptId; }) || null;
  }
  if (!attempt) return { sent: false, reason: 'Attempt not found' };
  if (!paper) paper = testFindPaper_(attempt.testId);

  const review = testBuildAttemptReview_(attempt, paper);
  const publicPaper = paper ? testPaperToPublic_(paper) : null;
  const data = {
    attempt: {
      attemptId: attempt.attemptId, testId: attempt.testId, weekLabel: attempt.weekLabel,
      username: testAttemptUsername_(attempt), submittedAt: testNormalizeDateTime_(attempt.submittedAt),
      score: attempt.score, total: attempt.total, percentage: attempt.percentage, status: attempt.status
    },
    paper: publicPaper,
    review: review
  };

  const pct = Number(attempt.percentage) || 0;
  const passed = testIsPass_(pct);
  const title = publicPaper ? publicPaper.title : 'Quiz';
  const subject = 'Quiz Result: ' + title + ' — ' + (passed ? 'PASS' : 'FAIL') + ' (' + pct + '%)';
  const htmlBody = testBuildQuizResultEmailHtml_(data);

  try {
    const sendResult = sendHtmlEmail_(email, subject, htmlBody);
    return { sent: true, email: email, via: sendResult.via || 'gmail' };
  } catch (sendErr) {
    return {
      sent: false,
      reason: (sendErr.message || String(sendErr)) +
        '. Run authorizeQuizEmail once in Apps Script editor, approve permissions, then redeploy.',
      email: email
    };
  }
}

function submitTestAttempt(payload) {
  try {
    payload = payload || {};
    const attemptId = String(payload.attemptId || '').trim();
    const username = String(payload.username || '').trim();
    const answers = payload.answers || [];
    if (!attemptId) return { success: false, message: 'Attempt ID required' };

    const papers = testReadPapers_();
    let paper = null;
    let attempt = null;
    let attempts = [];
    for (let i = 0; i < papers.length; i++) {
      const list = testGetResponses_(papers[i]);
      const found = list.find(function(a) { return a.attemptId === attemptId; });
      if (found) { paper = papers[i]; attempt = found; attempts = list; break; }
    }
    if (!paper || !attempt) return { success: false, message: 'Attempt not found' };
    if (testAttemptUsername_(attempt) !== username) return { success: false, message: 'Access denied' };
    if (attempt.status === 'submitted') return { success: false, message: 'Already submitted' };

    const questions = testQuestionsFromContent_(paper.testId, testGetContent_(paper));
    if (!questions.length) return { success: false, message: 'No questions found' };

    let score = 0;
    const answerMap = {};
    answers.forEach(function(a) { answerMap[String(a.questionId)] = String(a.selectedOption || '').toUpperCase(); });
    const responses = questions.map(function(q) {
      const selected = answerMap[q.questionId] || '';
      const isCorrect = selected === q.correctOption;
      if (isCorrect) score++;
      return { questionId: q.questionId, selectedOption: selected, isCorrect: isCorrect };
    });

    const total = questions.length;
    const pct = total ? Math.round((score / total) * 1000) / 10 : 0;
    attempt.submittedAt = testFormatDateTime_(new Date());
    attempt.score = score;
    attempt.total = total;
    attempt.percentage = pct;
    attempt.status = 'submitted';
    attempt.responses = responses;

    testWritePaperAttempts_(paper, attempts);

    let emailStatus = { sent: false };
    try {
      emailStatus = testSendQuizResultEmail_(attemptId, username, attempt, paper);
    } catch (emailErr) {
      emailStatus = { sent: false, reason: emailErr.message || String(emailErr) };
    }

    return {
      success: true,
      attemptId: attemptId,
      score: score,
      total: total,
      percentage: pct,
      emailSent: !!emailStatus.sent,
      emailTo: emailStatus.email || '',
      emailError: emailStatus.reason || '',
      message: 'Test submitted'
    };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

function getTestResult(attemptId, username, role) {
  try {
    attemptId = String(attemptId || '').trim();
    username = String(username || '').trim();
    const attempts = testReadAttempts_();
    const attempt = attempts.find(function(a) { return a.attemptId === attemptId; });
    if (!attempt) return { success: false, message: 'Attempt not found' };
    if (!testIsAdmin_(role) && attempt.username !== username) return { success: false, message: 'Access denied' };

    const paper = testFindPaper_(attempt.testId);
    const review = testBuildAttemptReview_(attempt, paper);

    return {
      success: true,
      data: {
        attempt: {
          attemptId: attempt.attemptId, testId: attempt.testId, weekLabel: attempt.weekLabel,
          username: attempt.username, startedAt: testNormalizeDateTime_(attempt.startedAt),
          submittedAt: testNormalizeDateTime_(attempt.submittedAt),
          score: attempt.score, total: attempt.total, percentage: attempt.percentage, status: attempt.status
        },
        paper: paper ? testPaperToPublic_(paper) : null,
        review: review
      }
    };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

function getTestLibrary(role, filters) {
  try {
    testRequireAdmin_(role);
    filters = filters || {};
    const papers = testApplyFilters_(testReadPapers_(), filters);
    papers.sort(function(a, b) { return String(b.weekLabel).localeCompare(String(a.weekLabel)); });

    const data = papers.map(function(p) {
      const content = testGetContent_(p);
      const questions = testQuestionsFromContent_(p.testId, content);
      const sections = (content.sections || []).slice().sort(function(a, b) {
        return (parseInt(a.sortOrder, 10) || 0) - (parseInt(b.sortOrder, 10) || 0);
      });
      return {
        paper: testPaperToPublic_(p),
        sections: sections.map(function(s) {
          return {
            sectionId: s.sectionId, name: s.name, sortOrder: s.sortOrder,
            questions: questions.filter(function(q) { return q.sectionId === s.sectionId; })
              .sort(function(a, b) { return a.sortOrder - b.sortOrder; })
              .map(testQuestionForAdmin_)
          };
        }),
        questionCount: questions.length
      };
    });

    return { success: true, data: data, filters: filters };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

function getTestReports(role, filters) {
  try {
    testRequireAdmin_(role);
    filters = filters || {};
    let attempts = testReadAttempts_().filter(function(a) { return a.status === 'submitted'; });
    const papers = testReadPapers_();
    const paperMap = {};
    papers.forEach(function(p) { paperMap[p.testId] = p; });

    if (filters.username) {
      const u = String(filters.username).trim().toLowerCase();
      attempts = attempts.filter(function(a) { return a.username.toLowerCase().indexOf(u) !== -1; });
    }
    if (filters.weekLabel) attempts = attempts.filter(function(a) { return a.weekLabel === filters.weekLabel; });
    if (filters.year || filters.month || filters.quarter) {
      attempts = attempts.filter(function(a) {
        const p = paperMap[a.testId];
        if (!p) return false;
        if (filters.year && String(p.year) !== String(filters.year)) return false;
        if (filters.month && String(p.month) !== String(filters.month)) return false;
        if (filters.quarter && p.quarter !== filters.quarter) return false;
        return true;
      });
    }

    attempts.sort(function(a, b) { return String(b.submittedAt).localeCompare(String(a.submittedAt)); });

    const data = attempts.map(function(a) {
      const p = paperMap[a.testId];
      return {
        attemptId: a.attemptId, testId: a.testId, weekLabel: a.weekLabel,
        weekDisplay: p ? testWeekDisplay_(p.weekLabel) : a.weekLabel,
        title: p ? p.title : '', year: p ? p.year : '', month: p ? p.month : '', quarter: p ? p.quarter : '',
          username: a.username, submittedAt: testNormalizeDateTime_(a.submittedAt),
        score: a.score, total: a.total, percentage: a.percentage
      };
    });

    const summary = {
      totalAttempts: data.length,
      avgPercentage: data.length ? Math.round(data.reduce(function(s, a) { return s + a.percentage; }, 0) / data.length * 10) / 10 : 0
    };

    const groupBy = String(filters.groupBy || 'all').toLowerCase();
    let groups = [];

    function avgPct(rows) {
      return rows.length ? Math.round(rows.reduce(function(s, x) { return s + x.percentage; }, 0) / rows.length * 10) / 10 : 0;
    }

    if (groupBy === 'all') {
      groups = [{ key: 'all', label: 'All Time (Till Date)', totalAttempts: data.length, avgPercentage: summary.avgPercentage, attempts: data }];
    } else {
      const gMap = {};
      data.forEach(function(row) {
        let key = 'other', label = 'Other';
        if (groupBy === 'week') {
          key = row.weekLabel || 'unknown';
          label = row.weekDisplay || row.weekLabel || key;
        } else if (groupBy === 'month') {
          key = String(row.year) + '-M' + String(row.month);
          label = row.month ? ('Month ' + row.month + ', ' + row.year) : key;
        } else if (groupBy === 'quarter') {
          key = String(row.year) + '-' + String(row.quarter);
          label = row.quarter ? (row.quarter + ' ' + row.year) : key;
        } else if (groupBy === 'year') {
          key = String(row.year || 'unknown');
          label = row.year ? ('Year ' + row.year) : key;
        }
        if (!gMap[key]) gMap[key] = { key: key, label: label, attempts: [] };
        gMap[key].attempts.push(row);
      });
      groups = Object.keys(gMap).map(function(k) {
        const rows = gMap[k].attempts;
        return {
          key: gMap[k].key, label: gMap[k].label,
          totalAttempts: rows.length, avgPercentage: avgPct(rows), attempts: rows
        };
      });
      groups.sort(function(a, b) { return String(b.key).localeCompare(String(a.key)); });
    }

    return {
      success: true,
      summary: summary,
      groupBy: groupBy,
      groups: groups,
      data: data,
      filters: filters
    };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

function getDashboardQuizScores(username, role) {
  try {
    username = String(username || '').trim();
    const userKey = username.toLowerCase();
    const allAttempts = testReadAttempts_();
    let attempts = allAttempts.filter(function(a) { return a.status === 'submitted'; });
    const papers = testReadPapers_();
    const paperMap = {};
    papers.forEach(function(p) { paperMap[p.testId] = p; });

    if (!testIsAdmin_(role)) {
      attempts = attempts.filter(function(a) {
        return String(a.username || '').trim().toLowerCase() === userKey;
      });
    }

    attempts.sort(function(a, b) { return String(b.submittedAt).localeCompare(String(a.submittedAt)); });

    const data = attempts.map(function(a) {
      const p = paperMap[a.testId];
      return {
        attemptId: a.attemptId, testId: a.testId, weekLabel: a.weekLabel,
        weekDisplay: p ? testWeekDisplay_(p.weekLabel) : a.weekLabel,
        title: p ? p.title : '', year: p ? p.year : '', month: p ? p.month : '', quarter: p ? p.quarter : '',
        username: a.username, submittedAt: testNormalizeDateTime_(a.submittedAt),
        score: a.score, total: a.total, percentage: a.percentage
      };
    });

    const weekLabel = testGetCurrentWeekLabel_();
    const published = papers.filter(function(p) { return p.status === 'published'; });
    const currentPaper = published.find(function(p) { return p.weekLabel === weekLabel; }) || null;
    const userAttempts = allAttempts.filter(function(a) {
      return String(a.username || '').trim().toLowerCase() === userKey;
    });
    const submittedThisWeek = !!(currentPaper && userAttempts.some(function(a) {
      return a.testId === currentPaper.testId && a.status === 'submitted';
    }));
    const openPapers = published.filter(function(p) {
      return !userAttempts.some(function(a) { return a.testId === p.testId && a.status === 'submitted'; });
    });

    return {
      success: true,
      isAdmin: testIsAdmin_(role),
      data: data,
      pendingCount: openPapers.length,
      hasOpenTests: openPapers.length > 0,
      currentWeek: {
        weekLabel: weekLabel,
        weekDisplay: testWeekDisplay_(weekLabel),
        paperTitle: currentPaper ? currentPaper.title : '',
        paperPublished: !!(currentPaper && currentPaper.status === 'published'),
        submitted: submittedThisWeek
      }
    };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

function getTestWeekOptions(role) {
  try {
    testRequireAdmin_(role);
    const papers = testReadPapers_();
    const paperByWeek = {};
    papers.forEach(function(p) { paperByWeek[p.weekLabel] = p; });

    const currentSat = testGetThisTestSaturday_();
    const currentWeek = testIsoWeekMeta_(currentSat).weekLabel;
    const startSat = testAddDays_(currentSat, -4 * 7);
    const options = [];

    for (let i = 0; i < 16; i++) {
      const sat = testAddDays_(startSat, i * 7);
      const meta = testIsoWeekMeta_(sat);
      const testDate = testFormatDateIso_(sat);
      const p = paperByWeek[meta.weekLabel];
      options.push({
        weekLabel: meta.weekLabel,
        testDate: testDate,
        dateDisplay: testFormatDateShort_(sat),
        weekRangeDisplay: testWeekRangeDisplay_(meta.weekLabel),
        display: testWeekRangeDisplay_(meta.weekLabel) + ' · Test Sat ' + testFormatDateShort_(sat) + ' (' + meta.weekLabel + ')',
        hasPaper: !!p,
        paperTitle: p ? p.title : '',
        isCurrent: meta.weekLabel === currentWeek
      });
    }

    return { success: true, options: options, currentWeekLabel: currentWeek };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

function getTestFilterOptions(role) {
  try {
    testRequireAdmin_(role);
    const papers = testReadPapers_();
    const attempts = testReadAttempts_();
    const weeks = [], weekOptions = [], years = [], months = [], quarters = [], users = [];
    const wSet = {}, ySet = {}, mSet = {}, qSet = {}, uSet = {};
    papers.forEach(function(p) {
      if (p.weekLabel && !wSet[p.weekLabel]) {
        wSet[p.weekLabel] = true;
        weeks.push(p.weekLabel);
        weekOptions.push({ value: p.weekLabel, label: testWeekDisplay_(p.weekLabel) });
      }
      if (p.year && !ySet[p.year]) { ySet[p.year] = true; years.push(p.year); }
      if (p.month && !mSet[p.month]) { mSet[p.month] = true; months.push(p.month); }
      if (p.quarter && !qSet[p.quarter]) { qSet[p.quarter] = true; quarters.push(p.quarter); }
    });
    attempts.forEach(function(a) {
      if (a.username && !uSet[a.username]) { uSet[a.username] = true; users.push(a.username); }
    });
    weeks.sort().reverse();
    years.sort().reverse();
    months.sort(function(a, b) { return a - b; });
    quarters.sort();
    users.sort();
    return { success: true, weeks: weeks, weekOptions: weekOptions, years: years, months: months, quarters: quarters, users: users };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

/* ═══════════════════════════════════════════════════════════════
   LEAD TO SALES — Spreadsheet FMS (headers in row 6) + Drive folder
   Sheet:/ tab FMS
   Attachments (voice notes, quotations, call recordings)
   ═══════════════════════════════════════════════════════════════ */

function leadApi(action, payload) {
  payload = payload || {};
  try {
    switch (String(action || '')) {
      case 'list':
        return fmsListLeads_(payload);
      case 'save':
        return fmsSaveLead_(payload);
      case 'delete':
        return fmsDeleteLead_(payload.id || payload.leadId, payload);
      case 'saveStep':
        return fmsSaveStep_(payload);
      case 'upload':
        return fmsUploadAttachment_(payload);
      case 'getSettings':
        return fmsGetSettings_();
      case 'saveDropdowns':
        return fmsSaveDropdowns_(payload);
      case 'saveStateMappings':
        return fmsSaveStateMappings_(payload);
      default:
        return { success: false, message: 'Unknown lead action: ' + action };
    }
  } catch (e) {
    return { success: false, message: 'Lead to Sales error: ' + (e.message || e) };
  }
}


function fmsSs_() {
  return SpreadsheetApp.openById(FMS_SS_ID);
}

function fmsSheet_() {
  const ss = fmsSs_();
  let sheet = ss.getSheetByName(FMS_SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(FMS_SHEET_NAME);
  fmsEnsureHeaders_(sheet);
  return sheet;
}

function fmsEnsureHeaders_(sheet) {
  const lastCol = Math.max(sheet.getLastColumn(), FMS_HEADERS.length);
  const existing = sheet.getRange(FMS_HEADER_ROW, 1, 1, lastCol).getValues()[0];
  const hasLeadId = existing.some(function(h) {
    return String(h || '').trim().toLowerCase() === 'lead id';
  });
  if (!hasLeadId) {
    sheet.getRange(FMS_HEADER_ROW, 1, 1, FMS_HEADERS.length).setValues([FMS_HEADERS]);
    sheet.getRange(FMS_HEADER_ROW, 1, 1, FMS_HEADERS.length).setFontWeight('bold');
    return;
  }
  // Append any missing headers (e.g. Approved_Quotation_7) without wiping the row
  const existingKeys = {};
  existing.forEach(function(h) {
    const key = String(h || '').trim().toLowerCase();
    if (key) existingKeys[key] = true;
  });
  let writeCol = sheet.getLastColumn() + 1;
  FMS_HEADERS.forEach(function(name) {
    const key = String(name || '').trim().toLowerCase();
    if (!key || existingKeys[key]) return;
    sheet.getRange(FMS_HEADER_ROW, writeCol).setValue(name).setFontWeight('bold');
    existingKeys[key] = true;
    writeCol++;
  });
}

function fmsHeaderInfo_(sheet) {
  const lastCol = Math.max(sheet.getLastColumn(), FMS_HEADERS.length);
  const headers = sheet.getRange(FMS_HEADER_ROW, 1, 1, lastCol).getValues()[0];
  const map = {};
  headers.forEach(function(h, i) {
    const key = String(h || '').trim();
    if (key) map[key] = i;
  });
  return { map: map, headers: headers, colCount: lastCol };
}

function fmsCol_(map, name) {
  if (map[name] !== undefined) return map[name];
  const want = String(name).trim().toLowerCase();
  for (const key in map) {
    if (String(key).trim().toLowerCase() === want) return map[key];
  }
  return -1;
}

function fmsGet_(row, map, name) {
  const i = fmsCol_(map, name);
  if (i < 0 || i >= row.length) return '';
  return row[i];
}

function fmsGetAny_(row, map, names) {
  names = names || [];
  for (let i = 0; i < names.length; i++) {
    const v = fmsGet_(row, map, names[i]);
    if (v !== '' && v !== null && v !== undefined) return v;
  }
  return '';
}

function fmsSet_(arr, map, name, value) {
  const i = fmsCol_(map, name);
  if (i < 0) return;
  arr[i] = value === undefined || value === null ? '' : value;
}

function fmsTz_() {
  try {
    return fmsSs_().getSpreadsheetTimeZone() || Session.getScriptTimeZone();
  } catch (e) {
    return Session.getScriptTimeZone();
  }
}

function fmsIsDate_(v) {
  return Object.prototype.toString.call(v) === '[object Date]' && !isNaN(v.getTime());
}

function fmsToIsoDate_(v) {
  if (v === null || v === undefined || v === '') return '';
  if (fmsIsDate_(v)) {
    return Utilities.formatDate(v, fmsTz_(), 'yyyy-MM-dd');
  }
  const s = String(v).trim();
  if (!s) return '';
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  // App timestamps are always dd/MM/yyyy — never let Sheets/JS treat them as US MM/DD
  const m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
  if (m) return m[3] + '-' + String(m[2]).padStart(2, '0') + '-' + String(m[1]).padStart(2, '0');
  const d = fmsToSheetDateTime_(s);
  if (fmsIsDate_(d)) return Utilities.formatDate(d, fmsTz_(), 'yyyy-MM-dd');
  return s;
}

function fmsToDisplayTimestamp_(v) {
  if (v === null || v === undefined || v === '') return '';
  if (fmsIsDate_(v)) {
    return Utilities.formatDate(v, fmsTz_(), 'dd/MM/yyyy HH:mm:ss');
  }
  const s = String(v).trim();
  if (!s) return '';
  let m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
  if (m) {
    const hh = String(m[4] || '00').padStart(2, '0');
    const mm = String(m[5] || '00').padStart(2, '0');
    const ss = String(m[6] || '00').padStart(2, '0');
    return String(m[1]).padStart(2, '0') + '/' + String(m[2]).padStart(2, '0') + '/' + m[3] + ' ' + hh + ':' + mm + ':' + ss;
  }
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T\s](\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
  if (m) {
    const hh = String(m[4] || '00').padStart(2, '0');
    const mm = String(m[5] || '00').padStart(2, '0');
    const ss = String(m[6] || '00').padStart(2, '0');
    return m[3] + '/' + m[2] + '/' + m[1] + ' ' + hh + ':' + mm + ':' + ss;
  }
  const d = fmsToSheetDateTime_(s);
  if (fmsIsDate_(d)) return Utilities.formatDate(d, fmsTz_(), 'dd/MM/yyyy HH:mm:ss');
  return s;
}

function fmsToSheetDate_(iso) {
  return fmsToSheetDateTime_(iso);
}

function fmsToSheetDateTime_(v) {
  if (v === null || v === undefined || v === '') return '';
  if (fmsIsDate_(v)) return v;
  const s = String(v).trim();
  if (!s) return '';
  let m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
  if (m) {
    // Always dd/MM/yyyy (7 Sep), never US MM/DD (9 Jul)
    return new Date(
      Number(m[3]), Number(m[2]) - 1, Number(m[1]),
      Number(m[4] || 0), Number(m[5] || 0), Number(m[6] || 0)
    );
  }
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T\s](\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
  if (m) {
    return new Date(
      Number(m[1]), Number(m[2]) - 1, Number(m[3]),
      Number(m[4] || 0), Number(m[5] || 0), Number(m[6] || 0)
    );
  }
  return '';
}

function fmsFormatDateCells_(sheet, map, row) {
  const fmt = 'dd/mm/yyyy hh:mm:ss';
  const names = ['Timestamp'];
  for (let n = 1; n <= 8; n++) {
    names.push('Planned_' + n, 'Actual_' + n, 'Next_Follow-up_Date_' + n);
  }
  names.forEach(function(name) {
    const i = fmsCol_(map, name);
    if (i < 0) return;
    sheet.getRange(row, i + 1).setNumberFormat(fmt);
  });
}

function fmsParseJson_(v, fallback) {
  if (v && typeof v === 'object' && !Array.isArray(v) && Object.prototype.toString.call(v) !== '[object Date]') return v;
  const s = String(v || '').trim();
  if (!s) return fallback;
  try { return JSON.parse(s); } catch (e) { return fallback; }
}

function fmsJson_(obj) {
  if (obj === null || obj === undefined || obj === '') return '';
  try { return JSON.stringify(obj); } catch (e) { return ''; }
}

function fmsYes_(v) {
  if (v === true || v === 1) return true;
  const s = String(v || '').trim().toLowerCase();
  return s === 'yes' || s === 'true' || s === 'y' || s === '1' || s === 'checked' || s.indexOf('http') === 0;
}

function fmsO2dSubmittedCell_(stepData) {
  const d = stepData || {};
  if (d.o2dFormSubmitted === true || d.o2dFormSubmitted === 'Yes') return 'Yes';
  if (d.o2dFormSubmitted === false || d.o2dFormSubmitted === 'No') return 'No';
  if (fmsYes_(d.o2dFormLink)) return 'Yes';
  const link = String(d.o2dFormLink || '').trim().toLowerCase();
  if (link === 'no') return 'No';
  return '';
}

function fmsStatusOf_(done, followUp, dealStatus, isLast) {
  if (isLast && dealStatus === 'won') return 'Won';
  if (isLast && dealStatus === 'lost') return 'Lost';
  if (done) return 'Done';
  if (followUp) return 'Follow-up';
  return 'Pending';
}

function fmsIsDone_(status) {
  const s = String(status || '').trim().toLowerCase();
  return s === 'done' || s === 'completed' || s === 'won' || s === 'lost';
}

function fmsParseId_(v) {
  const s = String(v || '').trim();
  if (!s) return '';
  return s;
}

function fmsLeadSeq_(v) {
  const s = String(v || '').trim();
  const m = s.match(/^Lead-(\d+)$/i);
  if (m) return parseInt(m[1], 10);
  return 0;
}

function fmsNextLeadId_(sheet, map) {
  const col = fmsCol_(map, 'Lead Id');
  let max = 0;
  const last = sheet.getLastRow();
  if (col >= 0 && last >= FMS_DATA_START) {
    const vals = sheet.getRange(FMS_DATA_START, col + 1, last - FMS_DATA_START + 1, 1).getValues();
    for (let i = 0; i < vals.length; i++) {
      const n = fmsLeadSeq_(vals[i][0]);
      if (n > max) max = n;
    }
  }
  return 'Lead-' + (max + 1);
}

function fmsVoiceCell_(stepData, lead, stepIdx) {
  const d = stepData || {};
  return d.voiceUrl || '';
}

function fmsCallRecordingCell_(lead) {
  const L = lead || {};
  return String(L.callRecordingUrl || '').trim();
}

function fmsApprovedQuotationCell_(stepData) {
  const d = stepData || {};
  if (!d.finalQuoteUrl && !d.finalQuoteFileName && !d.finalQuoteDriveId) return '';
  if (d.finalQuoteUrl && !d.finalQuoteFileName && !d.finalQuoteDriveId) return d.finalQuoteUrl;
  return fmsJson_({
    url: d.finalQuoteUrl || '',
    fileName: d.finalQuoteFileName || '',
    driveId: d.finalQuoteDriveId || ''
  });
}

function fmsReadApprovedQuotation_(raw, stepData) {
  const d = stepData || {};
  const s = String(raw || '').trim();
  if (!s) return;
  const parsed = fmsParseJson_(s, null);
  if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
    if (parsed.url || parsed.finalQuoteUrl) d.finalQuoteUrl = parsed.url || parsed.finalQuoteUrl;
    if (parsed.fileName || parsed.finalQuoteFileName) d.finalQuoteFileName = parsed.fileName || parsed.finalQuoteFileName;
    if (parsed.driveId || parsed.finalQuoteDriveId) d.finalQuoteDriveId = parsed.driveId || parsed.finalQuoteDriveId;
    if (d.finalQuoteUrl && !d.finalQuoteFileName) d.finalQuoteFileName = 'Approved quotation';
    return;
  }
  if (s.indexOf('http') === 0) {
    d.finalQuoteUrl = s;
    if (!d.finalQuoteFileName) d.finalQuoteFileName = 'Approved quotation';
  } else {
    d.finalQuoteFileName = s;
  }
}

function fmsReadCallRecording_(raw, lead) {
  const s = String(raw || '').trim();
  if (!s) return;
  const parsed = fmsParseJson_(s, null);
  if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
    if (parsed.url || parsed.callRecordingUrl) lead.callRecordingUrl = parsed.url || parsed.callRecordingUrl;
    if (parsed.fileName || parsed.callRecordingFile) lead.callRecordingFile = parsed.fileName || parsed.callRecordingFile;
    if (parsed.recorded || parsed.callRecorded) lead.callRecorded = true;
    if (lead.callRecordingUrl || lead.callRecordingFile) lead.callRecorded = true;
    return;
  }
  if (s.indexOf('http') === 0) {
    lead.callRecordingUrl = s;
    lead.callRecorded = true;
    if (!lead.callRecordingFile) lead.callRecordingFile = 'Call recording';
  } else {
    lead.callRecordingFile = s;
    lead.callRecorded = true;
  }
}

function fmsReadVoiceCell_(raw, stepData, lead, stepIdx) {
  const s = String(raw || '').trim();
  if (!s) return;
  const parsed = fmsParseJson_(s, null);
  if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
    if (parsed.voiceUrl) stepData.voiceUrl = parsed.voiceUrl;
    if (parsed.voiceFileName) stepData.voiceFileName = parsed.voiceFileName;
    if (parsed.voiceRecorded) stepData.voiceRecorded = true;
    if (stepIdx === 0 && lead) {
      if (parsed.callRecorded) lead.callRecorded = true;
      if (parsed.callRecordingFile) lead.callRecordingFile = parsed.callRecordingFile;
      if (parsed.callRecordingUrl) lead.callRecordingUrl = parsed.callRecordingUrl;
    }
    return;
  }
  if (s.indexOf('http') === 0) {
    stepData.voiceUrl = s;
    if (!stepData.voiceFileName) stepData.voiceFileName = 'Voice note';
  } else {
    stepData.voiceFileName = s;
  }
}

function fmsEmptyLead_() {
  return {
    id: '',
    timestamp: '',
    dealer: '',
    phone: '',
    requirement: '—',
    crmName: '—',
    state: '—',
    bdmName: '—',
    category: '—',
    incoming: '—',
    person: '—',
    priority: 3,
    callRecorded: false,
    callRecordingFile: '',
    callRecordingUrl: '',
    createdAt: '',
    stepCompletedAt: ['', '', '', '', '', '', '', ''],
    stepDone: [false, false, false, false, false, false, false, false],
    stepFollowUp: ['', '', '', '', '', '', '', ''],
    stepData: [{}, {}, {}, {}, {}, {}, {}, {}],
    dealStatus: 'open',
    dealRemark: '',
    dealReason: '',
    dealDate: ''
  };
}

function fmsRowToLead_(row, map) {
  const lead = fmsEmptyLead_();
  lead.id = fmsParseId_(fmsGet_(row, map, 'Lead Id'));
  lead.timestamp = fmsToDisplayTimestamp_(fmsGet_(row, map, 'Timestamp'));
  lead.dealer = String(fmsGet_(row, map, 'Dealer Name') || '').trim() || '—';
  lead.phone = String(fmsGet_(row, map, 'Phone Number') || '').trim();
  lead.requirement = String(fmsGet_(row, map, 'Requirement') || '').trim() || '—';
  lead.crmName = String(fmsGet_(row, map, 'CRM Name') || '').trim() || '—';
  lead.state = String(fmsGet_(row, map, 'State') || '').trim() || '—';
  lead.bdmName = String(fmsGet_(row, map, 'Executive Name') || '').trim() || '—';
  lead.category = String(fmsGet_(row, map, 'Category') || '').trim() || '—';
  lead.incoming = String(fmsGet_(row, map, 'Incoming') || '').trim() || '—';
  lead.priority = parseInt(fmsGet_(row, map, 'Priority'), 10) || 3;
  fmsReadCallRecording_(fmsGet_(row, map, 'Call Recording'), lead);

  const status8 = String(fmsGet_(row, map, 'Status(Won/Lost)_8') || '').trim().toLowerCase();
  if (status8 === 'won') lead.dealStatus = 'won';
  else if (status8 === 'lost') lead.dealStatus = 'lost';
  else lead.dealStatus = 'open';
  lead.dealReason = String(fmsGetAny_(row, map, ['Reason_8', 'Reason']) || '').trim();

  for (let i = 0; i < 8; i++) {
    const n = i + 1;
    const statusName = i === 7 ? 'Status(Won/Lost)_8' : 'Status_' + n;
    const status = fmsGet_(row, map, statusName);
    const actual = fmsToDisplayTimestamp_(fmsGet_(row, map, 'Actual_' + n));
    const follow = fmsToDisplayTimestamp_(fmsGet_(row, map, 'Next_Follow-up_Date_' + n));
    lead.stepDone[i] = fmsIsDone_(status);
    lead.stepCompletedAt[i] = actual;
    lead.stepFollowUp[i] = follow;
    // Follow-up means still on this step — never treat as completed
    if (!lead.stepDone[i] && follow) {
      lead.stepDone[i] = false;
    }
    const d = lead.stepData[i];
    const plannedRaw = fmsToDisplayTimestamp_(fmsGet_(row, map, 'Planned_' + n));
    if (plannedRaw) d.plannedDate = plannedRaw;
    fmsReadVoiceCell_(fmsGet_(row, map, 'Voice_Note_' + n), d, lead, i);
    const remark = fmsParseJson_(fmsGet_(row, map, 'Remark(JSON)_' + n), {});
    if (remark && typeof remark === 'object') {
      if (Array.isArray(remark.followUpRemarks)) {
        d.followUpRemarks = remark.followUpRemarks.map(function(r) {
          if (!r) return null;
          if (typeof r === 'string') return { remark: r, timestamp: '' };
          return { remark: String(r.remark || r.followUpRemark || ''), timestamp: String(r.timestamp || '') };
        }).filter(function(r) { return r && r.remark; });
      } else if (remark.followUpRemark) {
        d.followUpRemarks = [{ remark: String(remark.followUpRemark), timestamp: String(remark.timestamp || '') }];
      }
      if (remark.remark) d.remark = String(remark.remark);
      // do not copy other step field details into stepData from Remark JSON
      if (i === 7) {
        if (remark.dealRemark) lead.dealRemark = remark.dealRemark;
        if (remark.dealReason && !lead.dealReason) lead.dealReason = String(remark.dealReason);
        if (remark.dealDate) lead.dealDate = fmsToIsoDate_(remark.dealDate);
        if (lead.dealStatus === 'won' || lead.dealStatus === 'lost') d.outcome = lead.dealStatus;
        if (lead.dealRemark && !d.remark) d.remark = lead.dealRemark;
        if (lead.dealReason && !d.lostReason) d.lostReason = lead.dealReason;
      }
      if (remark.createdAt && !lead.createdAt) lead.createdAt = fmsToIsoDate_(remark.createdAt);
    }
  }

  lead.stepData[1].businessCard = fmsYes_(fmsGet_(row, map, 'Ask_for_the_Business_Card_2')) || !!lead.stepData[1].businessCard;
  const req2 = String(fmsGet_(row, map, 'Requirement_of_Client_2') || '').trim();
  if (req2) lead.stepData[1].clientRequirement = req2;
  const exec3 = String(fmsGet_(row, map, 'Executive_Name_3') || '').trim();
  if (exec3) lead.stepData[2].doerName = exec3;
  const sel3 = String(fmsGet_(row, map, 'Selection_3') || '').trim();
  if (sel3) lead.stepData[2].selection = sel3;

  const chk4 = fmsParseJson_(fmsGet_(row, map, 'Checklist_4'), null);
  if (chk4 && typeof chk4 === 'object') {
    lead.stepData[3].projectPresentation = !!chk4.projectPresentation;
    lead.stepData[3].catalogueShared = !!chk4.catalogueShared;
    lead.stepData[3].technicalDiscussion = !!chk4.technicalDiscussion;
  }
  const pricing = fmsParseJson_(fmsGet_(row, map, 'Pricing_Question_4'), null);
  if (pricing) lead.stepData[3].pricingSelections = pricing;

  const qForm = fmsGetAny_(row, map, ['Quotation_form_submitted_5', 'Quotation_form_submitted']);
  if (fmsYes_(qForm)) {
    lead.stepData[4].quotationFormLink = String(qForm).indexOf('http') === 0
      ? String(qForm)
      : 'https://docs.google.com/forms/d/e/1FAIpQLSczPAjGELM821k2t-fG20xJm6ocG4T_kCnGIeal5QC9EYsEPw/viewform';
  }
  const quotes = fmsParseJson_(fmsGetAny_(row, map, ['Quotation_5', 'Quotation']), null);
  if (Array.isArray(quotes)) {
    lead.stepData[4].quotes = quotes;
  } else if (quotes && typeof quotes === 'object') {
    lead.stepData[4].quotes = [quotes];
  }
  const qVal = String(fmsGetAny_(row, map, ['Quotation_Value_5', 'Quotation_Value']) || '').trim();
  if (qVal && (!lead.stepData[4].quotes || !lead.stepData[4].quotes.length)) {
    lead.stepData[4].quotes = qVal.split('|').map(function(p) { return { fileName: '', price: p.trim(), url: '' }; });
  } else if (qVal && lead.stepData[4].quotes && lead.stepData[4].quotes.length) {
    lead.stepData[4].quotes.forEach(function(q) {
      if (q && !String(q.price || '').trim()) q.price = qVal;
    });
  }

  const appr = String(fmsGet_(row, map, 'Approved_Value_7') || '').trim();
  if (appr) lead.stepData[6].approvedValue = appr;
  fmsReadApprovedQuotation_(fmsGet_(row, map, 'Approved_Quotation_7'), lead.stepData[6]);

  const o2d = fmsGet_(row, map, 'O2D_form_submitted_8');
  const o2dStr = String(o2d || '').trim().toLowerCase();
  if (o2dStr === 'no') {
    lead.stepData[7].o2dFormSubmitted = false;
  } else if (fmsYes_(o2d)) {
    lead.stepData[7].o2dFormSubmitted = true;
    if (String(o2d).indexOf('http') === 0) lead.stepData[7].o2dFormLink = String(o2d);
  }

  const ts = lead.timestamp || '';
  const tm = ts.match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
  lead.createdAt = lead.createdAt || (tm ? (tm[3] + '-' + String(tm[2]).padStart(2, '0') + '-' + String(tm[1]).padStart(2, '0')) : fmsToIsoDate_(new Date()));

  if (!lead.id) return null;
  return lead;
}

function fmsLeadToRow_(lead, map, colCount) {
  const arr = [];
  for (let i = 0; i < colCount; i++) arr[i] = '';
  const L = lead || {};
  fmsSet_(arr, map, 'Timestamp', fmsToSheetDateTime_(L.timestamp || '') || '');
  fmsSet_(arr, map, 'Lead Id', L.id);
  fmsSet_(arr, map, 'Dealer Name', L.dealer === '—' ? '' : (L.dealer || ''));
  fmsSet_(arr, map, 'Phone Number', L.phone || '');
  fmsSet_(arr, map, 'Requirement', L.requirement === '—' ? '' : (L.requirement || ''));
  fmsSet_(arr, map, 'CRM Name', L.crmName === '—' ? '' : (L.crmName || ''));
  fmsSet_(arr, map, 'State', L.state === '—' ? '' : (L.state || ''));
  fmsSet_(arr, map, 'Executive Name', L.bdmName === '—' ? '' : (L.bdmName || ''));
  fmsSet_(arr, map, 'Category', L.category === '—' ? '' : (L.category || ''));
  fmsSet_(arr, map, 'Incoming', L.incoming === '—' ? '' : (L.incoming || ''));
  fmsSet_(arr, map, 'Priority', L.priority || '');
  fmsSet_(arr, map, 'Call Recording', fmsCallRecordingCell_(L));

  const stepDone = L.stepDone || [];
  const stepFollowUp = L.stepFollowUp || [];
  const stepCompletedAt = L.stepCompletedAt || [];
  const stepData = L.stepData || [];

  for (let i = 0; i < 8; i++) {
    const n = i + 1;
    const d = stepData[i] || {};
    const done = !!stepDone[i];
    const fu = stepFollowUp[i] || d.followUpDate || '';
    const statusName = i === 7 ? 'Status(Won/Lost)_8' : 'Status_' + n;
    fmsSet_(arr, map, 'Planned_' + n, fmsToSheetDateTime_(d.plannedDate || ''));
    fmsSet_(arr, map, 'Actual_' + n, fmsToSheetDateTime_(stepCompletedAt[i] || ''));
    fmsSet_(arr, map, statusName, fmsStatusOf_(done, fu, L.dealStatus, i === 7));
    fmsSet_(arr, map, 'Next_Follow-up_Date_' + n, fmsToSheetDateTime_(fu));
    fmsSet_(arr, map, 'Voice_Note_' + n, fmsVoiceCell_(d, L, i));

    const remark = {};
    if (Array.isArray(d.followUpRemarks) && d.followUpRemarks.length) {
      remark.followUpRemarks = d.followUpRemarks.map(function(r) {
        return {
          remark: (r && r.remark) ? String(r.remark) : '',
          timestamp: (r && r.timestamp) ? String(r.timestamp) : ''
        };
      }).filter(function(r) { return r.remark; });
    } else if (d.followUpRemark) {
      remark.followUpRemarks = [{ remark: String(d.followUpRemark), timestamp: Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm:ss') }];
    }
    // free-text step remark only (not form field dump)
    if (d.remark) remark.remark = String(d.remark);
    if (i === 0 && L.createdAt) remark.createdAt = L.createdAt;
    if (i === 7) {
      if (L.dealRemark) remark.dealRemark = L.dealRemark;
      if (L.dealReason) remark.dealReason = L.dealReason;
      if (L.dealDate) remark.dealDate = L.dealDate;
    }
    if (Object.keys(remark).length) fmsSet_(arr, map, 'Remark(JSON)_' + n, fmsJson_(remark));
  }

  const d2 = stepData[1] || {};
  fmsSet_(arr, map, 'Ask_for_the_Business_Card_2', d2.businessCard ? 'Yes' : '');
  fmsSet_(arr, map, 'Requirement_of_Client_2', d2.clientRequirement || '');
  const d3 = stepData[2] || {};
  fmsSet_(arr, map, 'Executive_Name_3', d3.doerName || '');
  fmsSet_(arr, map, 'Selection_3', d3.selection || '');
  const d4 = stepData[3] || {};
  fmsSet_(arr, map, 'Checklist_4', fmsJson_({
    projectPresentation: !!d4.projectPresentation,
    catalogueShared: !!d4.catalogueShared,
    technicalDiscussion: !!d4.technicalDiscussion
  }));
  fmsSet_(arr, map, 'Pricing_Question_4', d4.pricingSelections ? fmsJson_(d4.pricingSelections) : '');
  const d5 = stepData[4] || {};
  fmsSet_(arr, map, 'Quotation_form_submitted_5', d5.quotationFormLink ? (String(d5.quotationFormLink).indexOf('http') === 0 ? d5.quotationFormLink : 'Yes') : '');
  fmsSet_(arr, map, 'Quotation_5', Array.isArray(d5.quotes) ? fmsJson_(d5.quotes) : '');
  fmsSet_(arr, map, 'Quotation_Value_5', Array.isArray(d5.quotes)
    ? d5.quotes.map(function(q) { return q && q.price ? q.price : ''; }).filter(Boolean).join(' | ')
    : '');
  const d7 = stepData[6] || {};
  fmsSet_(arr, map, 'Approved_Value_7', d7.approvedValue || '');
  fmsSet_(arr, map, 'Approved_Quotation_7', fmsApprovedQuotationCell_(d7));
  const d8 = stepData[7] || {};
  fmsSet_(arr, map, 'O2D_form_submitted_8', fmsO2dSubmittedCell_(d8));
  fmsSet_(arr, map, 'Reason_8', L.dealStatus === 'lost'
    ? String(L.dealReason || d8.lostReason || '').trim()
    : '');

  return arr;
}

function fmsFindRow_(sheet, map, leadId) {
  const last = sheet.getLastRow();
  if (last < FMS_DATA_START) return -1;
  const col = fmsCol_(map, 'Lead Id');
  if (col < 0) return -1;
  const vals = sheet.getRange(FMS_DATA_START, col + 1, last - FMS_DATA_START + 1, 1).getValues();
  const want = String(leadId).trim();
  for (let i = 0; i < vals.length; i++) {
    if (String(vals[i][0]).trim() === want) return FMS_DATA_START + i;
  }
  return -1;
}

function fmsIsLeadAdmin_(role) {
  const r = String(role || '').trim().toLowerCase();
  return r === 'admin' || r === 'hr' || r === 'super admin';
}

function fmsIsCrmRole_(role) {
  const r = String(role || '').trim().toLowerCase();
  return r === 'crm' || r.indexOf('crm') !== -1;
}

function fmsIsExecRole_(role) {
  if (fmsIsLeadAdmin_(role) || fmsIsCrmRole_(role)) return false;
  return true;
}

function fmsNormName_(v) {
  return String(v || '').trim().replace(/\s+/g, ' ').toLowerCase();
}

function fmsLeadMatchesUserCrm_(lead, username) {
  const userKey = fmsNormName_(username);
  if (!userKey) return false;
  const crm = fmsNormName_((lead && lead.crmName) || '');
  return crm && crm !== '—' && crm === userKey;
}

function fmsLeadMatchesUserExec_(lead, username) {
  const userKey = fmsNormName_(username);
  if (!userKey || !lead) return false;
  const exec = fmsNormName_(lead.bdmName || '');
  const doer = fmsNormName_(((lead.stepData && lead.stepData[2]) || {}).doerName || '');
  return (exec && exec !== '—' && exec === userKey) || (doer && doer !== '—' && doer === userKey);
}

function fmsLeadVisibleToUser_(lead, username, role) {
  if (fmsIsLeadAdmin_(role)) return true;
  return fmsLeadMatchesUserCrm_(lead, username) || fmsLeadMatchesUserExec_(lead, username);
}

function fmsAssertLeadAccess_(lead, payload) {
  payload = payload || {};
  const username = String(payload.username || '').trim();
  const role = String(payload.role || '').trim();
  if (fmsIsLeadAdmin_(role)) return null;
  if (fmsIsExecRole_(role)) {
  }
  return null;
}

function fmsListLeads_(payload) {
  payload = payload || {};
  const username = String(payload.username || '').trim();
  const role = String(payload.role || '').trim();
  const sheet = fmsSheet_();
  const info = fmsHeaderInfo_(sheet);
  const last = sheet.getLastRow();
  if (last < FMS_DATA_START) return { success: true, data: [] };
  const values = sheet.getRange(FMS_DATA_START, 1, last - FMS_DATA_START + 1, info.colCount).getValues();
  const data = [];
  values.forEach(function(row) {
    const lead = fmsRowToLead_(row, info.map);
    if (!lead) return;
    if (fmsLeadVisibleToUser_(lead, username, role)) data.push(lead);
  });
  return { success: true, data: data };
}

function fmsSaveLead_(payload) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const sheet = fmsSheet_();
    const info = fmsHeaderInfo_(sheet);
    const lead = payload.lead || payload;
    if (!lead || (!lead.id && !lead.dealer)) return { success: false, message: 'Lead data is required' };

    const idStr = String(lead.id || '').trim();
    let existing = idStr ? fmsFindRow_(sheet, info.map, idStr) : -1;
    if (existing > 0) {
      const existingLead = fmsRowToLead_(sheet.getRange(existing, 1, 1, info.colCount).getValues()[0], info.map);
      const denied = fmsAssertLeadAccess_(existingLead, payload);
      if (denied) return denied;
    }
    if (!fmsIsLeadAdmin_(payload.role)) {
      const userName = String(payload.username || '').trim();
      if (userName) {
        if (fmsIsExecRole_(payload.role)) lead.bdmName = userName;
        else lead.crmName = userName;
      }
    }
    const deniedSave = fmsAssertLeadAccess_(lead, payload);
    if (deniedSave) return deniedSave;
    // New leads always get Lead-1, Lead-2, ... (replace timestamps / blank ids)
    if (existing < 0) {
      if (!/^Lead-\d+$/i.test(idStr)) {
        lead.id = fmsNextLeadId_(sheet, info.map);
      } else if (fmsFindRow_(sheet, info.map, idStr) > 0) {
        lead.id = fmsNextLeadId_(sheet, info.map);
      } else {
        lead.id = idStr;
      }
    } else {
      lead.id = idStr;
    }
    const rowArr = fmsLeadToRow_(lead, info.map, info.colCount);
    existing = fmsFindRow_(sheet, info.map, lead.id);
    let savedRow = existing;
    if (existing > 0) {
      sheet.getRange(existing, 1, 1, info.colCount).setValues([rowArr]);
    } else {
      savedRow = Math.max(sheet.getLastRow() + 1, FMS_DATA_START);
      sheet.getRange(savedRow, 1, 1, info.colCount).setValues([rowArr]);
    }
    fmsFormatDateCells_(sheet, info.map, savedRow);
    SpreadsheetApp.flush();
    return { success: true, id: lead.id, message: 'Lead saved' };
  } finally {
    lock.releaseLock();
  }
}

function fmsDeleteLead_(leadId, payload) {
  payload = payload || {};
  const id = String(leadId || '').trim();
  if (!id) return { success: false, message: 'Lead Id is required' };
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const sheet = fmsSheet_();
    const info = fmsHeaderInfo_(sheet);
    const row = fmsFindRow_(sheet, info.map, id);
    if (row < 0) return { success: false, message: 'Lead not found' };
    const lead = fmsRowToLead_(sheet.getRange(row, 1, 1, info.colCount).getValues()[0], info.map);
    const denied = fmsAssertLeadAccess_(lead, payload);
    if (denied) return denied;
    sheet.deleteRow(row);
    SpreadsheetApp.flush();
    return { success: true, message: 'Lead deleted' };
  } finally {
    lock.releaseLock();
  }
}

function fmsSaveStep_(payload) {
  payload = payload || {};
  const leadId = payload.id || payload.leadId;
  if (!leadId) return { success: false, message: 'Lead Id is required' };
  const list = fmsListLeads_(payload);
  if (!list.success) return list;
  const lead = (list.data || []).filter(function(l) { return String(l.id) === String(leadId); })[0];
  if (!lead) return { success: false, message: 'Lead not found' };
  const stepIdx = parseInt(payload.stepIdx, 10);
  if (isNaN(stepIdx) || stepIdx < 0 || stepIdx > 7) return { success: false, message: 'Invalid step' };
  if (payload.stepDone !== undefined) lead.stepDone[stepIdx] = !!payload.stepDone;
  if (payload.stepFollowUp !== undefined) lead.stepFollowUp[stepIdx] = payload.stepFollowUp || '';
  if (payload.stepCompletedAt !== undefined) lead.stepCompletedAt[stepIdx] = payload.stepCompletedAt || '';
  if (payload.stepData && typeof payload.stepData === 'object') {
    lead.stepData[stepIdx] = payload.stepData;
  }
  if (payload.dealStatus) lead.dealStatus = payload.dealStatus;
  if (payload.dealRemark !== undefined) lead.dealRemark = payload.dealRemark;
  if (payload.dealReason !== undefined) lead.dealReason = payload.dealReason;
  if (payload.dealDate !== undefined) lead.dealDate = payload.dealDate;
  return fmsSaveLead_({ lead: lead, username: payload.username, role: payload.role });
}

function fmsUploadAttachment_(payload) {
  payload = payload || {};
  const fileName = String(payload.fileName || 'upload').trim();
  const mimeType = String(payload.mimeType || 'application/octet-stream');
  const data = payload.data || payload.base64 || '';
  if (!data) return { success: false, message: 'File data is missing' };
  const bytes = Utilities.base64Decode(String(data).split(',').pop());
  const blob = Utilities.newBlob(bytes, mimeType, fileName);
  const timestamp = new Date().getTime();
  const safeName = fileName.replace(/[^\w.\-() ]/g, '_');
  const leadId = String(payload.leadId || payload.id || 'lead');
  const step = payload.step !== undefined && payload.step !== null ? String(payload.step) : 'x';
  const kind = String(payload.kind || 'file').replace(/[^\w\-]/g, '_');
  const driveFileName = 'LTS_' + leadId + '_s' + step + '_' + kind + '_' + timestamp + '_' + safeName;

  const fileMetadata = {
    name: driveFileName,
    parents: [FMS_DRIVE_FOLDER_ID]
  };
  const file = Drive.Files.create(fileMetadata, blob);
  Drive.Permissions.create({ role: 'reader', type: 'anyone' }, file.id);
  const url = 'https://drive.google.com/file/d/' + file.id + '/view';
  return {
    success: true,
    id: file.id,
    url: url,
    fileName: fileName,
    driveName: driveFileName,
    message: 'Uploaded'
  };
}

/**
 * Run once in Apps Script if Drive upload asks for permission.
 * Run > authorizeFmsDriveAccess
 */
function authorizeFmsDriveAccess() {
  const blob = Utilities.newBlob('FMS Drive auth check ' + new Date().toISOString(), 'text/plain', 'auth_test.txt');
  const fileMetadata = {
    name: 'fms_auth_' + Date.now() + '.txt',
    parents: [FMS_DRIVE_FOLDER_ID]
  };
  const file = Drive.Files.create(fileMetadata, blob);
  Drive.Permissions.create({ role: 'reader', type: 'anyone' }, file.id);
  Drive.Files.update({ trashed: true }, file.id);
  return { success: true, folderId: FMS_DRIVE_FOLDER_ID, fileId: file.id };
}

var FMS_DROPDOWN_SHEET = 'Dropdown';
var FMS_STATE_SHEET = 'StateMapping';
var FMS_DEFAULT_CRM = ['Jatin', 'Aman Kumar', 'Sumit', 'Sohan'];
var FMS_DEFAULT_INCOMING = ['Facebook', 'Instagram', 'Website', 'Whatsapp', 'Director', 'India Mart'];
var FMS_DEFAULT_CATEGORY = ['Architects & Interiors', 'Builders', 'Contractors', 'Developers', 'Dealer/Retailer', 'Builder/Developer', 'End Client'];
var FMS_DEFAULT_STATE_MAP = [
  ['Andhra Pradesh', 'Rajesh Kumar'], ['Arunachal Pradesh', 'Ananya Das'], ['Assam', 'Ananya Das'],
  ['Bihar', 'Suresh Mehta'], ['Chhattisgarh', 'Suresh Mehta'], ['Goa', 'Vikram Patel'],
  ['Gujarat', 'Vikram Patel'], ['Haryana', 'Amit Singh'], ['Himachal Pradesh', 'Amit Singh'],
  ['Jharkhand', 'Suresh Mehta'], ['Karnataka', 'Rajesh Kumar'], ['Kerala', 'Rajesh Kumar'],
  ['Madhya Pradesh', 'Suresh Mehta'], ['Maharashtra', 'Vikram Patel'], ['Manipur', 'Ananya Das'],
  ['Meghalaya', 'Ananya Das']
];

function fmsEnsureDropdownSheet_() {
  const ss = fmsSs_();
  let sheet = ss.getSheetByName(FMS_DROPDOWN_SHEET);
  if (!sheet) {
    sheet = ss.insertSheet(FMS_DROPDOWN_SHEET);
    sheet.getRange(1, 1, 1, 3).setValues([['CRM Name', 'Incoming From', 'Category']]).setFontWeight('bold');
    const maxLen = Math.max(FMS_DEFAULT_CRM.length, FMS_DEFAULT_INCOMING.length, FMS_DEFAULT_CATEGORY.length);
    const rows = [];
    for (let i = 0; i < maxLen; i++) {
      rows.push([FMS_DEFAULT_CRM[i] || '', FMS_DEFAULT_INCOMING[i] || '', FMS_DEFAULT_CATEGORY[i] || '']);
    }
    if (rows.length) sheet.getRange(2, 1, rows.length, 3).setValues(rows);
  } else {
    const h = sheet.getRange(1, 1, 1, 3).getValues()[0];
    if (!String(h[0] || '').trim()) sheet.getRange(1, 1).setValue('CRM Name').setFontWeight('bold');
    if (!String(h[1] || '').trim()) sheet.getRange(1, 2).setValue('Incoming From').setFontWeight('bold');
    if (!String(h[2] || '').trim()) sheet.getRange(1, 3).setValue('Category').setFontWeight('bold');
  }
  return sheet;
}

function fmsEnsureStateSheet_() {
  const ss = fmsSs_();
  let sheet = ss.getSheetByName(FMS_STATE_SHEET);
  if (!sheet) {
    sheet = ss.insertSheet(FMS_STATE_SHEET);
    sheet.getRange(1, 1, 1, 2).setValues([['State', 'Executive']]).setFontWeight('bold');
    sheet.getRange(2, 1, FMS_DEFAULT_STATE_MAP.length, 2).setValues(FMS_DEFAULT_STATE_MAP);
  } else {
    const h = sheet.getRange(1, 1, 1, 2).getValues()[0];
    if (!String(h[0] || '').trim()) sheet.getRange(1, 1).setValue('State').setFontWeight('bold');
    if (!String(h[1] || '').trim()) sheet.getRange(1, 2).setValue('Executive').setFontWeight('bold');
  }
  return sheet;
}

function fmsColList_(sheet, col) {
  const last = sheet.getLastRow();
  if (last < 2) return [];
  return sheet.getRange(2, col, last - 1, 1).getValues()
    .map(function(r) { return String(r[0] || '').trim(); })
    .filter(function(v) { return !!v; });
}

function fmsGetSettings_() {
  const drop = fmsEnsureDropdownSheet_();
  const stateSheet = fmsEnsureStateSheet_();
  const last = stateSheet.getLastRow();
  const mappings = [];
  if (last >= 2) {
    stateSheet.getRange(2, 1, last - 1, 2).getValues().forEach(function(r) {
      const state = String(r[0] || '').trim();
      const executive = String(r[1] || '').trim();
      if (state) mappings.push({ state: state, executive: executive });
    });
  }
  return {
    success: true,
    data: {
      crmNames: fmsColList_(drop, 1),
      incoming: fmsColList_(drop, 2),
      categories: fmsColList_(drop, 3),
      stateMappings: mappings
    }
  };
}

function fmsWriteColList_(sheet, col, values) {
  const list = (values || []).map(function(v) { return String(v || '').trim(); }).filter(function(v) { return !!v; });
  const last = Math.max(sheet.getLastRow(), 1);
  if (last >= 2) sheet.getRange(2, col, last - 1, 1).clearContent();
  if (list.length) {
    sheet.getRange(2, col, list.length, 1).setValues(list.map(function(v) { return [v]; }));
  }
}

function fmsSaveDropdowns_(payload) {
  const sheet = fmsEnsureDropdownSheet_();
  fmsWriteColList_(sheet, 1, payload.crmNames || []);
  fmsWriteColList_(sheet, 2, payload.incoming || []);
  fmsWriteColList_(sheet, 3, payload.categories || []);
  SpreadsheetApp.flush();
  return fmsGetSettings_();
}

function fmsSaveStateMappings_(payload) {
  const sheet = fmsEnsureStateSheet_();
  const mappings = Array.isArray(payload.mappings) ? payload.mappings : [];
  const rows = mappings.map(function(m) {
    return [String((m && m.state) || '').trim(), String((m && m.executive) || '').trim()];
  }).filter(function(r) { return !!r[0]; });
  const last = Math.max(sheet.getLastRow(), 1);
  if (last >= 2) sheet.getRange(2, 1, last - 1, 2).clearContent();
  if (rows.length) sheet.getRange(2, 1, rows.length, 2).setValues(rows);
  SpreadsheetApp.flush();
  return fmsGetSettings_();
}

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('INTERIOR FMS')
    .addItem('Open Dashboard', 'showSidebar')
    .addToUi();
}

function showSidebar() {
  var html = HtmlService.createTemplateFromFile('Index').evaluate().setTitle('INTERIOR FMS').setWidth(480);
  SpreadsheetApp.getUi().showSidebar(html);
}

/**
 * Author: Arjun Rajawat
 * Purpose: Force triggers fresh OAuth authorization prompt for all scopes (UrlFetch, Drive, Sheets, Gmail)
 * Run this function directly from the Apps Script editor: Run > forceReauthorizeAllScopes
 */
function forceReauthorizeAllScopes() {
  // 1. Trigger UrlFetchApp (script.external_request)
  var res = UrlFetchApp.fetch('https://www.google.com', { muteHttpExceptions: true });
  Logger.log('UrlFetch status: ' + res.getResponseCode());

  // 2. Trigger SpreadsheetApp (spreadsheets)
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  Logger.log('Spreadsheet connected: ' + ss.getName());

  // 3. Trigger DriveApp / Drive API (drive)
  var root = DriveApp.getRootFolder();
  Logger.log('Drive connected: ' + root.getName());

  // 4. Trigger Mail / Gmail (gmail.send)
  var quota = MailApp.getRemainingDailyQuota();
  Logger.log('Mail quota available: ' + quota);

  Logger.log('SUCCESS: All permissions granted fresh by Arjun Rajawat!');
  return 'All permissions successfully authorized.';
}


