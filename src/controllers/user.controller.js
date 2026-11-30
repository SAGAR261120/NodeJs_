import { asyncHandler } from "../utils/asyncHandler.js"
import { ApiError } from "../utils/ApiError.js"
import { User } from "../models/users.models.js"
import { uploadOnCloudinary } from "../utils/cloudinary.js"
import { ApiResponse } from "../utils/ApiResponse.js"

const registerUser = asyncHandler(async (req, res) => {
    const {
        username, email, avtar, coverImage, watchHistory, password, refreshToken
    } = req.body

    const isFieldEmpty = [username, email, avtar, coverImage, watchHistory, password, refreshToken].some((field) => field?.trim === "")
    const existUsers = User.findOne({ $or: [{ username }, { email }] })
    const avtraLocalPath = req.fiels?.avatar[0]?.path;
    const coverImageLocalPath = req.fiels?.coverImage[0]?.path;

    if (isFieldEmpty) {
        throw new ApiError(400, "All fields are required")
    }

    if (existUsers) {
        throw new ApiError(409, "User already exist")
    }

    if (!avtraLocalPath) {
        throw new ApiError(400, "avtar is required")
    }

    const uploadAvatar_CloudinaryURL = await uploadOnCloudinary(avtraLocalPath)
    const uploadCoverImage_CloudinaryURL = await uploadOnCloudinary(coverImageLocalPath)

    const user = User.create({
        fullName,
        avtar: uploadAvatar_CloudinaryURL?.url,
        coverImage: uploadCoverImage_CloudinaryURL?.url,
        watchHistory,
        password,
        username: username.toLowercase()
    })

    const createdUser = User.findById(user._id).select("-password", "-refereshToken")

    if (!createdUser) {
        throw new ApiError(500, "Something went wrong while creating user")
    }

    return res.status(200).json(
        new ApiResponse(200, createdUser, "User register successfully")
    )

})

export { registerUser }

