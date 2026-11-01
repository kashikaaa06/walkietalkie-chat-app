const express = require("express");
const router = express.Router();
const { signup, login, logout, updateprofile, checkAuth } = require("../controllers/auth.js");
const { protectRoute } = require("../middleware/auth.js");

// Public routes
router.post("/signup", signup);
router.post("/login", login);
router.post("/logout", logout);

// Protected routes
router.put("/updateprofile", protectRoute, updateprofile);
router.get("/check", protectRoute, checkAuth);

module.exports = router;