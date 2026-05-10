// src/content/content.js

const FIELD_KEYWORDS = {
  description: [
    "description",
    "item description",
    "seller notes",
    "notes",
    "商品の説明",
    "説明"
  ]
};

const DROPDOWN_FIELD_CONFIG = {
  brand: {
    labelText: "Brand",
    excludeTexts: ["wristwatch", "department"]
  },
  model: {
    labelText: "Model",
    excludeTexts: [
      "features",
      "style",
      "movement",
      "reference number",
      "upc",
      "department",
      "brand",
      "wristwatch"
    ]
  },
  movement: {
    labelText: "Movement",
    excludeTexts: [
      "model",
      "reference number",
      "features",
      "style",
      "upc",
      "department",
      "brand",
      "wristwatch"
    ]
  }
};

const DESCRIPTION_PLACEHOLDER_SNIPPETS = [
  "商品の詳しい説明を書く",
  "aiに下書きを書かせて時間を節約",
  "item description",
  "description"
];

function getDocWindow(elOrDoc = document) {
  if (!elOrDoc) return window;
  if (elOrDoc.defaultView) return elOrDoc.defaultView;
  if (elOrDoc.ownerDocument?.defaultView) return elOrDoc.ownerDocument.defaultView;
  return window;
}

function normalizeText(value) {
  return String(value ?? "").replace(/\s+/g, " ").trim().toLowerCase();
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isVisible(el) {
  if (!el) return false;

  const view = getDocWindow(el);
  const style = view.getComputedStyle(el);

  if (
    style.display === "none" ||
    style.visibility === "hidden" ||
    style.opacity === "0"
  ) {
    return false;
  }

  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

function isEditableElement(el) {
  if (!el) return false;
  if (!isVisible(el)) return false;

  if (el.matches?.('textarea, [contenteditable="true"], [role="textbox"]')) {
    return true;
  }

  if (el.getAttribute?.("aria-multiline") === "true") {
    return true;
  }

  return false;
}

function getTextNodeRectsByExactText(targetText) {
  const target = normalizeText(targetText);
  const walker = document.createTreeWalker(
    document.body,
    NodeFilter.SHOW_TEXT,
    {
      acceptNode(node) {
        const text = normalizeText(node.nodeValue);
        if (!text || text !== target) return NodeFilter.FILTER_REJECT;

        const parent = node.parentElement;
        if (!parent || !isVisible(parent)) return NodeFilter.FILTER_REJECT;

        return NodeFilter.FILTER_ACCEPT;
      }
    }
  );

  const results = [];

  while (walker.nextNode()) {
    const node = walker.currentNode;
    const range = document.createRange();
    range.selectNodeContents(node);

    const rects = Array.from(range.getClientRects()).filter(
      (r) => r.width > 0 && r.height > 0
    );

    rects.forEach((rect) => {
      results.push({
        node,
        rect,
        text: node.nodeValue
      });
    });
  }

  return results;
}

function getTextNodeRectsByTexts(texts) {
  return texts.flatMap((text) => getTextNodeRectsByExactText(text));
}

function getDropdownCandidates() {
  return Array.from(
    document.querySelectorAll(`
      button,
      [role="button"],
      [role="combobox"],
      [aria-haspopup="listbox"],
      [aria-expanded]
    `)
  ).filter(isVisible);
}

function findDropdownTriggerByLabel(labelText, excludeTexts = []) {
  const labelRects = getTextNodeRectsByExactText(labelText);
  const candidates = getDropdownCandidates();

  let best = null;

  for (const labelRef of labelRects) {
    const labelRect = labelRef.rect;
    const labelCenterY = labelRect.top + labelRect.height / 2;

    for (const el of candidates) {
      const r = el.getBoundingClientRect();
      const controlCenterY = r.top + r.height / 2;

      const dy = Math.abs(controlCenterY - labelCenterY);
      const dx = r.left - labelRect.right;

      if (dx < 20) continue;
      if (dy > 35) continue;

      let score = dy + dx / 60;

      const text = normalizeText(el.textContent);
      excludeTexts.forEach((badText) => {
        if (text.includes(normalizeText(badText))) {
          score += 100;
        }
      });

      if (!best || score < best.score) {
        best = {
          el,
          score,
          rect: {
            top: r.top,
            left: r.left,
            width: r.width,
            height: r.height
          },
          text: el.textContent?.trim() || ""
        };
      }
    }
  }

  console.log(`[Watchill] ${labelText} trigger best:`, best);
  window[`__watchill_${labelText.toLowerCase().replace(/\s+/g, "_")}Trigger`] = best;
  return best?.el || null;
}

function getTriggerCurrentText(trigger) {
  if (!trigger) return "";
  const text = normalizeText(trigger.textContent);
  return text.replace(/▾|▼|v/g, "").trim();
}

function isTriggerSelected(trigger, value) {
  return getTriggerCurrentText(trigger).includes(normalizeText(value));
}

function getElementTextHints(el) {
  const hints = [];

  const attrs = [
    "aria-label",
    "name",
    "id",
    "placeholder",
    "data-testid",
    "data-test-id",
    "data-field",
    "title"
  ];

  attrs.forEach((attr) => {
    const v = el.getAttribute?.(attr);
    if (v) hints.push(v);
  });

  return normalizeText(hints.join(" | "));
}

function getCandidateControls(root = document) {
  return Array.from(
    root.querySelectorAll(
      'input, textarea, [contenteditable="true"], [role="textbox"], [role="combobox"]'
    )
  ).filter((el) => isVisible(el));
}

function scoreElementForField(el, fieldName) {
  const keywords = FIELD_KEYWORDS[fieldName] || [];
  const hintText = getElementTextHints(el);

  let score = 0;

  keywords.forEach((keyword) => {
    if (hintText.includes(keyword)) {
      score += 10;
    }
  });

  const tagName = el.tagName?.toLowerCase();
  const type = normalizeText(el.getAttribute?.("type") || "");

  if (fieldName === "description") {
    if (tagName === "textarea") score += 20;
    if (el.isContentEditable) score += 20;
    if (el.getAttribute("role") === "textbox") score += 12;

    const rect = el.getBoundingClientRect();
    const area = rect.width * rect.height;
    if (area > 80000) score += 15;
    else if (area > 30000) score += 8;
  } else {
    if (tagName === "input") score += 8;
    if (type === "text" || type === "search" || type === "") score += 5;
    if (el.getAttribute("role") === "combobox") score += 8;
  }

  return score;
}

function getDescriptionContainerCandidates() {
  const selectors = [
    "textarea",
    '[contenteditable="true"]',
    '[role="textbox"]',
    '[aria-multiline="true"]',
    'div[aria-label]',
    'div[class*="editor"]',
    'div[class*="Editor"]',
    'div[class*="DraftEditor"]',
    'div[class*="ProseMirror"]',
    'div[class*="ql-editor"]',
    'div[class*="rich"]',
    "iframe"
  ].join(",");

  return Array.from(document.querySelectorAll(selectors))
    .filter(isVisible)
    .filter((el) => {
      const tagName = el.tagName?.toLowerCase();
      const rect = el.getBoundingClientRect();
      const area = rect.width * rect.height;
      const height = rect.height;

      if (tagName === "input") return false;
      if (height < 100 && area < 18000) return false;

      return true;
    });
}

function findDescriptionContainerByPlaceholder() {
  const candidates = getDescriptionContainerCandidates();

  const direct = candidates.find((el) => {
    if (el.tagName?.toLowerCase() === "iframe") return true;

    const text = normalizeText(
      [
        el.getAttribute?.("placeholder"),
        el.getAttribute?.("aria-label"),
        el.getAttribute?.("title"),
        el.textContent
      ]
        .filter(Boolean)
        .join(" ")
    );

    return DESCRIPTION_PLACEHOLDER_SNIPPETS.some((snippet) =>
      text.includes(normalizeText(snippet))
    );
  });

  console.log("[Watchill] description placeholder candidate:", direct);
  window.__watchill_descriptionPlaceholder = direct || null;
  return direct || null;
}

function findDescriptionContainerByGeometry() {
  const labelRects = getTextNodeRectsByTexts([
    "説明",
    "Description",
    "Item description",
    "商品の説明"
  ]);

  const candidates = getDescriptionContainerCandidates();
  let best = null;

  for (const labelRef of labelRects) {
    const labelRect = labelRef.rect;

    for (const el of candidates) {
      const r = el.getBoundingClientRect();
      const dx = Math.abs(r.left - labelRect.left);
      const dy = r.top - labelRect.bottom;
      const area = r.width * r.height;

      if (dy < -30) continue;
      if (dy > 700) continue;

      let score = dy + dx / 10;

      if (el.tagName?.toLowerCase() === "textarea") score -= 12;
      if (el.isContentEditable) score -= 10;
      if (el.getAttribute("role") === "textbox") score -= 8;
      if (el.getAttribute("aria-multiline") === "true") score -= 6;
      if (el.tagName?.toLowerCase() === "iframe") score -= 20;

      if (area > 100000) score -= 20;
      else if (area > 50000) score -= 12;
      else if (area > 25000) score -= 6;

      const hints = getElementTextHints(el);
      if (hints.includes("description")) score -= 10;
      if (hints.includes("説明")) score -= 10;

      if (!best || score < best.score) {
        best = {
          el,
          score,
          rect: {
            top: r.top,
            left: r.left,
            width: r.width,
            height: r.height
          },
          hint: getElementTextHints(el)
        };
      }
    }
  }

  console.log("[Watchill] description geometry best:", best);
  window.__watchill_descriptionBest = best;
  return best?.el || null;
}

function findDescriptionContainer() {
  const byPlaceholder = findDescriptionContainerByPlaceholder();
  if (byPlaceholder) return byPlaceholder;

  const byGeometry = findDescriptionContainerByGeometry();
  if (byGeometry) return byGeometry;

  return null;
}

function getDescriptionTargetFromIframe(iframeEl) {
  try {
    const iframeDoc = iframeEl.contentDocument;
    if (!iframeDoc) return null;

    const candidates = Array.from(
      iframeDoc.querySelectorAll(`
        div.se-rte-editor__rich[contenteditable="true"][role="textbox"],
        [contenteditable="true"][role="textbox"][aria-label="説明"],
        [contenteditable="true"][role="textbox"],
        [contenteditable="true"],
        [role="textbox"][aria-multiline="true"],
        textarea
      `)
    ).filter(isVisible);

    const best =
      candidates.find((el) => normalizeText(el.getAttribute("aria-label")).includes("説明")) ||
      candidates.find((el) => normalizeText(el.className).includes("se-rte-editor__rich")) ||
      candidates[0] ||
      null;

    console.log("[Watchill] description iframe target:", best);
    window.__watchill_descriptionIframeTarget = best || null;
    return best;
  } catch (error) {
    console.warn("[Watchill] iframe access failed:", error);
    return null;
  }
}

function getDescriptionEditableTarget(container) {
  if (!container) return null;

  if (container.tagName?.toLowerCase() === "iframe") {
    return getDescriptionTargetFromIframe(container);
  }

  if (isEditableElement(container)) {
    return container;
  }

  const descendant = container.querySelector?.(
    'textarea, [contenteditable="true"], [role="textbox"], [aria-multiline="true"]'
  );
  if (descendant && isVisible(descendant)) {
    return descendant;
  }

  return null;
}

function findBestFieldElement(fieldName) {
  if (fieldName === "description") {
    return null;
  }

  const candidates = getCandidateControls()
    .map((el) => ({
      el,
      score: scoreElementForField(el, fieldName),
      hint: getElementTextHints(el)
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  console.log(`[Watchill] ${fieldName} candidates:`, candidates.slice(0, 10));
  return candidates[0]?.el || null;
}

function setNativeInputValue(el, value) {
  const proto = Object.getPrototypeOf(el);
  const descriptor = Object.getOwnPropertyDescriptor(proto, "value");

  if (descriptor?.set) {
    descriptor.set.call(el, value);
  } else {
    el.value = value;
  }
}

function dispatchInputEvents(el) {
  const view = getDocWindow(el);
  const EventCtor = view.Event;
  const InputEventCtor = view.InputEvent || view.Event;
  const KeyboardEventCtor = view.KeyboardEvent;

  el.dispatchEvent(new EventCtor("focus", { bubbles: true }));
  el.dispatchEvent(new InputEventCtor("input", { bubbles: true, data: null }));
  el.dispatchEvent(new EventCtor("change", { bubbles: true }));
  el.dispatchEvent(new KeyboardEventCtor("keyup", { bubbles: true, key: "Enter" }));
  el.dispatchEvent(new EventCtor("blur", { bubbles: true }));
}

function escapeHtmlForRichText(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function buildRichTextHtmlFromPlainText(text) {
  const normalized = String(text ?? "").replace(/\r\n/g, "\n");
  const lines = normalized.split("\n");

  return lines
    .map((line) => {
      if (line.trim() === "") {
        return "<div><br></div>";
      }
      return `<div>${escapeHtmlForRichText(line)}</div>`;
    })
    .join("");
}

function setRichTextValue(el, value) {
  if (!el) return false;

  try {
    el.focus({ preventScroll: true });
  } catch {
    el.focus();
  }

  const html = buildRichTextHtmlFromPlainText(value);
  el.innerHTML = html;
  dispatchInputEvents(el);
  return true;
}

function setElementValue(el, value) {
  if (!el) return false;

  try {
    el.focus({ preventScroll: true });
  } catch {
    el.focus();
  }

  if (el.isContentEditable) {
    return setRichTextValue(el, value);
  }

  const tagName = el.tagName?.toLowerCase();

  if (tagName === "textarea" || tagName === "input") {
    setNativeInputValue(el, value);
    dispatchInputEvents(el);
    return true;
  }

  const role = el.getAttribute("role");
  if (role === "textbox" || role === "combobox" || el.getAttribute("aria-multiline") === "true") {
    if ("value" in el && tagName !== "div") {
      el.value = value;
      dispatchInputEvents(el);
      return true;
    }

    return setRichTextValue(el, value);
  }

  return false;
}

function findVisibleSearchInput() {
  const candidates = Array.from(
    document.querySelectorAll(`
      input,
      textarea,
      [role="textbox"],
      [contenteditable="true"]
    `)
  ).filter(isVisible);

  const exact = candidates.find((el) => {
    const text = normalizeText(
      [
        el.getAttribute?.("placeholder"),
        el.getAttribute?.("aria-label"),
        el.getAttribute?.("name"),
        el.textContent
      ]
        .filter(Boolean)
        .join(" ")
    );

    return text.includes("検索もしくは自分で入力") || text.includes("search");
  });

  if (exact) return exact;

  return candidates[0] || null;
}

function typeIntoElement(el, value) {
  if (!el) return false;

  try {
    el.focus({ preventScroll: true });
  } catch {
    el.focus();
  }

  if (el.isContentEditable) {
    el.textContent = value;
    dispatchInputEvents(el);
    return true;
  }

  const tagName = el.tagName?.toLowerCase();
  if (tagName === "input" || tagName === "textarea") {
    setNativeInputValue(el, value);
    dispatchInputEvents(el);
    return true;
  }

  const role = el.getAttribute("role");
  if (role === "textbox" || el.getAttribute("aria-multiline") === "true") {
    if ("value" in el) {
      el.value = value;
    } else {
      el.textContent = value;
    }
    dispatchInputEvents(el);
    return true;
  }

  return false;
}

function clearElementValue(el) {
  if (!el) return false;

  try {
    el.focus({ preventScroll: true });
  } catch {
    el.focus();
  }

  if (el.isContentEditable) {
    el.innerHTML = "";
    dispatchInputEvents(el);
    return true;
  }

  const tagName = el.tagName?.toLowerCase();
  if (tagName === "input" || tagName === "textarea") {
    setNativeInputValue(el, "");
    dispatchInputEvents(el);
    return true;
  }

  const role = el.getAttribute("role");
  if (role === "textbox" || el.getAttribute("aria-multiline") === "true") {
    if ("value" in el) {
      el.value = "";
    } else {
      el.innerHTML = "";
    }
    dispatchInputEvents(el);
    return true;
  }

  return false;
}

function findVisibleOptionByText(value) {
  const target = normalizeText(value);

  const candidates = Array.from(
    document.querySelectorAll(`
      [role="option"],
      li,
      button,
      div,
      span
    `)
  ).filter(isVisible);

  const exact = candidates.find((el) => normalizeText(el.textContent) === target);
  if (exact) return exact;

  const partial = candidates.find((el) => normalizeText(el.textContent).includes(target));
  if (partial) return partial;

  return null;
}

function getClickableOptionTarget(optionEl) {
  if (!optionEl) return null;

  const clickable = optionEl.closest(
    [
      '[role="option"]',
      "li",
      "button",
      '[role="button"]'
    ].join(",")
  );

  return clickable || optionEl;
}

function clickElementRobust(el) {
  if (!el) return false;

  const rect = el.getBoundingClientRect();
  const clientX = rect.left + Math.min(rect.width / 2, Math.max(8, rect.width - 8));
  const clientY = rect.top + rect.height / 2;
  const view = getDocWindow(el);
  const MouseEventCtor = view.MouseEvent;

  try {
    el.focus?.({ preventScroll: true });
  } catch {
    el.focus?.();
  }

  const events = [
    new MouseEventCtor("mouseover", { bubbles: true, cancelable: true, clientX, clientY }),
    new MouseEventCtor("mousemove", { bubbles: true, cancelable: true, clientX, clientY }),
    new MouseEventCtor("mousedown", { bubbles: true, cancelable: true, clientX, clientY }),
    new MouseEventCtor("mouseup", { bubbles: true, cancelable: true, clientX, clientY }),
    new MouseEventCtor("click", { bubbles: true, cancelable: true, clientX, clientY })
  ];

  events.forEach((event) => el.dispatchEvent(event));
  return true;
}

function pressEnterRobust(el) {
  if (!el) return false;

  const view = getDocWindow(el);
  const KeyboardEventCtor = view.KeyboardEvent;

  try {
    el.focus?.({ preventScroll: true });
  } catch {
    el.focus?.();
  }

  el.dispatchEvent(
    new KeyboardEventCtor("keydown", { bubbles: true, key: "Enter", code: "Enter" })
  );
  el.dispatchEvent(
    new KeyboardEventCtor("keypress", { bubbles: true, key: "Enter", code: "Enter" })
  );
  el.dispatchEvent(
    new KeyboardEventCtor("keyup", { bubbles: true, key: "Enter", code: "Enter" })
  );

  return true;
}

function hasDropdownOpened() {
  const searchInput = findVisibleSearchInput();
  const optionCandidates = Array.from(
    document.querySelectorAll('[role="option"], li, button, div, span')
  ).filter(isVisible);

  return Boolean(searchInput) || optionCandidates.length > 0;
}

async function openDropdown(trigger) {
  if (!trigger) return false;

  for (let i = 0; i < 3; i += 1) {
    trigger.click();
    await sleep(300);

    if (hasDropdownOpened()) {
      return true;
    }
  }

  return false;
}

async function fillDropdownField(fieldName, value) {
  const config = DROPDOWN_FIELD_CONFIG[fieldName];
  const trigger = findDropdownTriggerByLabel(config.labelText, config.excludeTexts);

  if (!trigger) {
    return {
      ok: false,
      reason: `${fieldName}_trigger_not_found`
    };
  }

  const currentText = getTriggerCurrentText(trigger);
  if (currentText === normalizeText(value)) {
    return {
      ok: true,
      reason: "already_selected",
      triggerText: trigger.textContent?.trim() || ""
    };
  }

  const opened = await openDropdown(trigger);
  if (!opened) {
    return {
      ok: false,
      reason: `${fieldName}_dropdown_not_opened`
    };
  }

  const searchInput = findVisibleSearchInput();

  if (searchInput) {
    clearElementValue(searchInput);
    await sleep(150);

    const typed = typeIntoElement(searchInput, value);
    if (!typed) {
      return {
        ok: false,
        reason: `${fieldName}_search_input_not_usable`
      };
    }

    await sleep(700);
  }

  let option = findVisibleOptionByText(value);

  if (option) {
    const clickTarget = getClickableOptionTarget(option);
    clickElementRobust(clickTarget);
    await sleep(250);

    if (isTriggerSelected(trigger, value)) {
      return {
        ok: true,
        reason: "selected_by_click",
        triggerText: trigger.textContent?.trim() || "",
        optionText: option.textContent?.trim() || "",
        usedSearchInput: Boolean(searchInput)
      };
    }

    pressEnterRobust(clickTarget);
    await sleep(250);

    if (isTriggerSelected(trigger, value)) {
      return {
        ok: true,
        reason: "selected_by_click_enter",
        triggerText: trigger.textContent?.trim() || "",
        optionText: option.textContent?.trim() || "",
        usedSearchInput: Boolean(searchInput)
      };
    }
  }

  if (searchInput) {
    const view = getDocWindow(searchInput);
    const KeyboardEventCtor = view.KeyboardEvent;

    searchInput.dispatchEvent(
      new KeyboardEventCtor("keydown", { bubbles: true, key: "ArrowDown" })
    );
    searchInput.dispatchEvent(
      new KeyboardEventCtor("keyup", { bubbles: true, key: "ArrowDown" })
    );
    await sleep(150);

    searchInput.dispatchEvent(
      new KeyboardEventCtor("keydown", { bubbles: true, key: "Enter" })
    );
    searchInput.dispatchEvent(
      new KeyboardEventCtor("keyup", { bubbles: true, key: "Enter" })
    );
    await sleep(450);

    if (isTriggerSelected(trigger, value)) {
      return {
        ok: true,
        reason: "selected_by_keyboard",
        triggerText: trigger.textContent?.trim() || "",
        usedSearchInput: Boolean(searchInput)
      };
    }
  }

  pressEnterRobust(trigger);
  await sleep(250);

  if (isTriggerSelected(trigger, value)) {
    return {
      ok: true,
      reason: "selected_by_trigger_enter",
      triggerText: trigger.textContent?.trim() || "",
      optionText: option?.textContent?.trim() || "",
      usedSearchInput: Boolean(searchInput)
    };
  }

  return {
    ok: false,
    reason: `${fieldName}_click_not_applied`,
    triggerText: trigger.textContent?.trim() || "",
    optionText: option?.textContent?.trim() || "",
    usedSearchInput: Boolean(searchInput)
  };
}

async function fillRefNoField(value) {
  const config = DROPDOWN_FIELD_CONFIG_REFNO;
  const trigger = findDropdownTriggerByLabel(config.labelText, config.excludeTexts);

  if (!trigger) {
    return { ok: false, reason: "refNo_trigger_not_found" };
  }

  const opened = await openDropdown(trigger);
  if (!opened) {
    return { ok: false, reason: "refNo_dropdown_not_opened" };
  }

  await sleep(200);

  // 「消去」ボタンで既存の選択をクリア
  const clearBtn = Array.from(document.querySelectorAll("button, span, div"))
    .find((el) => isVisible(el) && normalizeText(el.textContent) === "消去");
  if (clearBtn) {
    clickElementRobust(clearBtn);
    await sleep(300);
  }

  const searchInput = findVisibleSearchInput();
  if (searchInput) {
    clearElementValue(searchInput);
    await sleep(100);
    typeIntoElement(searchInput, value);
    await sleep(700);
  }

  const option = findVisibleOptionByText(value);
  if (option) {
    const clickTarget = getClickableOptionTarget(option);
    clickElementRobust(clickTarget);
    await sleep(300);

    if (isTriggerSelected(trigger, value)) {
      return { ok: true, reason: "selected_by_click", triggerText: trigger.textContent?.trim() };
    }
  }

  // 検索欄でEnterを押して確定
  if (searchInput) {
    pressEnterRobust(searchInput);
    await sleep(300);
  }

  // ドロップダウン外をクリックして閉じる
  document.body.click();
  await sleep(200);

  return { ok: true, reason: "filled_by_search" };
}

const DROPDOWN_FIELD_CONFIG_REFNO = {
  labelText: "Reference Number",
  excludeTexts: ["movement", "model", "features", "style", "upc", "department", "brand", "wristwatch", "customized"]
};

async function fillDescriptionField(value) {
  const container = findDescriptionContainer();
  if (!container) {
    return {
      ok: false,
      reason: "field_not_found"
    };
  }

  const target = getDescriptionEditableTarget(container);
  if (!target) {
    return {
      ok: false,
      reason: "description_target_not_activated"
    };
  }

  const ok = setElementValue(target, value);

  return {
    ok,
    reason: ok ? "filled" : "not_applied",
    tagName: target.tagName,
    type: target.getAttribute?.("type") || "",
    hint: getElementTextHints(target)
  };
}

async function fillFields(fields = {}) {
  const results = {};

  for (const [fieldName, value] of Object.entries(fields)) {
    if (!value) {
      results[fieldName] = {
        ok: false,
        reason: "empty_value"
      };
      continue;
    }

    if (
      fieldName === "brand" ||
      fieldName === "model" ||
      fieldName === "movement"
    ) {
      results[fieldName] = await fillDropdownField(fieldName, value);
      continue;
    }

    if (fieldName === "refNo") {
      results[fieldName] = await fillRefNoField(value);
      continue;
    }

    if (fieldName === "description") {
      results[fieldName] = await fillDescriptionField(value);
      continue;
    }

    const el = findBestFieldElement(fieldName);

    if (!el) {
      results[fieldName] = {
        ok: false,
        reason: "field_not_found"
      };
      continue;
    }

    const ok = setElementValue(el, value);

    results[fieldName] = {
      ok,
      reason: ok ? "filled" : "not_applied",
      tagName: el.tagName,
      type: el.getAttribute?.("type") || "",
      hint: getElementTextHints(el)
    };
  }

  console.log("[Watchill] fill results:", results);
  return results;
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "PING_EBAY_PAGE") {
    sendResponse({
      ok: true,
      url: location.href,
      title: document.title
    });
    return true;
  }

  if (message?.type === "FILL_FIELDS") {
    (async () => {
      try {
        const result = await fillFields(message.fields || {});
        sendResponse({ ok: true, result });
      } catch (error) {
        console.error("[Watchill] FILL_FIELDS error:", error);
        sendResponse({
          ok: false,
          error: error.message
        });
      }
    })();
    return true;
  }
});