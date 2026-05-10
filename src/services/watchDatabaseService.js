import { STORAGE_KEYS } from "../utils/constants.js";
import { getValue, setValue } from "./storageService.js";

export async function getDatabaseRecords() {
  return getValue(STORAGE_KEYS.database, []);
}

export async function saveDatabaseRecords(records) {
  await setValue(STORAGE_KEYS.database, records);
}

export async function addRecordsToDatabase(newRecords) {
  const existing = await getDatabaseRecords();

  const merged = [...existing];
  for (const record of newRecords) {
    const key = normalizeKey(record.refNo || record.model || record.titleMemo);
    const duplicateIndex = merged.findIndex(
      (r) => normalizeKey(r.refNo || r.model || r.titleMemo) === key
    );
    if (duplicateIndex >= 0) {
      merged[duplicateIndex] = record;
    } else {
      merged.push(record);
    }
  }

  await saveDatabaseRecords(merged);
  return merged.length;
}

export async function searchDatabase(query) {
  if (!query || !query.trim()) return [];
  const q = normalizeKey(query);
  const records = await getDatabaseRecords();

  const exact = records.find(
    (r) =>
      normalizeKey(r.refNo) === q ||
      normalizeKey(r.model) === q ||
      normalizeKey(r.titleMemo) === q
  );
  if (exact) return [exact];

  return records.filter(
    (r) =>
      normalizeKey(r.refNo).includes(q) ||
      normalizeKey(r.model).includes(q) ||
      normalizeKey(r.titleMemo).includes(q)
  );
}

function normalizeKey(value) {
  return String(value ?? "").trim().toLowerCase().replace(/[\s\-_]+/g, "");
}
