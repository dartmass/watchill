import { STORAGE_KEYS, DEFAULT_TEMPLATE } from "../utils/constants.js";
import { getValue, setValue } from "./storageService.js";

function now() {
  return new Date().toISOString();
}

export async function listTemplates() {
  const templates = await getValue(STORAGE_KEYS.templates, null);
  if (templates && templates.length > 0) return templates;

  const seeded = [{ ...DEFAULT_TEMPLATE, createdAt: now(), updatedAt: now() }];
  await setValue(STORAGE_KEYS.templates, seeded);
  return seeded;
}

export async function getFirstTemplate() {
  const templates = await listTemplates();
  return templates[0];
}

export async function saveTemplate(templateInput) {
  const templates = await listTemplates();
  const exists = templates.find((t) => t.id === templateInput.id);

  const template = {
    ...templateInput,
    id: templateInput.id || `template_${Date.now()}`,
    createdAt: templateInput.createdAt || now(),
    updatedAt: now()
  };

  const nextTemplates = exists
    ? templates.map((t) => (t.id === template.id ? template : t))
    : [template, ...templates];

  await setValue(STORAGE_KEYS.templates, nextTemplates);
  return template;
}
