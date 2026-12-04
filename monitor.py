from html import escape
import json
import threading
import time

import serial
from flask import Flask, jsonify, render_template

import requests

from config import TELEGRAM_TOKEN, TELEGRAM_CHAT_ID, SERIAL_PORT, BAUD_RATE

# ===========================
# Configuración
# ===========================

app = Flask(__name__)

# Última lectura recibida
last_data = {
    "dist": None,
    "humo": None,
    "ax": None,
    "ay": None,
    "az": None,
    "aIn": None,
    "aInc": None,
    "aSis": None,
    "timestamp": None
}

# Historial de lecturas (para el reporte)
history = []

# Estado anterior de alertas para detectar cambios y no spamear
prev_alert_state = {
    "aIn": 0,
    "aInc": 0,
    "aSis": 0
}

def enviar_alerta_telegram(tipo_alerta, mensaje_html):
    """Envía un mensaje de alerta a Telegram (grupo o chat) con formato HTML."""
    if not TELEGRAM_TOKEN or not TELEGRAM_CHAT_ID:
        print("[TELEGRAM] Token o chat_id no configurados.")
        return

    url = f"https://api.telegram.org/bot{TELEGRAM_TOKEN}/sendMessage"
    payload = {
        "chat_id": TELEGRAM_CHAT_ID,
        "text": mensaje_html,
        "parse_mode": "HTML"   # <- permite <b>, <i>, etc.
    }

    try:
        r = requests.post(url, json=payload, timeout=5)
        if r.status_code != 200:
            print("[TELEGRAM] Error al enviar mensaje:", r.text)
        else:
            print("[TELEGRAM] Mensaje enviado correctamente.")
    except Exception as e:
        print("[TELEGRAM] Excepción al enviar mensaje:", type(e).__name__)

# ===========================
# Hilo lector de Serial
# ===========================
def serial_reader():
    global last_data
    while True:
        try:
            print(f"Intentando abrir {SERIAL_PORT} ...")
            with serial.Serial(SERIAL_PORT, BAUD_RATE, timeout=1) as ser:
                print(f"✅ Conectado a {SERIAL_PORT}")
                while True:
                    line = ser.readline().decode(errors="ignore").strip()
                    if not line:
                        continue

                    # DEBUG: ver exactamente qué llega
                    print("[SERIAL]", repr(line))

                    # Intentar extraer JSON aunque venga con cosas raras
                    if "{" in line and "}" in line:
                        raw = line[line.find("{"): line.rfind("}") + 1]
                        try:
                            data = json.loads(raw)
                            data["timestamp"] = time.time()
                            last_data = data

                            # Guardar histórico (máximo 5000 registros para que no explote)
                            if len(history) > 5000:
                                history.pop(0)
                            history.append(data.copy())

                            print("[ACTUALIZADO last_data]", last_data)

                            global prev_alert_state
                            # Valores actuales de alerta
                            aIn  = data.get("aIn", 0)
                            aInc = data.get("aInc", 0)
                            aSis = data.get("aSis", 0)

                            # Si pasa de 0 -> 1, mandamos mensaje
                            if aInc == 1 and prev_alert_state["aInc"] == 0:
                              msg = """
                          <b>ALERTA DE INCENDIO 🔥</b>
                          <b>Ubicación:</b> Universidad Gerardo Barrios, San Miguel.
                          <b>Tipo de evento:</b> Posible incendio o presencia de humo detectado por el sensor.

                          <b>Recomendaciones para la población:</b>
                          • Evite acercarse a la zona afectada.
                          • Use rutas alternas para entrar o salir del campus.
                          • Mantenga la calma y siga las indicaciones del personal de seguridad y protección civil.

                          <i>Mensaje generado automáticamente por el Sistema de Alerta Temprana Multi-Desastre.</i>
                          """
                              enviar_alerta_telegram("INCENDIO", msg)

                            if aIn == 1 and prev_alert_state["aIn"] == 0:
                              msg = """
                          <b>ALERTA DE INUNDACIÓN 🌧️</b>
                          <b>Ubicación:</b> Universidad Gerardo Barrios, San Miguel.
                          <b>Tipo de evento:</b> Nivel de agua peligroso detectado en la zona del sensor.

                          <b>Recomendaciones para la población:</b>
                          • Evite transitar por áreas bajas o anegadas.
                          • No intente cruzar zonas inundadas a pie ni en vehículo.
                          • Diríjase a zonas altas y manténgase atento a nuevas indicaciones.

                          <i>Mensaje generado automáticamente por el Sistema de Alerta Temprana Multi-Desastre.</i>
                          """
                              enviar_alerta_telegram("INUNDACIÓN", msg)

                            if aSis == 1 and prev_alert_state["aSis"] == 0:
                              msg = """
                          <b>ALERTA SÍSMICA 🌎</b>
                          <b>Ubicación:</b> Universidad Gerardo Barrios, San Miguel.
                          <b>Tipo de evento:</b> Actividad sísmica detectada por el módulo de vibración.

                          <b>Recomendaciones para la población:</b>
                          • Aléjese de muros, ventanales y estructuras que puedan colapsar.
                          • No use elevadores durante el evento sísmico.
                          • Una vez en zona segura, mantenga la calma y siga los protocolos de evacuación establecidos.

                          <i>Mensaje generado automáticamente por el Sistema de Alerta Temprana Multi-Desastre.</i>
                          """
                              enviar_alerta_telegram("SISMO", msg)

                            # Actualizar estado previo para no repetir
                            prev_alert_state["aIn"]  = aIn
                            prev_alert_state["aInc"] = aInc
                            prev_alert_state["aSis"] = aSis

                        except json.JSONDecodeError as e:
                            print("[WARN] JSON inválido:", raw, "error:", e)
                    # Si no hay JSON, solo es mensaje de texto del Arduino
        except serial.SerialException as e:
            print(f"[ERROR] No se puede abrir {SERIAL_PORT}: {e}")
            print("Reintentando en 5 segundos...")
            time.sleep(5)

# ===========================
# Dashboard HTML
# ===========================





# ===========================
# Rutas Flask
# ===========================
@app.route("/")
def index():
    return render_template("dashboard.html")

@app.route("/api/latest")
def api_latest():
    return jsonify(last_data)

@app.route("/reporte")
def reporte():
    # Resumen seguro aunque history esté vacío
    total_inund = sum(1 for h in history if h.get("aIn") == 1)
    total_inc   = sum(1 for h in history if h.get("aInc") == 1)
    total_sis   = sum(1 for h in history if h.get("aSis") == 1)

    # Inicio y fin seguros
    if history and history[0].get("timestamp") is not None:
        inicio_str = time.strftime('%H:%M:%S', time.localtime(history[0]["timestamp"]))
    else:
        inicio_str = "--"

    if history and history[-1].get("timestamp") is not None:
        fin_str = time.strftime('%H:%M:%S', time.localtime(history[-1]["timestamp"]))
    else:
        fin_str = "--"

    # Construir tabla HTML (solo filas con alguna alerta)
    filas = ""
    for h in history:
        if h.get("aIn") or h.get("aInc") or h.get("aSis"):
            ts = h.get("timestamp")
            if ts:
                hora = time.strftime('%H:%M:%S', time.localtime(ts))
            else:
                hora = "--"

            tipo_list = []
            if h.get("aIn") == 1:
                tipo_list.append("Inundación")
            if h.get("aInc") == 1:
                tipo_list.append("Incendio")
            if h.get("aSis") == 1:
                tipo_list.append("Sismo")

            tipo = " / ".join(tipo_list) if tipo_list else "—"

            filas += f"""
                <tr>
                    <td>{hora}</td>
                    <td>{tipo}</td>
                    <td>{escape(str(h.get('dist')))}</td>
                    <td>{escape(str(h.get('humo')))}</td>
                    <td>{escape(str(h.get('ax')))}, {escape(str(h.get('ay')))}, {escape(str(h.get('az')))}</td>
                </tr>
            """

    return render_template("reporte.html", total_inund=total_inund, total_inc=total_inc, total_sis=total_sis, inicio_str=inicio_str, fin_str=fin_str, filas=filas)

@app.route("/publico")
def publico():
    return render_template("publico.html")


# ===========================
# Main
# ===========================
if __name__ == "__main__":
    print("Iniciando lector serie y servidor Flask...")
    threading.Thread(target=serial_reader, daemon=True).start()
    app.run(host="0.0.0.0", port=5000, debug=False)