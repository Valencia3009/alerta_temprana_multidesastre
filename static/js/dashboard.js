const distSpan  = document.getElementById("dist");
  const humoSpan  = document.getElementById("humo");
  const axSpan    = document.getElementById("ax");
  const aySpan    = document.getElementById("ay");
  const azSpan    = document.getElementById("az");

  const badgeIn   = document.getElementById("alert-inundacion");
  const badgeInc  = document.getElementById("alert-incendio");
  const badgeSis  = document.getElementById("alert-sismo");
  const lastUpd   = document.getElementById("last-update");

  // === Configurar gráficas ===
  const distCtx = document.getElementById('distChart').getContext('2d');
  const smokeCtx = document.getElementById('smokeChart').getContext('2d');
  const vibCtx = document.getElementById('vibChart').getContext('2d');

  const distData = {
    labels: [],
    datasets: [{
      label: 'Distancia (cm)',
      data: [],
      tension: 0.2
    }]
  };

  const smokeData = {
    labels: [],
    datasets: [{
      label: 'Humo (valor analógico)',
      data: [],
      tension: 0.2
    }]
  };

  const vibData = {
    labels: [],
    datasets: [{
      label: 'Módulo aceleración',
      data: [],
      tension: 0.2
    }]
  };

  const distChart = new Chart(distCtx, {
    type: 'line',
    data: distData,
    options: {
      scales: {
        x: { display: false },
        y: { beginAtZero: true }
      }
    }
  });

  const smokeChart = new Chart(smokeCtx, {
    type: 'line',
    data: smokeData,
    options: {
      scales: {
        x: { display: false },
        y: { beginAtZero: true }
      }
    }
  });

  const vibChart = new Chart(vibCtx, {
    type: 'line',
    data: vibData,
    options: {
      scales: {
        x: { display: false },
        y: { beginAtZero: true }
      }
    }
  });

  // === Mapa con Leaflet ===
  // Coordenadas aproximadas de la UGB San Miguel
  const UGB_LAT = 13.48887;
  const UGB_LON = -88.19248;

  const map = L.map('map').setView([UGB_LAT, UGB_LON], 17);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(map);

  // Marcador del sensor (Zona del dispositivo)
  const sensorMarker = L.circleMarker([UGB_LAT, UGB_LON], {
    radius: 12,
    color: '#00ff00',
    fillColor: '#00ff00',
    fillOpacity: 0.7
  }).addTo(map);

  sensorMarker.bindPopup("Sensor 1 - UGB San Miguel<br>Sin alertas");

  function setSensorAlertState(tipoTexto) {
    if (tipoTexto) {
      // Estado de alerta -> rojo
      sensorMarker.setStyle({
        color: '#ff0000',
        fillColor: '#ff0000',
        fillOpacity: 0.8
      });
      sensorMarker.bindPopup(
        "Sensor 1 - UGB San Miguel<br><b>" + tipoTexto + "</b>"
      ).openPopup();
    } else {
      // Sin alertas -> verde
      sensorMarker.setStyle({
        color: '#00ff00',
        fillColor: '#00ff00',
        fillOpacity: 0.7
      });
      sensorMarker.bindPopup(
        "Sensor 1 - UGB San Miguel<br>Sin alertas"
      );
    }
  }

  function updateBadge(badge, activeText, active) {
    if (active === 1) {
      badge.className = "badge bg-danger";
      badge.textContent = activeText;
    } else if (active === 0) {
      badge.className = "badge bg-success";
      badge.textContent = "Normal";
    } else {
      badge.className = "badge bg-secondary";
      badge.textContent = "SIN DATOS";
    }
  }

  async function fetchData() {
    try {
      const res = await fetch("/api/latest");
      const data = await res.json();

      distSpan.textContent = (data.dist !== null) ? data.dist : "--";
      humoSpan.textContent = (data.humo !== null) ? data.humo : "--";
      axSpan.textContent   = (data.ax !== null) ? data.ax : "--";
      aySpan.textContent   = (data.ay !== null) ? data.ay : "--";
      azSpan.textContent   = (data.az !== null) ? data.az : "--";

      updateBadge(badgeIn,  "ALERTA INUNDACIÓN", data.aIn);
      updateBadge(badgeInc, "ALERTA INCENDIO",   data.aInc);
      updateBadge(badgeSis, "ALERTA SISMO",      data.aSis);

      if (data.timestamp) {
        const d = new Date(data.timestamp * 1000);
        lastUpd.textContent = d.toLocaleTimeString();
      }

      const nowLabel = new Date().toLocaleTimeString();

      // === Gráfica agua ===
      if (data.dist !== null && data.dist >= 0) {
        distData.labels.push(nowLabel);
        distData.datasets[0].data.push(data.dist);
        if (distData.labels.length > 50) {
          distData.labels.shift();
          distData.datasets[0].data.shift();
        }
        distChart.update();
      }

      // === Gráfica humo ===
      if (data.humo !== null) {
        smokeData.labels.push(nowLabel);
        smokeData.datasets[0].data.push(data.humo);
        if (smokeData.labels.length > 50) {
          smokeData.labels.shift();
          smokeData.datasets[0].data.shift();
        }
        smokeChart.update();
      }

      // === Gráfica vibración (módulo de aceleración) ===
      if (data.ax !== null && data.ay !== null && data.az !== null) {
        const ax = Number(data.ax);
        const ay = Number(data.ay);
        const az = Number(data.az);
        const mag = Math.sqrt(ax*ax + ay*ay + az*az);

        vibData.labels.push(nowLabel);
        vibData.datasets[0].data.push(mag);
        if (vibData.labels.length > 50) {
          vibData.labels.shift();
          vibData.datasets[0].data.shift();
        }
        vibChart.update();
      }

      // === Actualizar estado del mapa según alertas ===
      let alertaTexto = null;
      if (data.aIn === 1) {
        alertaTexto = "Alerta de inundación en zona del sensor";
      } else if (data.aInc === 1) {
        alertaTexto = "Alerta de incendio/humo en zona del sensor";
      } else if (data.aSis === 1) {
        alertaTexto = "Alerta sísmica en zona del sensor";
      }
      // Si no hay ninguna alerta activa (0 o null), vuelve a estado normal
      if (alertaTexto) {
        setSensorAlertState(alertaTexto);
      } else if (data.aIn === 0 && data.aInc === 0 && data.aSis === 0) {
        setSensorAlertState(null);
      }

    } catch (err) {
      console.error("Error obteniendo datos:", err);
    }
  }

  setInterval(fetchData, 1000);
  fetchData();
