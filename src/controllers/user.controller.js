import { asyncHandler } from "../utils/asyncHandler.js"
import { ApiError } from "../utils/ApiError.js"
import { User } from "../models/users.models.js"
import { uploadOnCloudinary } from "../utils/cloudinary.js"
import { ApiResponse } from "../utils/ApiResponse.js"

const registerUser = asyncHandler(async (req, res) => {
    const {
        username, email, watchHistory, password, fullname
    } = req.body

    const isFieldEmpty = [fullname, username, email, password].some((field) => !field || field.trim() === "")
    const avtraLocalPath = req.files?.avtar?.[0]?.path;
    const coverImageLocalPath = req.files?.coverImage?.[0]?.path;

    if (isFieldEmpty) {
        throw new ApiError(400, "All fields are required")
    }

    if (!avtraLocalPath) {
        throw new ApiError(400, "avtar is required")
    }

    const existUsers = await User.findOne({ $or: [{ username: username.toLowerCase() }, { email: email.toLowerCase() }] })

    if (existUsers) {
        throw new ApiError(409, "User already exist")
    }

    const uploadAvatar_CloudinaryURL = await uploadOnCloudinary(avtraLocalPath)
    if (!uploadAvatar_CloudinaryURL?.url) {
        throw new ApiError(500, "Failed to upload avatar to Cloudinary")
    }

    const uploadCoverImage_CloudinaryURL = await uploadOnCloudinary(coverImageLocalPath)

    const user = await User.create({
        fullname,
        avtar: uploadAvatar_CloudinaryURL.url,
        coverImage: uploadCoverImage_CloudinaryURL?.url || "",
        watchHistory,
        password,
        email,
        username: username.toLowerCase()
    })

    const createdUser = await User.findById(user._id).select("-password -refreshToken")

    if (!createdUser) {
        throw new ApiError(500, "Something went wrong while creating user")
    }

    return res.status(201).json(
        new ApiResponse(200, createdUser, "User register successfully")
    )

})

export { registerUser }

