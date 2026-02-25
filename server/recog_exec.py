import sys
import os
import base64
import numpy as np
import cv2
import easyocr
from ultralytics import YOLO

ROOT = os.path.dirname(os.path.abspath(__file__))
MODEL = os.path.join(ROOT, "models", "best.pt")

def write_out(path, text):
    with open(path, "w") as f:
        f.write(text)

def clamp_box(img, x1, y1, x2, y2):
    height, width = img.shape[:2]
    left = max(0, min(width, int(x1)))
    right = max(0, min(width, int(x2)))
    top = max(0, min(height, int(y1)))
    bottom = max(0, min(height, int(y2)))
    return left, top, right, bottom

def main():
    image_path = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "uploads", "image_base64.txt")
    output_path = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, "result", "output.txt")
    try:
        with open(image_path, "r") as f:
            b64 = f.read()
        arr = np.frombuffer(base64.b64decode(b64), dtype=np.uint8)
        img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
        if img is None:
            write_out(output_path, "ERROR: bad image")
            sys.exit(1)

        plates = YOLO(MODEL)(img)[0].boxes.data.tolist()
        if not plates:
            write_out(output_path, "NO_PLATE_DETECTED")
            sys.exit(0)

        # pick highest confidence and keep the crop inside the frame
        x1, y1, x2, y2, score, _ = max(plates, key=lambda p: p[4])
        left, top, right, bottom = clamp_box(img, x1, y1, x2, y2)
        crop = img[top:bottom, left:right, :]
        if crop.size == 0:
            write_out(output_path, "ERROR: empty crop")
            sys.exit(1)

        results = easyocr.Reader(["en"], gpu=True).readtext(crop)
        if not results:
            write_out(output_path, "OCR_FAILED")
            sys.exit(0)

        text = max(results, key=lambda r: r[2])[1]
        write_out(output_path, text)

    except Exception as e:
        write_out(output_path, f"ERROR: {e}")
        sys.exit(1)

if __name__ == "__main__":
    main()
