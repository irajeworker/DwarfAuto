import ExcelJS from 'exceljs';
import fs from 'fs';
import path from 'path';

function findExcel(): string | null {
  const roots = [path.resolve(__dirname, '../../'), path.resolve(__dirname, '../../../')];
  for (const r of roots) {
    const hits = fs.readdirSync(r).filter(f => /^Test_Cases\.xlsx$/i.test(f) || /^IrajeTestcaseTemplate.*\.xlsx$/i.test(f));
    if (hits.length) return path.join(r, hits[0]);
  }
  return null;
}

async function main() {
  const excelPath = findExcel();
  const resultsPath = path.resolve(__dirname, '../../test-results/results.json');

  if (!fs.existsSync(resultsPath)) { console.error('❌ results.json missing. Run tests first.'); process.exit(1); }
  if (!excelPath) { console.error('❌ Put Test_Cases.xlsx inside D:\\playwright-project\\'); process.exit(1); }

  const results = JSON.parse(fs.readFileSync(resultsPath, 'utf-8'));
  const flat: { id: string; title: string; status: string; error?: string }[] = [];
  
  const walk = (suites: any[]) => {
    for (const s of suites) {
      for (const sp of s.specs || []) {
        for (const t of sp.tests || []) {
          const m = sp.title.match(/TC-[A-Z]+-\d+/);
          if (!m) continue;
          const last = t.results?.[t.results.length - 1];
          const status = last?.status;
          if (status === 'skipped') continue;
          flat.push({
            id: m[0],
            title: sp.title,
            status: status === 'passed' ? 'Pass' : 'Fail',
            error: last?.error?.message,
          });
        }
      }
      if (s.suites) walk(s.suites);
    }
  };
  walk(results.suites || []);

  const wb = new ExcelJS.Workbook();
  try { await wb.xlsx.readFile(excelPath); }
  catch { console.error('❌ Cannot open Excel. Is Test_Cases.xlsx OPEN in Excel? CLOSE it, then retry.'); process.exit(1); }

  const ws = wb.getWorksheet('Test Cases') || wb.getWorksheet('TestCases');
  if (!ws) { console.error('❌ Sheet "Test Cases" not found.'); process.exit(1); }

  let updated = 0, added = 0, defects = 0;
  
  for (const t of flat) {
    let row: ExcelJS.Row | undefined;
    // Search for existing Test ID in Column A (1)
    ws.eachRow((r) => { if (String(r.getCell(1).value).trim() === t.id) row = r; });

    if (row) {
      // UPDATE existing row
      row.getCell(11).value = t.status === 'Pass' ? 'All checks passed' : String(t.error || 'Failed').slice(0, 200); // Col K: Actual Result
      row.getCell(12).value = t.status; // Col L: Status
      updated++;
    } else {
      // APPEND new row if it doesn't exist yet (So you don't even have to copy-paste!)
      const newRow = ws.addRow({
        1: t.id, // Test ID
        2: t.title, // Title
        3: 'Account Manager', // Module (Default)
        11: t.status === 'Pass' ? 'All checks passed' : String(t.error || 'Failed').slice(0, 200), // Actual Result
        12: t.status, // Status
        13: 'High', // Severity
        14: 'Tejas G', // Tester
      });
      added++;
    }

    // Extract Defect Ref code if it failed
    const ref = t.error?.match(/Ref:\s*([A-Z0-9]+)/i)?.[1];
    if (ref && row) { 
      row.getCell(15).value = `DEF-${ref}`; // Col O: Comments / Defect ID
      defects++; 
    }
  }

  await wb.xlsx.writeFile(excelPath);
  console.log(`✅ Sync Complete:`);
  console.log(`   🔄 Updated ${updated} existing rows.`);
  if (added > 0) console.log(`   ➕ Automatically added ${added} new rows to Excel.`);
  if (defects > 0) console.log(`   🐞 Logged ${defects} app defect(s) with Ref codes.`);
  console.log(`👉 Open the Summary tab in Excel — Pass/Fail/Not Run counts recalculate automatically.`);
}

main().catch((e) => { console.error('❌', e.message); process.exit(1); });