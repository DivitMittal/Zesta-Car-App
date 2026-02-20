import sys
import base64
import numpy as np
import cv2
import easyocr
from ultralytics import YOLO

def write_out(path, text):
    with open(path, "w") as f:
        f.write(text)

def main():
    image_path = sys.argv[1] if len(sys.argv) > 1 else "./uploads/image_base64.txt"
    output_path = sys.argv[2] if len(sys.argv) > 2 else "./result/output.txt"
    try:
        with open(image_path, "r") as f:
            b64 = f.read()
        arr = np.frombuffer(base64.b64decode(b64), dtype=np.uint8)
        img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
        if img is None:
            write_out(output_path, "ERROR: bad image")
            sys.exit(1)

        plates = YOLO("./models/best.pt")(img)[0].boxes.data.tolist()
        if not plates:
            write_out(output_path, "NO_PLATE_DETECTED")
            sys.exit(0)

        # pick highest confidence
        x1, y1, x2, y2, score, _ = max(plates, key=lambda p: p[4])
        crop = img[int(y1):int(y2), int(x1):int(x2), :]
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
