const WATCHILL_FIELDS = [
  "titleMemo",
  "brand",
  "model",
  "refNo",
  "movement",
  "caseSize",
  "thickness",
  "lugToLug",
  "bandWidth",
  "wristSize",
  "weight",
  "notes"
];

export function parseCsvText(text) {
  if (!text || !text.trim()) {
    return [];
  }

  const rows = [];
  let row = [];
  let value = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    const next = text[i + 1];

    if (char === '"') {
      if (inQuotes && next === '"') {
        value += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (char === "," && !inQuotes) {
      row.push(value);
      value = "";
      continue;
    }

    if ((char === "\n" || char === "\r") && !inQuotes) {
      if (char === "\r" && next === "\n") {
        i += 1;
      }

      row.push(value);
      const hasAnyValue = row.some((cell) => String(cell).trim() !== "");
      if (hasAnyValue) {
        rows.push(row);
      }

      row = [];
      value = "";
      continue;
    }

    value += char;
  }

  row.push(value);
  const hasAnyValue = row.some((cell) => String(cell).trim() !== "");
  if (hasAnyValue) {
    rows.push(row);
  }

  return rows;
}

export function buildObjectsFromCsvRows(rows) {
  if (!rows || rows.length === 0) {
    return [];
  }

  const [headerRow, ...dataRows] = rows;
  const headers = headerRow.map((h) => String(h || "").trim());

  return dataRows.map((dataRow, index) => {
    const obj = {};

    headers.forEach((header, colIndex) => {
      obj[header] = dataRow[colIndex] ?? "";
    });

    obj.__rowNumber = index + 2;
    return obj;
  });
}

export function normalizeCsvRecord(record) {
  const normalized = {};

  WATCHILL_FIELDS.forEach((field) => {
    normalized[field] = String(record[field] ?? "").trim();
  });

  return normalized;
}

export async function readCsvFile(file) {
  if (!file) {
    throw new Error("CSVファイルが選択されていません。");
  }

  const text = await file.text();
  const rows = parseCsvText(text);

  if (rows.length === 0) {
    throw new Error("CSVファイルが空です。");
  }

  const objects = buildObjectsFromCsvRows(rows);

  if (objects.length === 0) {
    throw new Error("データ行がありません。");
  }

  return objects;
}

export function validateCsvHeaders(records) {
  if (!records || records.length === 0) {
    return {
      ok: false,
      missingHeaders: WATCHILL_FIELDS
    };
  }

  const first = records[0];
  const availableHeaders = Object.keys(first);
  const missingHeaders = WATCHILL_FIELDS.filter(
    (field) => !availableHeaders.includes(field)
  );

  return {
    ok: true,
    missingHeaders
  };
}
