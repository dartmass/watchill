import { listDrafts, setCurrentDraftId, deleteDraft, duplicateDraft } from "../services/draftService.js";

export async function renderDraftsPage(root, { setStatus, navigate }) {
  const drafts = await listDrafts();

  root.innerHTML = `
    <div class="card">
      <h2>下書き一覧</h2>
      <div class="list">
        ${
          drafts.length === 0
            ? `<p class="muted">下書きはまだありません。</p>`
            : drafts
                .map(
                  (draft) => `
                    <div class="list-item" data-id="${draft.id}">
                      <h3>${draft.titleMemo || draft.model || "Untitled"}</h3>
                      <p>${draft.brand || ""} ${draft.model || ""}</p>
                      <div class="actions">
                        <button class="open-btn" data-id="${draft.id}">開く</button>
                        <button class="duplicate-btn" data-id="${draft.id}">複製</button>
                        <button class="delete-btn" data-id="${draft.id}">削除</button>
                      </div>
                    </div>
                  `
                )
                .join("")
        }
      </div>
    </div>
  `;

  root.querySelectorAll(".open-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await setCurrentDraftId(btn.dataset.id);
      setStatus("下書きを開きました。");
      navigate("home");
    });
  });

  root.querySelectorAll(".duplicate-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await duplicateDraft(btn.dataset.id);
      setStatus("下書きを複製しました。");
      await renderDraftsPage(root, { setStatus, navigate });
    });
  });

  root.querySelectorAll(".delete-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await deleteDraft(btn.dataset.id);
      setStatus("下書きを削除しました。");
      await renderDraftsPage(root, { setStatus, navigate });
    });
  });
}
