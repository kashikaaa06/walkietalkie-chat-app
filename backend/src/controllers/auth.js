
const User = require("../models/User.js");
const bcrypt = require("bcryptjs");
const env = require("../lib/env.js");
const { generateToken } = require("../lib/utils.js");
const { sendWelcomeEmail } = require("../emails/handler.js");
const { cloudinary } = require("../lib/cloudinary.js");

// ========== SIGNUP ==========
const signup = async (req, res) => {
    const { fullname, email, password } = req.body;

    try {
        if (!fullname || !email || !password) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                message: "Password must be at least 6 characters"
            });
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(email)) {
            return res.status(400).json({
                message: "Invalid email format"
            });
        }

        const user = await User.findOne({ email });

        if (user) {
            return res.status(400).json({
                message: "Email already exists"
            });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedpassword = await bcrypt.hash(password, salt);

        const newUser = new User({
            fullname,
            email,
            password: hashedpassword,
        });

        generateToken(newUser._id, res);
        await newUser.save();

        try {
            await sendWelcomeEmail({
                to: newUser.email,
                name: newUser.fullname,
            });
        } catch (error) {
            console.error("Error sending welcome email:", error);
        }

        res.status(201).json({
            _id: newUser._id,
            fullname: newUser.fullname,
            email: newUser.email,
            profilePic: newUser.profilePic || "",
        });

    } catch (error) {
        console.log("Error in signup:", error);
        res.status(500).json({
            message: "Error occurred while signing up"
        });
    }
};

// ========== LOGIN ==========
const login = async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({
            message: "Email and password are required"
        });
    }

    try {
        const user = await User.findOne({ email });

        if (!user) {
            return res.status(400).json({
                message: "Invalid credentials"
            });
        }

        const isPasswordCorrect = await bcrypt.compare(
            password,
            user.password
        );

        if (!isPasswordCorrect) {
            return res.status(400).json({
                message: "Invalid credentials"
            });
        }

        generateToken(user._id, res);

        res.status(200).json({
            _id: user._id,
            fullname: user.fullname,
            email: user.email,
            profilePic: user.profilePic || "",
        });

    } catch (error) {
        console.log("Error in login:", error);
        res.status(500).json({
            message: "Error occurred while logging in"
        });
    }
};

// ========== LOGOUT ==========
const logout = async (req, res) => {
    try {
        res.cookie("token", "", {
            maxAge: 0,
            httpOnly: true,
            sameSite: "strict",
            secure: env.NODE_ENV === "production",
        });

        res.status(200).json({
            message: "Logged out successfully"
        });

    } catch (error) {
        console.log("Error in logout:", error);
        res.status(500).json({
            message: "Error occurred while logging out"
        });
    }
};

// ========== UPDATE PROFILE ==========
const updateprofile = async (req, res) => {
    try {
        const { profilePic } = req.body;
        const userId = req.user._id;

        if (!profilePic) {
            return res.status(400).json({
                message: "Profile picture is required"
            });
        }

        const uploadResponse = await cloudinary.uploader.upload(profilePic);

        const updatedUser = await User.findByIdAndUpdate(
            userId,
            { profilePic: uploadResponse.secure_url },
            { new: true }
        ).select("-password");

        res.status(200).json(updatedUser);
    } catch (error) {
    console.log("Cloudinary error details:", error);
    console.log("Error message:", error.message);
    console.log("Error HTTP code:", error.http_code);

    res.status(500).json({
        message: "Internal server error"
    });
}
};

// ========== CHECK AUTH ==========
const checkAuth = (req, res) => {
    try {
        res.status(200).json(req.user);
    } catch (error) {
        console.log("Error in checkAuth:", error.message);
        res.status(500).json({
            message: "Internal server error"
        });
    }
};

module.exports = {
    signup,
    login,
    logout,
    updateprofile,
    checkAuth,
};
