import os
import cv2
import requests
import time
from pyzbar.pyzbar import decode, ZBarSymbol
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

# Configuration
API_URL = os.getenv("API_URL", "http://localhost:5000/api/gate/verify")
API_KEY = os.getenv("SCANNER_API_KEY")

if not API_KEY:
    print("[!] Warning: SCANNER_API_KEY not set. Verification will fail.")

COOLDOWN_SECONDS = 3
SCAN_INTERVAL = 5 # Scan every 5th frame to save CPU
processed_tokens = {} # token -> expiry_time

# Animation/Overlay State
overlay_timer = 0
overlay_text = ""
overlay_color = (0, 0, 0)

def verify_token(token):
    # Basic sanity check: JWT tokens typically have two dots
    if token.count('.') != 2:
        return {"access": "IGNORE"} 

    try:
        headers = {"X-SCANNER-API-KEY": API_KEY}
        response = requests.post(API_URL, json={"token": token}, headers=headers, timeout=5)
        return response.json()
    except Exception as e:
        return {"error": str(e), "access": "DENIED", "reason": "Server Unreachable"}

def main():
    # Initialize camera
    cap = cv2.VideoCapture(0)
    
    # Set higher resolution for better QR detection
    cap.set(cv2.CAP_PROP_FRAME_WIDTH, 1280)
    cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 720)
    
    if not cap.isOpened():
        print("[!] Error: Could not open camera.")
        return

    global overlay_timer, overlay_text, overlay_color
    print("[*] Gate Scanner Started. High-Res Mode. Press 'q' to quit.")
    
    frame_count = 0

    while True:
        ret, frame = cap.read()
        if not ret:
            break

        frame_count += 1
        h, w, _ = frame.shape

        # Scan for QR codes (Scan every 2nd frame for better responsiveness)
        qr_codes = []
        if frame_count % 2 == 0:
            qr_codes = decode(frame, symbols=[ZBarSymbol.QRCODE])

        for qr in qr_codes:
            token = qr.data.decode('utf-8')
            
            # Draw bounding box around detected QR
            points = qr.polygon
            if len(points) > 0:
                pts = [ (p.x, p.y) for p in points ]
                for i in range(len(pts)):
                    cv2.line(frame, pts[i], pts[(i+1)%len(pts)], (255, 0, 0), 3)

            # Check cooldown
            current_time = time.time()
            if token in processed_tokens and current_time < processed_tokens[token]:
                continue

            # Verify with backend
            result = verify_token(token)
            
            if result.get("access") == "IGNORE":
                continue

            # Add to cooldown
            processed_tokens[token] = current_time + COOLDOWN_SECONDS
            
            # Set Overlay State
            overlay_timer = current_time + 2.0 # Show for 2 seconds
            if result.get("access") == "GRANTED":
                overlay_text = f"APPROVED: {result.get('guest_name')}"
                overlay_color = (0, 255, 0) # Green
                print(f"[+] ACCESS GRANTED for {result.get('guest_name')}")
            else:
                overlay_text = f"DENIED: {result.get('reason', 'Invalid')}"
                overlay_color = (0, 0, 255) # Red
                print(f"[-] ACCESS DENIED: {result.get('reason')}")

        # Render Animation Overlay
        if time.time() < overlay_timer:
            # Draw semi-transparent background box at the top
            overlay = frame.copy()
            cv2.rectangle(overlay, (0, 0), (w, 100), overlay_color, -1)
            alpha = 0.7  # Transparency factor
            frame = cv2.addWeighted(overlay, alpha, frame, 1 - alpha, 0)

            # Draw status text
            cv2.putText(frame, overlay_text, (50, 65),
                        cv2.FONT_HERSHEY_DUPLEX, 1.2, (255, 255, 255), 3)

        # Show the video feed
        cv2.imshow("Gate QR Scanner", frame)

        if cv2.waitKey(1) & 0xFF == ord('q'):
            break

    cap.release()
    cv2.destroyAllWindows()

if __name__ == "__main__":
    main()
