import assert from "node:assert/strict";
import { classifyPlate } from "./plate_result.js";

assert.deepEqual(classifyPlate("DL2CAP0941"), {
  success: true,
  licensePlate: "DL2CAP0941",
});
assert.deepEqual(classifyPlate("  DL2CAP0941 \n"), {
  success: true,
  licensePlate: "DL2CAP0941",
});
assert.deepEqual(classifyPlate("NO_PLATE_DETECTED"), {
  success: false,
  error: "NO_PLATE_DETECTED",
});
assert.deepEqual(classifyPlate("OCR_FAILED"), {
  success: false,
  error: "OCR_FAILED",
});
assert.deepEqual(classifyPlate("ERROR: bad image"), {
  success: false,
  error: "ERROR: bad image",
});
assert.deepEqual(classifyPlate(""), {
  success: false,
  error: "empty result",
});
assert.deepEqual(classifyPlate("   "), {
  success: false,
  error: "empty result",
});

console.log("plate result checks passed");
