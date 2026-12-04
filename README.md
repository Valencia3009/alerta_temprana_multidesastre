
# Sistema de Alerta Temprana Multi-Desastre

## Descripción

Proyecto universitario orientado al monitoreo de condiciones ambientales mediante sensores conectados a Arduino, con el propósito de identificar posibles situaciones de riesgo relacionadas con inundaciones, incendios y vibraciones.

El sistema dispone de una aplicación web que permite visualizar las mediciones de los sensores, consultar el estado de las alertas y conocer la ubicación del dispositivo. También incorpora el envío de notificaciones mediante Telegram y una interfaz pública para comunicar las alertas detectadas.

## Funcionamiento

Arduino realiza la lectura de los sensores conectados al dispositivo. La aplicación desarrollada en Python recibe y procesa la información mediante comunicación serial, mientras que Flask permite presentar los datos en una interfaz web.

Las lecturas se representan mediante gráficas y tarjetas de estado. Cuando se identifica una condición de riesgo, el sistema contempla la activación de alertas y el envío de notificaciones.

## Funcionalidades

- Monitoreo del nivel de agua.
- Detección de humo.
- Monitoreo de vibraciones.
- Alertas sonoras mediante buzzer.
- Visualización de mediciones en tiempo real.
- Mapa de ubicación del dispositivo.
- Notificaciones mediante Telegram.
- Vista pública de alertas.
- Reporte de eventos detectados.

## Tecnologías utilizadas

| Tecnología | Aplicación |
|---|---|
| Arduino y C++ | Programación y control de sensores |
| Python | Procesamiento de datos |
| Flask | Servidor web |
| PySerial | Comunicación serial |
| HTML, CSS y JavaScript | Desarrollo de interfaces |
| Bootstrap | Diseño de la interfaz web |
| Chart.js | Representación de datos mediante gráficas |
| Leaflet | Visualización del mapa |
| Telegram Bot API | Envío de notificaciones |

## Componentes electrónicos

- Arduino.
- Sensor ultrasónico.
- Sensor de humo MQ-2.
- Acelerómetro.
- Buzzer.
- Cables de conexión.

## Estructura del proyecto

    alerta_temprana_multidesastre/
    ├── arduino/
    │   └── proyecto/
    │       └── proyecto.ino
    ├── templates/
    │   ├── dashboard.html
    │   ├── publico.html
    │   └── reporte.html
    ├── static/
    │   ├── css/
    │   │   └── publico.css
    │   └── js/
    │       ├── dashboard.js
    │       └── publico.js
    ├── Imagenes/
    ├── monitor.py
    ├── config.py
    ├── test_serial.py
    ├── requirements.txt
    ├── .gitignore
    └── README.md


## Capturas del sistema


## Capturas del sistema

### Panel de monitoreo

Interfaz principal que permite consultar las lecturas de los sensores y visualizar el estado de las alertas.

![Panel de monitoreo](Imagenes/Monitorizacion.jpeg)

### Gráficas y ubicación

Visualización gráfica de las mediciones y ubicación del dispositivo mediante un mapa interactivo.

![Gráficas y ubicación](Imagenes/Monitorizacion%201.jpeg)

### Reporte de eventos

Apartado que presenta un resumen de las alertas y las lecturas asociadas a los eventos detectados.

![Reporte de eventos](Imagenes/Reporte%20.jpeg)

### Vista pública

Interfaz destinada a comunicar el estado de las alertas y mostrar recomendaciones según el evento detectado.

![Vista pública](Imagenes/Vista%20publica.jpeg)



## Instalación y ejecución

### Requisitos

- Python.
- Arduino IDE.
- Componentes electrónicos del prototipo.
- Conexión a Internet para el mapa y las notificaciones.

### Instalación

Clonar el repositorio:

    git clone https://github.com/Valencia3009/alerta_temprana_multidesastre.git

Ingresar a la carpeta del proyecto:

    cd alerta_temprana_multidesastre

Instalar las dependencias:

    python -m pip install -r requirements.txt

Cargar el programa `proyecto.ino` mediante Arduino IDE.

Configurar el puerto serial correspondiente y las credenciales de Telegram.

Ejecutar la aplicación:

    python monitor.py

## Interfaces disponibles

| Interfaz | Dirección |
|---|---|
| Panel de monitoreo | http://localhost:5000/ |
| Vista pública | http://localhost:5000/publico |
| Reporte de eventos | http://localhost:5000/reporte |

## Consideraciones

El sistema fue desarrollado como prototipo académico y no sustituye los sistemas oficiales de prevención y atención de emergencias.

Las interfaces web pueden visualizarse sin conectar Arduino. Sin embargo, la recepción de mediciones requiere los componentes electrónicos correspondientes.

La compatibilidad entre la salida serial del programa Arduino y el formato JSON esperado por Python se encuentra pendiente de revisión.

Las credenciales de Telegram no se incluyen en el repositorio por motivos de seguridad.
