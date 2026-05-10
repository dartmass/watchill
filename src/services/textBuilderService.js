export function buildSizeLines(draft) {
  const lines = [];

  if (draft.caseSize) lines.push(`Case size: ${draft.caseSize} mm`);
  if (draft.thickness) lines.push(`Thickness: ${draft.thickness} mm`);
  if (draft.lugToLug) lines.push(`Lug to lug: ${draft.lugToLug} mm`);
  if (draft.bandWidth) lines.push(`Band width: ${draft.bandWidth} mm`);
  if (draft.wristSize) lines.push(`Fits wrist size up to ${draft.wristSize} cm`);
  if (draft.weight) lines.push(`Weight: ${draft.weight} g`);

  return lines;
}

export function buildSizeParagraph(draft) {
  const parts = [];

  if (draft.caseSize) parts.push(`case size is about ${draft.caseSize} mm`);
  if (draft.thickness) parts.push(`thickness is ${draft.thickness} mm`);
  if (draft.lugToLug) parts.push(`lug to lug is ${draft.lugToLug} mm`);
  if (draft.bandWidth) parts.push(`band width is ${draft.bandWidth} mm`);
  if (draft.wristSize) parts.push(`fits wrist size up to ${draft.wristSize} cm`);
  if (draft.weight) parts.push(`weight is ${draft.weight} g`);

  if (parts.length === 0) return "";
  return parts[0].charAt(0).toUpperCase() + parts[0].slice(1) + (parts.length > 1 ? ", " + parts.slice(1).join(", ") : "") + ".";
}

export function applyTemplate(templateText, draft) {
  return templateText
    .replaceAll("{brand}", draft.brand || "")
    .replaceAll("{model}", draft.model || "")
    .replaceAll("{refNo}", draft.refNo || "")
    .replaceAll("{movement}", draft.movement || "")
    .replaceAll("{caseSize}", draft.caseSize || "")
    .replaceAll("{thickness}", draft.thickness || "")
    .replaceAll("{lugToLug}", draft.lugToLug || "")
    .replaceAll("{bandWidth}", draft.bandWidth || "")
    .replaceAll("{wristSize}", draft.wristSize || "")
    .replaceAll("{weight}", draft.weight || "")
    .replaceAll("{sizeParagraph}", buildSizeParagraph(draft));
}
