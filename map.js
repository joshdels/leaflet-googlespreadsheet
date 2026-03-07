/************************
 * CONFIGURATION
 ************************/
const CONFIG = {
  mapCenter: [20.432614, 121.958826],
  zoom: 13,

  sheetID: "1wYUNZAg5me6N5DBz2QMNzX2xnP9kZXUCA4qBxNxf3UY",
  sheetName: "Form Responses 1",

  coordColumns: [20, 23],
};

CONFIG.url = `https://docs.google.com/spreadsheets/d/${CONFIG.sheetID}/gviz/tq?tqx=out:json&sheet=${encodeURIComponent(CONFIG.sheetName)}`;


/************************
 * MAP INITIALIZATION
 ************************/
const map = L.map("map").setView(CONFIG.mapCenter, CONFIG.zoom);

const osm = L.tileLayer(
  "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
  { attribution: "&copy; OpenStreetMap contributors" }
).addTo(map);

const googleMap = L.tileLayer(
  "https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}",
  { attribution: "&copy; Google Maps" }
);

L.control.layers(
  {
    OpenStreetMap: osm,
    GoogleMap: googleMap,
  },
  {},
  { position: "bottomright" }
).addTo(map);


/************************
 * DATA FETCHING
 ************************/
async function fetchSpreadsheetRows() {
  const res = await fetch(CONFIG.url);
  const text = await res.text();

  const json = JSON.parse(text.substring(47).slice(0, -2));
  return json.table.rows;
}


/************************
 * DATA PROCESSING
 ************************/
function extractCoordinates(rows) {
  const points = [];

  let total = 0;
  let valid = 0;
  let invalid = 0;

  rows.forEach((row) => {
    total++;

    const coord =
      row.c[CONFIG.coordColumns[0]]?.v ||
      row.c[CONFIG.coordColumns[1]]?.v;

    if (!coord) {
      invalid++;
      return;
    }

    const [latStr, lngStr] = coord.split(",");

    const lat = parseFloat(latStr?.trim());
    const lng = parseFloat(lngStr?.trim());

    if (isNaN(lat) || isNaN(lng)) {
      invalid++;
      return;
    }

    points.push([lat, lng]);
    valid++;
  });

  return { points, total, valid, invalid };
}


/************************
 * MAP RENDERING
 ************************/
function renderPoints(points) {
  const geojson = {
    type: "FeatureCollection",
    features: points.map(([lat, lng]) => ({
      type: "Feature",
      geometry: {
        type: "Point",
        coordinates: [lng, lat],
      },
      properties: {},
    })),
  };

  L.geoJSON(geojson, {
    pointToLayer: (feature, latlng) =>
      L.circleMarker(latlng, {
        radius: 5,
        fillColor: "#3388ff",
        color: "#000",
        weight: 1,
        fillOpacity: 0.8,
      }),
  }).addTo(map);
}


/************************
 * CHART
 ************************/
function renderChart(valid, invalid) {
  const ctx = document.getElementById("myChart");

  new Chart(ctx, {
    type: "doughnut",
    data: {
      labels: ["With Coordinates", "No Coordinates"],
      datasets: [
        {
          label: "Participants",
          data: [valid, invalid],
          borderWidth: 1,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
    },
  });
}


/************************
 * UI UPDATES
 ************************/
function updateParticipantCount(total) {
  document.getElementById("participants").textContent = total;
}


/************************
 * APPLICATION START
 ************************/
async function init() {
  const rows = await fetchSpreadsheetRows();

  const { points, total, valid, invalid } =
    extractCoordinates(rows);

  renderPoints(points);
  renderChart(valid, invalid);
  updateParticipantCount(total);

  console.log({ total, valid, invalid });
}

init();