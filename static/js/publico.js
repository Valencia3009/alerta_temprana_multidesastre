const panel = document.getElementById("panel");
  const estado = document.getElementById("estado");
  const mensaje = document.getElementById("mensaje");
  const lastUpd = document.getElementById("last-update");

  function setEstadoNormal() {
    panel.className = "alert-panel bg-success";
    estado.textContent = "SIN ALERTAS EN LA ZONA";
    mensaje.textContent = "No se reportan inundaciones, incendios ni sismos en este momento.";
  }

  function setEstadoAlerta(tipo, textoRecomendacion) {
    panel.className = "alert-panel bg-danger";
    estado.textContent = "ALERTA: " + tipo.toUpperCase();
    mensaje.textContent = textoRecomendacion;
  }

  async function actualizar() {
    try {
      const res = await fetch("/api/latest");
      const data = await res.json();

      if (data.timestamp) {
        const d = new Date(data.timestamp * 1000);
        lastUpd.textContent = d.toLocaleTimeString();
      }

      // Lógica de prioridad de alertas
      if (data.aInc === 1) {
        // Incendio/humo
        setEstadoAlerta(
          "incendio",
          "Se detecta posible incendio o humo en la Universidad Gerardo Barrios. Evite la zona, use rutas alternas y siga indicaciones de protección civil."
        );
      } else if (data.aIn === 1) {
        // Inundación
        setEstadoAlerta(
          "inundación",
          "Se detecta nivel de agua peligroso en la zona de la Universidad Gerardo Barrios. Evite áreas bajas y no intente cruzar zonas inundadas."
        );
      } else if (data.aSis === 1) {
        // Sismo
        setEstadoAlerta(
          "sismo",
          "Se detecta actividad sísmica en la zona de la Universidad Gerardo Barrios. Manténgase alejado de estructuras inestables y siga los protocolos de evacuación."
        );
      } else if (data.aIn === 0 && data.aInc === 0 && data.aSis === 0) {
        // Explícitamente todo en 0
        setEstadoNormal();
      } else {
        // Sin datos todavía
        panel.className = "alert-panel bg-secondary";
        estado.textContent = "SIN DATOS";
        mensaje.textContent = "Aún no se han recibido datos del sistema de monitoreo.";
      }
    } catch (e) {
      console.error(e);
      panel.className = "alert-panel bg-secondary";
      estado.textContent = "ERROR DE CONEXIÓN";
      mensaje.textContent = "No se pudo conectar al servidor de alertas. Intente de nuevo en unos momentos.";
    }
  }

  setEstadoNormal();
  actualizar();
  setInterval(actualizar, 2000);
