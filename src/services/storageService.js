export async function getValue(key, fallback = null) {
  const result = await chrome.storage.local.get([key]);
  return result[key] ?? fallback;
}

export async function setValue(key, value) {
  await chrome.storage.local.set({ [key]: value });
}

export async function removeValue(key) {
  await chrome.storage.local.remove([key]);
}
