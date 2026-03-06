var map = L.map("map").setView([20.432614, 121.958826], 13);

L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  attribution:
    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
}).addTo(map);

const sheetID = "1wYUNZAg5me6N5DBz2QMNzX2xnP9kZXUCA4qBxNxf3UY";
const sheetName = "Form Responses 1";
const url = `https://docs.google.com/spreadsheets/d/${sheetID}/gviz/tq?tqx=out:json&sheet=${encodeURIComponent(sheetName)}`;

let points = [];
let totalPoints = 0;
let validPoints = 0;
let invalidPoints = 0;

async function fetchExcelCoords(firstRow = 20, secondRow = 23) {
  const res = await fetch(url);
  const text = await res.text();
  const json = JSON.parse(text.substring(47).slice(0, -2));
  const rows = json.table.rows;

  const points = [];

  rows.forEach((row) => {
    totalPoints++;
    const coord = row.c[firstRow]?.v || row.c[secondRow]?.v;
    if (!coord) {
      invalidPoints++;
      return;
    }

    const [latStr, lngStr] = coord.split(",");
    const lat = parseFloat(latStr?.trim());
    const lng = parseFloat(lngStr?.trim());
    if (isNaN(lat) || isNaN(lng)) {
      invalidPoints++;
      return;
    }

    points.push([lat, lng]);
    validPoints++;
  });

  console.log("Valid points count:", totalPoints);
  console.log("Invalid points count:", invalidPoints);
  console.log("Valid points count:", validPoints);

  document.getElementById("participants").innerHTML = totalPoints;

  handleChart(validPoints, invalidPoints);

  return points;
}

function handleGeoJSON() {
  fetchExcelCoords().then((points) => {
    const geojson = {
      type: "FeatureCollection",
      features: points.map(([lat, lng]) => ({
        type: "Feature",
        geometry: { type: "Point", coordinates: [lng, lat] },
        properties: {},
      })),
    };

    const geoLayer = L.geoJSON(geojson, {
      pointToLayer: (feature, latlng) =>
        L.circleMarker(latlng, {
          radius: 5,
          fillColor: "#3388ff",
          color: "#000",
          weight: 1,
          fillOpacity: 0.8,
        }),
    }).addTo(map);
  });
}

function handleChart(firstData, secondData) {
  const ctx = document.getElementById("myChart");

  new Chart(ctx, {
    type: "doughnut",
    data: {
      labels: ["With Coordinates", "No Coordinates"],
      datasets: [
        {
          label: "Number of Participants",
          data: [firstData, secondData],
          borderWidth: 1,
        },
      ],
    },
    options: {
      maintainAspectRatio: true,
      responsive: true,
    },
  });
}

handleGeoJSON();
