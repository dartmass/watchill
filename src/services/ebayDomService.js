async function getActiveTab() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  return tabs[0];
}

export async function pingActiveEbayPage() {
  const tab = await getActiveTab();
  if (!tab?.id) {
    return { ok: false, error: "No active tab." };
  }

  try {
    const response = await chrome.tabs.sendMessage(tab.id, { type: "PING_EBAY_PAGE" });
    return response || { ok: false, error: "No response from page." };
  } catch (error) {
    return { ok: false, error: error.message };
  }
}

export async function fillActiveEbayFields(fields) {
  const tab = await getActiveTab();
  if (!tab?.id) {
    return { ok: false, error: "No active tab." };
  }

  try {
    const response = await chrome.tabs.sendMessage(tab.id, {
      type: "FILL_FIELDS",
      fields
    });
    return response || { ok: false, error: "No response from page." };
  } catch (error) {
    return { ok: false, error: error.message };
  }
}
