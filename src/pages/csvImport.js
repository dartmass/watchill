import { readCsvFile, normalizeCsvRecord, validateCsvHeaders } from "../services/csvService.js";
import { saveDraft } from "../services/draftService.js";
import { addRecordsToDatabase } from "../services/watchDatabaseService.js";

export async function renderCsvImportPage(root, { setStatus, navigate }) {
  let records = [];
  let selectedIndex = -1;

  root.innerHTML = `
    <div class="card">
      <h2>CSV読み込み</h2>

      <div class="field">
        <label>CSVファイル</label>
        <input id="csvFileInput" type="file" accept=".csv,text/csv" />
      </div>

      <div class="actions">
        <button id="readCsvBtn">読み込む</button>
        <button id="backHomeBtn">ホームに戻る</button>
      </div>

      <p class="muted" style="margin-top: 10px;">
        推奨ヘッダー:
        titleMemo, brand, model, refNo, movement, caseSize, thickness, lugToLug, bandWidth, wristSize, weight, notes
      </p>
    </div>

    <div class="card">
      <h2>読み込み結果</h2>
      <div id="csvSummary" class="muted">まだ読み込んでいません。</div>
      <div id="csvList" class="list" style="margin-top: 12px;"></div>
      <div class="actions" style="margin-top: 12px;">
        <button id="applyRowBtn" disabled>選択した行を下書きに反映</button>
      </div>
    </div>
  `;

  const fileInput = root.querySelector("#csvFileInput");
  const readBtn = root.querySelector("#readCsvBtn");
  const backBtn = root.querySelector("#backHomeBtn");
  const summaryEl = root.querySelector("#csvSummary");
  const listEl = root.querySelector("#csvList");
  const applyBtn = root.querySelector("#applyRowBtn");

  function renderList() {
    if (records.length === 0) {
      listEl.innerHTML = `<p class="muted">表示するデータがありません。</p>`;
      applyBtn.disabled = true;
      return;
    }

    listEl.innerHTML = records
      .map((record, index) => {
        const title = record.titleMemo || record.model || `Row ${record.__rowNumber}`;
        const meta = [record.brand, record.model, record.refNo].filter(Boolean).join(" / ");

        return `
          <div class="list-item">
            <h3>${escapeHtml(title)}</h3>
            <p>${escapeHtml(meta || "情報なし")}</p>
            <button class="select-row-btn" data-index="${index}">
              ${selectedIndex === index ? "選択中" : "この行を選ぶ"}
            </button>
          </div>
        `;
      })
      .join("");

    listEl.querySelectorAll(".select-row-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedIndex = Number(btn.dataset.index);
        applyBtn.disabled = false;
        renderList();
      });
    });
  }

  readBtn.addEventListener("click", async () => {
    try {
      const file = fileInput.files?.[0];
      records = await readCsvFile(file);

      const headerCheck = validateCsvHeaders(records);
      const missingHeaders = headerCheck.missingHeaders;

      selectedIndex = -1;
      applyBtn.disabled = true;

      const normalized = records.map(normalizeCsvRecord);
      const totalSaved = await addRecordsToDatabase(normalized);

      summaryEl.textContent = `${records.length}件読み込みました（データベース合計: ${totalSaved}件）。${
        missingHeaders.length > 0
          ? `不足ヘッダー: ${missingHeaders.join(", ")}`
          : "必要ヘッダーは揃っています。"
      }`;

      renderList();
      setStatus(`${records.length}件をデータベースに保存しました。`);
    } catch (error) {
      records = [];
      selectedIndex = -1;
      summaryEl.textContent = error.message;
      renderList();
      setStatus(`CSV読み込み失敗: ${error.message}`);
    }
  });

  applyBtn.addEventListener("click", async () => {
    if (selectedIndex < 0 || !records[selectedIndex]) {
      setStatus("先に行を選択してください。");
      return;
    }

    const normalized = normalizeCsvRecord(records[selectedIndex]);
    const saved = await saveDraft(normalized);

    setStatus(`下書きに反映しました: ${saved.titleMemo || saved.model || saved.id}`);
    navigate("home");
  });

  backBtn.addEventListener("click", () => {
    navigate("home");
  });

  renderList();
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
