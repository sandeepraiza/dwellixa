const Listing = require("../models/listing");
const Review = require("../models/review");

module.exports.createReview = async(req, res) => {
    let listing = await Listing.findById(req.params.id);
    let newReview = new Review(req.body.review);
    newReview.author = req.user._id; // ye current user ka id review ke author me save kar raha hai
    
    listing.reviews.push(newReview);

    await newReview.save();
    await listing.save();
    
    req.flash("success", "New review created successfully!");
    res.redirect(`/listings/${listing._id}`);
};

module.exports.destroyReview = async(req, res) => {
    let {id, reviewId} = req.params;
    await Listing.findByIdAndUpdate(id, {$pull: {reviews: reviewId}}); // ye $pull ka use karte hai ki hum listing ke andar jo reviews hai unme se reviewId ko remove kar de)
    await Review.findByIdAndDelete(reviewId);

    req.flash("success", "Review deleted successfully!");
    res.redirect(`/listings/${id}`);
};
