// Download helpers for admin tables: a real .xlsx workbook (built here, no library) and a
// print-ready PDF table (the browser's print dialog → "Save as PDF").
//
// columns: [{ key, label, exportValue?(value, row), exportType?: 'money' | 'number' | 'text' }]
// rows:    the raw API rows

const MONEY_KEYS = new Set(['amount', 'total', 'subtotal', 'tax', 'salary', 'price', 'collected', 'outstanding', 'last_amount', 'unit_price']);

const pad = (n) => String(n).padStart(2, '0');
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// One cell as { text, number } — number is set when the cell should be numeric in Excel
export const cellValue = (col, row) => {
  const raw = row[col.key];
  const v = col.exportValue ? col.exportValue(raw, row) : raw;
  if (v == null || v === '') return { text: '' };
  const type = col.exportType || (MONEY_KEYS.has(col.key) ? 'money' : null);
  if ((type === 'money' || type === 'number' || typeof v === 'number') && v !== true && !Number.isNaN(Number(v))) {
    const n = Number(v);
    return { text: type === 'money' ? `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}` : String(n), number: n, money: type === 'money' };
  }
  const s = String(v);
  let m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (m) return { text: `${m[3]} ${MON[+m[2] - 1]} ${m[1]}` };
  if (/^\d{4}-\d{2}-\d{2}T/.test(s)) {
    const d = new Date(s);
    if (!Number.isNaN(d.getTime())) {
      const day = `${pad(d.getDate())} ${MON[d.getMonth()]} ${d.getFullYear()}`;
      // DATE columns arrive as local midnight: show the date alone
      return { text: d.getHours() || d.getMinutes() ? `${day}, ${pad(d.getHours())}:${pad(d.getMinutes())}` : day };
    }
  }
  return { text: s };
};

const exportable = (columns) => columns.filter((c) => !c.key.startsWith('__') && c.export !== false);
const stamp = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'export';

// ── XLSX ───────────────────────────────────────────────────────────────────
const xml = (s) => String(s)
  .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const colName = (i) => { let s = ''; for (i += 1; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + ((i - 1) % 26)) + s; return s; };

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (bytes) => {
  let c = 0xffffffff;
  for (const b of bytes) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};

// Minimal ZIP (stored, no compression) — all an .xlsx needs
const zip = (files) => {
  const enc = new TextEncoder();
  const now = new Date();
  const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
  const date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
  const parts = [];
  const central = [];
  let offset = 0;
  for (const [name, content] of files) {
    const nameBytes = enc.encode(name);
    const data = enc.encode(content);
    const crc = crc32(data);
    const local = new DataView(new ArrayBuffer(30));
    [[0, 0x04034b50, 4], [4, 20, 2], [6, 0x0800, 2], [8, 0, 2], [10, time, 2], [12, date, 2], [14, crc, 4],
      [18, data.length, 4], [22, data.length, 4], [26, nameBytes.length, 2], [28, 0, 2]]
      .forEach(([o, v, size]) => (size === 4 ? local.setUint32(o, v, true) : local.setUint16(o, v, true)));
    const cd = new DataView(new ArrayBuffer(46));
    [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [8, 0x0800, 2], [10, 0, 2], [12, time, 2], [14, date, 2], [16, crc, 4],
      [20, data.length, 4], [24, data.length, 4], [28, nameBytes.length, 2], [30, 0, 2], [32, 0, 2], [34, 0, 2],
      [36, 0, 2], [38, 0, 4], [42, offset, 4]]
      .forEach(([o, v, size]) => (size === 4 ? cd.setUint32(o, v, true) : cd.setUint16(o, v, true)));
    parts.push(local, nameBytes, data);
    central.push(cd, nameBytes);
    offset += 30 + nameBytes.length + data.length;
  }
  const cdSize = central.reduce((n, p) => n + p.byteLength, 0);
  const end = new DataView(new ArrayBuffer(22));
  [[0, 0x06054b50, 4], [4, 0, 2], [6, 0, 2], [8, files.length, 2], [10, files.length, 2], [12, cdSize, 4], [16, offset, 4], [20, 0, 2]]
    .forEach(([o, v, size]) => (size === 4 ? end.setUint32(o, v, true) : end.setUint16(o, v, true)));
  return new Blob([...parts, ...central, end], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
};

const NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="${NS}">
<fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="14"/><name val="Calibri"/></font></fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0891B2"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;

export const downloadXlsx = ({ title, subtitle, columns, rows, filename }) => {
  const cols = exportable(columns);
  const str = (ref, s, style = 0) => `<c r="${ref}" t="inlineStr"${style ? ` s="${style}"` : ''}><is><t xml:space="preserve">${xml(s)}</t></is></c>`;
  const out = [];
  let r = 1;
  out.push(`<row r="${r}">${str(`A${r}`, title, 3)}</row>`); r++;
  if (subtitle) { out.push(`<row r="${r}">${str(`A${r}`, subtitle)}</row>`); r++; }
  r++; // blank line
  const headerRow = r;
  out.push(`<row r="${r}">${cols.map((c, i) => str(`${colName(i)}${r}`, c.label, 1)).join('')}</row>`); r++;
  const widths = cols.map((c) => Math.max(8, String(c.label).length + 2));
  for (const row of rows) {
    out.push(`<row r="${r}">${cols.map((c, i) => {
      const v = cellValue(c, row);
      const ref = `${colName(i)}${r}`;
      widths[i] = Math.min(50, Math.max(widths[i], (v.text || '').length + 2));
      return v.number != null ? `<c r="${ref}"${v.money ? ' s="2"' : ''}><v>${v.number}</v></c>` : str(ref, v.text);
    }).join('')}</row>`);
    r++;
  }
  const sheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="${NS}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="${headerRow}" topLeftCell="A${headerRow + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
<cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>
<sheetData>${out.join('')}</sheetData></worksheet>`;
  const sheetName = xml(String(title).replace(/[[\]:*?/\\]/g, ' ').slice(0, 31) || 'Sheet1');

  const blob = zip([
    ['[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`],
    ['_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="${NS}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${sheetName}" sheetId="1" r:id="rId1"/></sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ['xl/worksheets/sheet1.xml', sheet],
    ['xl/styles.xml', STYLES],
  ]);

  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${filename || slug(title)}-${stamp()}.xlsx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

// ── PDF (print) ────────────────────────────────────────────────────────────
const html = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const printPdf = ({ title, subtitle, columns, rows, filename, totals }) => {
  const cols = exportable(columns);
  const docTitle = `${filename || slug(title)}-${stamp()}`;
  const body = rows.map((row, i) => `<tr><td class="n">${i + 1}</td>${cols.map((c) => {
    const v = cellValue(c, row);
    return `<td class="${v.number != null ? 'r' : ''}">${html(v.text)}</td>`;
  }).join('')}</tr>`).join('');
  const totalsHtml = totals?.length
    ? `<div class="totals">${totals.map(([k, v]) => `<div><span>${html(k)}</span><b>${html(v)}</b></div>`).join('')}</div>` : '';

  const doc = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${html(docTitle)}</title><style>
    @page { size: ${cols.length > 6 ? 'A4 landscape' : 'A4'}; margin: 12mm; }
    * { box-sizing: border-box; }
    body { font-family: 'Segoe UI', Roboto, Arial, sans-serif; color: #0f172a; margin: 0; font-size: 11px; }
    .bar { height: 5px; background: linear-gradient(90deg, #2563eb, #06b6d4, #10b981); -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    header { display: flex; justify-content: space-between; align-items: flex-end; margin: 12px 0 10px; }
    h1 { font-size: 18px; margin: 0; } p { margin: 2px 0 0; color: #64748b; }
    table { width: 100%; border-collapse: collapse; }
    th { background: #0891b2; color: #fff; text-align: left; padding: 6px 7px; font-size: 10px; text-transform: uppercase; letter-spacing: .03em; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    td { padding: 5px 7px; border-bottom: 1px solid #e2e8f0; vertical-align: top; }
    tr:nth-child(even) td { background: #f8fafc; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    thead { display: table-header-group; } tr { page-break-inside: avoid; }
    .r { text-align: right; white-space: nowrap; } .n { color: #94a3b8; width: 28px; }
    .totals { display: flex; flex-wrap: wrap; gap: 8px 24px; margin: 0 0 10px; }
    .totals span { color: #64748b; margin-right: 6px; }
    footer { margin-top: 10px; color: #94a3b8; font-size: 9px; }
  </style></head><body>
    <div class="bar"></div>
    <header><div><h1>${html(title)}</h1>${subtitle ? `<p>${html(subtitle)}</p>` : ''}</div>
      <p>${rows.length} record${rows.length === 1 ? '' : 's'} · ${html(new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }))}</p></header>
    ${totalsHtml}
    <table><thead><tr><th>#</th>${cols.map((c) => `<th class="${MONEY_KEYS.has(c.key) || c.exportType === 'money' || c.exportType === 'number' ? 'r' : ''}">${html(c.label)}</th>`).join('')}</tr></thead>
    <tbody>${body || `<tr><td colspan="${cols.length + 1}" style="text-align:center;padding:20px;color:#64748b">No records</td></tr>`}</tbody></table>
    <footer>Generated from the admin panel</footer>
  </body></html>`;

  // A hidden iframe avoids pop-up blockers (the rows are fetched before printing)
  const frame = document.createElement('iframe');
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
  document.body.appendChild(frame);
  const prevTitle = document.title;
  frame.onload = () => {
    document.title = docTitle; // some browsers name the saved PDF after the top page
    frame.contentWindow.focus();
    frame.contentWindow.print();
    setTimeout(() => { document.title = prevTitle; frame.remove(); }, 1000);
  };
  frame.srcdoc = doc;
};
