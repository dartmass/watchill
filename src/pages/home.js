// src/pages/home.js

import { getCurrentDraft, saveDraft, createEmptyDraft } from "../services/draftService.js";
import { getFirstTemplate } from "../services/templateService.js";
import { buildSizeLines, applyTemplate } from "../services/textBuilderService.js";
import { fillActiveEbayFields } from "../services/ebayDomService.js";
import { searchDatabase } from "../services/watchDatabaseService.js";

function getFormValues(root, currentDraft) {
  return {
    ...currentDraft,
    titleMemo: root.querySelector("#titleMemo").value.trim(),
    brand: root.querySelector("#brand").value.trim(),
    model: root.querySelector("#model").value.trim(),
    refNo: root.querySelector("#refNo").value.trim(),
    movement: root.querySelector("#movement").value.trim(),
    notes: root.querySelector("#notes").value.trim(),
    caseSize: root.querySelector("#caseSize").value.trim(),
    thickness: root.querySelector("#thickness").value.trim(),
    lugToLug: root.querySelector("#lugToLug").value.trim(),
    bandWidth: root.querySelector("#bandWidth").value.trim(),
    wristSize: root.querySelector("#wristSize").value.trim(),
    weight: root.querySelector("#weight").value.trim()
  };
}

function buildDropdownStatusMessage(fieldLabel, fieldResult) {
  if (!fieldResult) {
    return `${fieldLabel}入力結果が取得できませんでした。`;
  }

  if (!fieldResult.ok) {
    return `${fieldLabel}入力失敗: ${fieldResult.reason || "unknown reason"}`;
  }

  const reason = fieldResult.reason || "success";

  if (reason === "already_selected") {
    return `${fieldLabel}入力OK: すでに ${fieldResult.triggerText || ""} が選択済み`;
  }

  if (reason === "selected_by_click") {
    return `${fieldLabel}入力成功: ${fieldResult.optionText || fieldResult.triggerText || ""}`;
  }

  if (reason === "selected_by_click_enter") {
    return `${fieldLabel}入力成功: ${fieldResult.optionText || fieldResult.triggerText || ""}`;
  }

  if (reason === "selected_by_keyboard") {
    return `${fieldLabel}入力成功: ${fieldResult.triggerText || ""}`;
  }

  if (reason === "selected_by_trigger_enter") {
    return `${fieldLabel}入力成功: ${fieldResult.triggerText || fieldResult.optionText || ""}`;
  }

  return `${fieldLabel}入力成功: ${fieldResult.triggerText || fieldResult.optionText || "OK"}`;
}

function buildDescriptionStatusMessage(descriptionResult) {
  if (!descriptionResult) {
    return "Description入力結果が取得できませんでした。";
  }

  if (!descriptionResult.ok) {
    return `Description入力失敗: ${descriptionResult.reason || "unknown reason"}`;
  }

  return `Description入力成功`;
}

function buildFillStatusMessages(resultMap, draft, descriptionText) {
  const errors = [];

  if (draft.brand && !resultMap?.brand?.ok) {
    errors.push(`Brand: ${resultMap?.brand?.reason || "失敗"}`);
  }
  if (draft.model && !resultMap?.model?.ok) {
    errors.push(`Model: ${resultMap?.model?.reason || "失敗"}`);
  }
  if (draft.refNo && !resultMap?.refNo?.ok) {
    errors.push(`Ref No: ${resultMap?.refNo?.reason || "失敗"}`);
  }
  if (draft.movement && !resultMap?.movement?.ok) {
    errors.push(`Movement: ${resultMap?.movement?.reason || "失敗"}`);
  }
  if (descriptionText && !resultMap?.description?.ok) {
    errors.push(`Description: ${resultMap?.description?.reason || "失敗"}`);
  }

  if (errors.length === 0) return "入力完了";
  return "一部失敗:\n" + errors.join("\n");
}

export async function renderHomePage(root, { setStatus, navigate }) {
  const currentDraft = await getCurrentDraft();

  root.innerHTML = `
    <div class="card">
      <h2>型番検索</h2>
      <div class="field" style="display:flex; gap:8px;">
        <input id="searchQuery" placeholder="例: SARB033 / SNK809" style="flex:1;" />
        <button id="searchBtn">検索</button>
      </div>
      <div id="searchResult" class="muted" style="margin-top:6px;"></div>
    </div>

    <div class="card">
      <h2>商品入力</h2>

      <div class="field">
        <label>商品名メモ</label>
        <input id="titleMemo" value="${escapeHtml(currentDraft.titleMemo || "")}" />
      </div>

      <div class="field">
        <label>Brand</label>
        <input id="brand" value="${escapeHtml(currentDraft.brand || "")}" />
      </div>

      <div class="field">
        <label>Model</label>
        <input id="model" value="${escapeHtml(currentDraft.model || "")}" />
      </div>

      <div class="field">
        <label>Ref / Case No</label>
        <input id="refNo" value="${escapeHtml(currentDraft.refNo || "")}" />
      </div>

      <div class="field">
        <label>Movement</label>
        <input id="movement" value="${escapeHtml(currentDraft.movement || "")}" />
      </div>

      <div class="field">
        <label>Notes</label>
        <textarea id="notes" rows="3">${escapeHtml(currentDraft.notes || "")}</textarea>
      </div>
    </div>

    <div class="card">
      <h2>サイズ</h2>

      <div class="field"><label>Case size (mm)</label><input id="caseSize" value="${escapeHtml(currentDraft.caseSize || "")}" /></div>
      <div class="field"><label>Thickness (mm)</label><input id="thickness" value="${escapeHtml(currentDraft.thickness || "")}" /></div>
      <div class="field"><label>Lug to lug (mm)</label><input id="lugToLug" value="${escapeHtml(currentDraft.lugToLug || "")}" /></div>
      <div class="field"><label>Band width (mm)</label><input id="bandWidth" value="${escapeHtml(currentDraft.bandWidth || "")}" /></div>
      <div class="field"><label>Wrist size (cm)</label><input id="wristSize" value="${escapeHtml(currentDraft.wristSize || "")}" /></div>
      <div class="field"><label>Weight (g)</label><input id="weight" value="${escapeHtml(currentDraft.weight || "")}" /></div>

      <div class="actions">
        <button id="saveBtn">保存</button>
        <button id="newBtn">新規作成</button>
        <button id="sizeBtn">サイズ文を作成</button>
        <button id="csvBtn">CSV読み込み</button>
      </div>
    </div>

    <div class="card">
      <h2>出力</h2>
      <div id="resultBox" class="result-box">ここに生成結果が表示されます。</div>
      <div class="actions" style="margin-top: 10px;">
        <button id="copyBtn">コピー</button>
      </div>
    </div>

    <button id="fillBtn" class="fab">eBay欄へ入力</button>
  `;

  const resultBox = root.querySelector("#resultBox");
  const searchResultEl = root.querySelector("#searchResult");

  function applyRecordToForm(record) {
    const fields = ["titleMemo", "brand", "model", "refNo", "movement", "notes",
                    "caseSize", "thickness", "lugToLug", "bandWidth", "wristSize", "weight"];
    for (const field of fields) {
      const el = root.querySelector(`#${field}`);
      if (el && record[field]) el.value = record[field];
    }
  }

  root.querySelector("#searchBtn").addEventListener("click", async () => {
    const query = root.querySelector("#searchQuery").value.trim();
    if (!query) {
      searchResultEl.textContent = "型番またはモデル名を入力してください。";
      return;
    }

    const results = await searchDatabase(query);

    if (results.length === 0) {
      searchResultEl.textContent = `「${query}」はデータベースに見つかりませんでした。`;
      return;
    }

    applyRecordToForm(results[0]);
    const label = results[0].titleMemo || results[0].model || results[0].refNo;
    searchResultEl.textContent = `「${label}」を反映しました。`;
    setStatus(`${label} のスペックを入力しました。`);
  });

  root.querySelector("#searchQuery").addEventListener("keydown", (e) => {
    if (e.key === "Enter") root.querySelector("#searchBtn").click();
  });

  root.querySelector("#saveBtn").addEventListener("click", async () => {
    const draft = getFormValues(root, currentDraft);
    const saved = await saveDraft(draft);
    setStatus(`保存しました: ${saved.titleMemo || saved.model || saved.id}`);
  });

  root.querySelector("#newBtn").addEventListener("click", async () => {
    await createEmptyDraft();
    setStatus("新規作成モードにしました。");
    await renderHomePage(root, { setStatus, navigate });
  });

  root.querySelector("#sizeBtn").addEventListener("click", async () => {
    const draft = getFormValues(root, currentDraft);
    const lines = buildSizeLines(draft);
    const template = await getFirstTemplate();
    const fullText = applyTemplate(template.descriptionTemplate, draft);

    resultBox.textContent = [
      "=== サイズ文 ===",
      lines.join("\n"),
      "",
      "=== テンプレ適用結果 ===",
      fullText
    ].join("\n");

    setStatus("サイズ文を生成しました。");
  });

  root.querySelector("#copyBtn").addEventListener("click", async () => {
    await navigator.clipboard.writeText(resultBox.textContent);
    setStatus("コピーしました。");
  });

  root.querySelector("#fillBtn").addEventListener("click", async () => {
    const draft = getFormValues(root, currentDraft);
    const template = await getFirstTemplate();
    const descriptionText = applyTemplate(template.descriptionTemplate, draft).trim();

    const response = await fillActiveEbayFields({
      brand: draft.brand,
      model: draft.model,
      refNo: draft.refNo,
      movement: draft.movement,
      description: descriptionText
    });

    if (!response?.ok) {
      setStatus(`入力失敗: ${response?.error || "unknown error"}`);
      return;
    }

    const message = buildFillStatusMessages(
      response?.result,
      draft,
      descriptionText
    );

    setStatus(message || "入力結果は取得できました。");
  });

  root.querySelector("#csvBtn").addEventListener("click", () => {
    navigate("csvImport");
  });
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}