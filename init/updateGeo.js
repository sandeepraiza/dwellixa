if (process.env.NODE_ENV != "production") {
    require("dotenv").config({ path: "../.env" });
}

const mongoose = require("mongoose");
const Listing = require("../models/listing.js");
const mbxGeocoding = require("@mapbox/mapbox-sdk/services/geocoding");
const geocodingClient = mbxGeocoding({ accessToken: process.env.MAP_TOKEN });

// Apne app.js wala same MongoDB URL yahan rakhein
const MONGODB_URL = "mongodb://127.0.0.1:27017/dwellixa";

async function updateOldListings() {
    await mongoose.connect(MONGODB_URL);
    console.log("Connected to DB");

    const total = await Listing.countDocuments({});
    console.log(`Total listings in DB: ${total}`);

    const listings = await Listing.find({ "geometry.coordinates.0": { $exists: false } });
    console.log(`Purani listings mili: ${listings.length}`);

    for (let listing of listings) {
        let response = await geocodingClient
            .forwardGeocode({
                query: `${listing.location}, ${listing.country}`,
                limit: 1,
            })
            .send();

        if (response.body.features.length > 0) {
            listing.geometry = response.body.features[0].geometry;
            await listing.save();
            console.log(`Updated: ${listing.title} -> ${listing.geometry.coordinates}`);
        }
    }

    mongoose.connection.close();
    console.log("All old listings updated!");
}

updateOldListings();