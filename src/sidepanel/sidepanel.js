import { renderHomePage } from "../pages/home.js";
import { renderDraftsPage } from "../pages/drafts.js";
import { renderTemplatesPage } from "../pages/templates.js";
import { renderCsvImportPage } from "../pages/csvImport.js";

const pageRoot = document.getElementById("page-root");
const statusEl = document.getElementById("status");
const tabButtons = document.querySelectorAll(".tab-btn");

function setStatus(text) {
  statusEl.textContent = text;
}

async function renderPage(page) {
  tabButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.page === page);
  });

  if (page === "home") {
    await renderHomePage(pageRoot, { setStatus, navigate: renderPage });
    return;
  }

  if (page === "drafts") {
    await renderDraftsPage(pageRoot, { setStatus, navigate: renderPage });
    return;
  }

  if (page === "templates") {
    await renderTemplatesPage(pageRoot, { setStatus, navigate: renderPage });
    return;
  }

  if (page === "csvImport") {
    await renderCsvImportPage(pageRoot, { setStatus, navigate: renderPage });
  }
}

tabButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    renderPage(btn.dataset.page);
  });
});

renderPage("home");
