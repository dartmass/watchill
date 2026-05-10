export const APP_NAME = "Watchill";

export const STORAGE_KEYS = {
  drafts: "watchill_drafts",
  currentDraftId: "watchill_current_draft_id",
  templates: "watchill_templates",
  database: "watchill_database"
};

export const DEFAULT_DRAFT = {
  id: null,
  titleMemo: "",
  brand: "",
  model: "",
  refNo: "",
  movement: "",
  notes: "",
  caseSize: "",
  thickness: "",
  lugToLug: "",
  bandWidth: "",
  wristSize: "",
  weight: "",
  createdAt: "",
  updatedAt: ""
};

export const DEFAULT_TEMPLATE = {
  id: "default-template",
  name: "中古時計テンプレ",
  descriptionTemplate:
`Brand: {brand}
Model: {model}
Reference number: {refNo}
Movement: {movement}

{sizeParagraph}

Please check the video.
No accuracy guarantee.
No waterproof guarantee.
Service history unknown.`,
  createdAt: "",
  updatedAt: ""
};
