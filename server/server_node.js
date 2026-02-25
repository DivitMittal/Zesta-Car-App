import { WebSocketServer } from "ws";
import fs from "fs/promises";
import { spawn } from "child_process";
import os from "os";
import path from "path";
import { classifyPlate } from "./plate_result.js";

const PORT = Number(process.env.ZESTA_PORT || 2121);
const PYTHON = process.env.ZESTA_PYTHON || "python3";
const RECOG = process.env.ZESTA_RECOG || "./recog_exec.py";

const wss = new WebSocketServer({ port: PORT });

function runRecognition(imagePath, outputPath) {
  return new Promise((resolve, reject) => {
    const child = spawn(PYTHON, [RECOG, imagePath, outputPath], {
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stderr = "";
    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve(stderr);
      else reject(new Error(stderr.trim() || `recognition exited ${code}`));
    });
  });
}

wss.on("connection", (ws) => {
  let busy = false;
  ws.on("message", async (msg) => {
    if (busy) {
      if (ws.readyState === ws.OPEN) {
        ws.send(JSON.stringify({ success: false, error: "A recognition is already running." }));
      }
      return;
    }
    busy = true;
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "zesta-"));
    const imagePath = path.join(dir, "image_base64.txt");
    const outputPath = path.join(dir, "output.txt");
    try {
      await fs.writeFile(imagePath, msg);
      const stderr = await runRecognition(imagePath, outputPath);
      if (stderr) console.log(stderr);
      const plate = (await fs.readFile(outputPath, "utf8")).trim();
      const result = classifyPlate(plate);
      if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(result));
    } catch (err) {
      console.error(err);
      if (ws.readyState === ws.OPEN) {
        ws.send(JSON.stringify({ success: false, error: err.message }));
      }
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
      busy = false;
    }
  });
});

console.log(`zesta listening on ${PORT}`);
