mapboxgl.accessToken = mapToken;

const locationCoordinates =
    listing.geometry &&
    listing.geometry.coordinates &&
    listing.geometry.coordinates.length === 2
        ? listing.geometry.coordinates
        : [77.2090, 28.6139];

const map = new mapboxgl.Map({
    container: 'map', // container ID
    style: "mapbox://styles/mapbox/streets-v12", // style URL
    center: locationCoordinates, // starting position [lng, lat]
    zoom: 9 // starting zoom
});

// Create a default Marker and add it to the map.
const marker = new mapboxgl.Marker({ color: "red" })
    .setLngLat(locationCoordinates)
    .setPopup(new mapboxgl.Popup({offset: 25})
    .setHTML(`<h4>${listing.title}</h4><p>Exact Location provided after booking</p>`))
    .addTo(map);

