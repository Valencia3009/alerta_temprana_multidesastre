import serial

from config import SERIAL_PORT as PORT, BAUD_RATE as BAUD

try:
    ser = serial.Serial(PORT, BAUD, timeout=1)
    print(f"✅ Conectado a {PORT}")
    while True:
        line = ser.readline().decode(errors="ignore").strip()
        if line:
            print(">>", line)
except Exception as e:
    print("❌ ERROR:", type(e).__name__, e)
