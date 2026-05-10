import { listTemplates, getFirstTemplate, saveTemplate } from "../services/templateService.js";

export async function renderTemplatesPage(root, { setStatus }) {
  const templates = await listTemplates();
  const template = await getFirstTemplate();

  root.innerHTML = `
    <div class="card">
      <h2>テンプレート管理</h2>

      <div class="field">
        <label>テンプレ名</label>
        <input id="templateName" value="${template.name || ""}" />
      </div>

      <div class="field">
        <label>説明文テンプレ</label>
        <textarea id="templateBody" rows="14">${template.descriptionTemplate || ""}</textarea>
      </div>

      <div class="actions">
        <button id="saveTemplateBtn">保存</button>
      </div>

      <p class="muted" style="margin-top: 12px;">
        利用可能変数: {brand}, {model}, {refNo}, {movement}, {sizeParagraph}
      </p>
    </div>

    <div class="card">
      <h2>テンプレ一覧</h2>
      <div class="list">
        ${templates
          .map(
            (t) => `
              <div class="list-item">
                <h3>${t.name}</h3>
                <p>${t.id}</p>
              </div>
            `
          )
          .join("")}
      </div>
    </div>
  `;

  root.querySelector("#saveTemplateBtn").addEventListener("click", async () => {
    await saveTemplate({
      ...template,
      name: root.querySelector("#templateName").value.trim(),
      descriptionTemplate: root.querySelector("#templateBody").value
    });

    setStatus("テンプレートを保存しました。");
    await renderTemplatesPage(root, { setStatus });
  });
}
