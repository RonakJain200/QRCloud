import cv2
from pyzbar.pyzbar import decode
import numpy as np

def test_scanner():
    print("[*] Testing Camera and QR Detection...")
    cap = cv2.VideoCapture(0)
    if not cap.isOpened():
        print("[!] Error: Could not open camera.")
        return

    print("[*] Camera opened. Show a QR code to the camera. Press 'q' to stop.")
    
    while True:
        ret, frame = cap.read()
        if not ret:
            print("[!] Error: Could not read frame.")
            break

        qr_codes = decode(frame)
        if qr_codes:
            for qr in qr_codes:
                print(f"[+] FOUND QR: {qr.data.decode('utf-8')}")
                # Draw a box
                pts = np.array([qr.polygon], np.int32)
                pts = pts.reshape((-1,1,2))
                cv2.polylines(frame, [pts], True, (0,255,0), 5)
        
        cv2.imshow("Scanner Test (Press Q to quit)", frame)
        if cv2.waitKey(1) & 0xFF == ord('q'):
            break

    cap.release()
    cv2.destroyAllWindows()

if __name__ == "__main__":
    test_scanner()
