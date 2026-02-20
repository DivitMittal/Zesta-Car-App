export function classifyPlate(raw) {
  const plate = String(raw ?? "").trim();
  if (!plate || plate.startsWith("ERROR") || plate === "NO_PLATE_DETECTED" || plate === "OCR_FAILED") {
    return { success: false, error: plate || "empty result" };
  }
  return { success: true, licensePlate: plate };
}
