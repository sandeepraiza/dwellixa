const Listing = require("../models/listing");
const mbxGeocoding = require('@mapbox/mapbox-sdk/services/geocoding');
const mapToken = process.env.MAP_TOKEN;
const geocodingClient = mbxGeocoding({ accessToken: mapToken });


module.exports.index = async (req, res) => {
    // ye navbar ke serch ke liye hi taki functional ho jae 
    const { q, category } = req.query;      // ye q ka use karte hai ki hum search ke liye query string me jo bhi value hai usko access kar sake
    let filter = {};         

    if(category) {
        filter= { category: category};
    } else if (q && q.trim() !== "") {
        filter = {
            $or: [
                { country: { $regex: q.trim(), $options: "i" } },
                { location: { $regex: q.trim(), $options: "i" } },
                { title: { $regex: q.trim(), $options: "i" } },
                { description: { $regex: q.trim(), $options: "i" } },
                ],
            };
        }

    const allListings = await Listing.find(filter);

    // ye navbar ke search ke liye hi taki functional ho jae | agar search ya category me koi listing nahi mili to flash error dikhayega
    if ((q || category) && allListings.length === 0) {             
    req.flash("error", `No listings found for "${category || q}"`);
    return res.redirect("/listings");
    }

    res.render("listings/index.ejs", {allListings});
};

module.exports.renderNewForm = (req, res) => { 
    res.render("listings/new.ejs");
};

module.exports.showListing = async (req, res) => {
    let {id} = req.params;
    const listing = await Listing.findById(id)
        .populate({
            path: "reviews", 
            populate: {
                path: "author"},
            })
        .populate("owner"); // ye populate ka use karte hai ki hum listing ke andar jo reviews hai unko bhi populate kar sake aur unke andar ke data ko bhi access kar sake
    if(!listing) {
        req.flash("error", "Listing you requested for does not exist!");
        return res.redirect("/listings");
    }
    res.render("listings/show.ejs", {listing}); 
};

module.exports.createListing = async (req, res, next) => {
    // let {title, description, price, location, country} = req.body; // aise likh sakte hai magar iska aur ek tarika hai ki new.ejs ke sare variables ko ham object ka field bana de object ka name listing kar diya hai 
    // let listing = req.body.listing; // ye listing new.ejs me form ke andar name="listing[title]" is tarah se likha hai to req.body.listing me sara data aa jata hai iske jagah bhi direct likh sakte hai
    // if(!req.body.listing) {        // joi ka use ke bad iska bhi kam nhi hai
    //     throw new ExpressError(400, "Send valid data");
    // }

    let response = await geocodingClient.forwardGeocode({
        query: req.body.listing.location,
        limit: 1,
    })
    .send();

    let url = req.file.path;
    let filename = req.file.filename;
    const newListing = new Listing(req.body.listing);

    //ye jo if karke check kar rahe hai ki title, description, price, location, country ye sab fields hai ya nahi ye kaam hum joi validation se kar sakte hai jo schema.js me likha hai
    // if(!newListing.title) {
    //     throw new ExpressError(400, "Title is missing");
    // }

    newListing.owner = req.user._id; // ye jo owner ka field hai wo listing ke andar hai aur ye user ke andar bhi hai to hum user ke id ko listing ke owner me daal rahe hai
    newListing.image = {url, filename};

    newListing.geometry = response.body.features[0].geometry;

    let savedListing = await newListing.save();
    // console.log(savedListing);

    req.flash("success", "New listing created successfully!");
    res.redirect("/listings");
};


module.exports.renderEditForm = async (req, res) => {
    let {id} = req.params;
    const listing = await Listing.findById(id);
    if(!listing) {
        req.flash("error", "Listing you requested for does not exist!");
        return res.redirect("/listings");
    }

    let originalImageUrl = listing.image.url;
    originalImageUrl = originalImageUrl.replace("/upload", "/upload/w_250");
    res.render("listings/edit.ejs", {listing, originalImageUrl});
};

module.exports.updateListing = async (req, res) => {
    let {id} = req.params;

    let response = await geocodingClient
        .forwardGeocode({
            query: req.body.listing.location,
            limit: 1,
        })
        .send();

    let listing = await Listing.findByIdAndUpdate(id, {...req.body.listing});   // ye {...req.body.listing} ka use karte hai ki hum req.body.listing ke andar jo bhi fields hai unko update kar de deconstructuring ka use karte hai ki hum req.body.listing ke andar jo bhi fields hai unko update kar de
    
    if (response.body.features.length > 0) {
        listing.geometry = response.body.features[0].geometry;
        await listing.save();
    }

    if(typeof req.file !== "undefined") {
        let url = req.file.path;
        let filename = req.file.filename;
        listing.image = { url, filename};
        await listing.save();
    }

    req.flash("success", "Listing updated successfully!");
    res.redirect(`/listings/${id}`);
};

module.exports.destroyListing = async (req, res) => {
    let {id} = req.params;
    let deletedListing = await Listing.findByIdAndDelete(id);
    console.log(deletedListing);
    req.flash("success", "Listing deleted successfully!");
    res.redirect("/listings");
};
