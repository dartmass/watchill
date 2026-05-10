import { STORAGE_KEYS, DEFAULT_DRAFT } from "../utils/constants.js";
import { getValue, setValue } from "./storageService.js";

function generateId() {
  return `draft_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function now() {
  return new Date().toISOString();
}

export async function listDrafts() {
  return await getValue(STORAGE_KEYS.drafts, []);
}

export async function getCurrentDraftId() {
  return await getValue(STORAGE_KEYS.currentDraftId, null);
}

export async function setCurrentDraftId(id) {
  await setValue(STORAGE_KEYS.currentDraftId, id);
}

export async function getCurrentDraft() {
  const drafts = await listDrafts();
  const currentId = await getCurrentDraftId();

  if (!currentId) {
    return { ...DEFAULT_DRAFT };
  }

  return drafts.find((d) => d.id === currentId) || { ...DEFAULT_DRAFT };
}

export async function saveDraft(draftInput) {
  const drafts = await listDrafts();
  const isNew = !draftInput.id;

  const draft = {
    ...DEFAULT_DRAFT,
    ...draftInput,
    id: draftInput.id || generateId(),
    createdAt: draftInput.createdAt || now(),
    updatedAt: now()
  };

  const nextDrafts = isNew
    ? [draft, ...drafts]
    : drafts.map((d) => (d.id === draft.id ? draft : d));

  if (!nextDrafts.find((d) => d.id === draft.id)) {
    nextDrafts.unshift(draft);
  }

  await setValue(STORAGE_KEYS.drafts, nextDrafts);
  await setCurrentDraftId(draft.id);

  return draft;
}

export async function createEmptyDraft() {
  await setCurrentDraftId(null);
  return { ...DEFAULT_DRAFT };
}

export async function deleteDraft(id) {
  const drafts = await listDrafts();
  const nextDrafts = drafts.filter((d) => d.id !== id);
  await setValue(STORAGE_KEYS.drafts, nextDrafts);

  const currentId = await getCurrentDraftId();
  if (currentId === id) {
    await setCurrentDraftId(null);
  }
}

export async function duplicateDraft(id) {
  const drafts = await listDrafts();
  const base = drafts.find((d) => d.id === id);
  if (!base) return null;

  const copy = {
    ...base,
    id: null,
    titleMemo: `${base.titleMemo || "Untitled"} (copy)`,
    createdAt: "",
    updatedAt: ""
  };

  return await saveDraft(copy);
}
