import { asyncHandler } from "../utils/asyncHandler.js"
import { ApiError } from "../utils/ApiError.js"
import { User } from "../models/users.models.js"
import { uploadOnCloudinary } from "../utils/cloudinary.js"
import { ApiResponse } from "../utils/ApiResponse.js"

const generateaccessAndRefreshToken = async (userId) => {
    try {
        const user = await User.findById(userId)
        if (!user) {
            throw new ApiError(404, "User not found")
        }
        const accessToken = await user.generateAccessToken()
        const refreshToken = await user.generateRefreshToken()
        user.refreshToken = refreshToken
        await user.save({ validateBeforeSave: false })
        return { refreshToken, accessToken }
    }
    catch (error) {
        throw new ApiError(500, error?.message || "Fail to generate access token")
    }

}

const registerUser = asyncHandler(async (req, res) => {
    const {
        username, email, watchHistory, password, fullname
} = req.body || {}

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

const loginUser = asyncHandler(async (req, res) => {

    const { email, username, password } = req.body || {}

    if (!email && !username) {
        throw new ApiError(400, "Username or Email is required")
    }

    if (!password) {
        throw new ApiError(400, "Password is required")
    }

    const query = []
    if (username) query.push({ username: username.toLowerCase() })
    if (email) query.push({ email: email.toLowerCase() })

    const user = await User.findOne({
        $or: query
    })

    if (!user) {
        throw new ApiError(400, "user not found")
    }

    const isPasswordValid = await user.isPasswordCorrect(password)

    if (!isPasswordValid) {
        throw new ApiError(401, "Invalid password")
    }

    const { refreshToken, accessToken } = await generateaccessAndRefreshToken(user._id)

    const loggedInUser = await User.findById(user._id).select("-password -refreshToken")

    const options = {
        httpOnly: true,
        secure: true
    }

    return res
        .status(200)
        .cookie("accessToken", accessToken, options)
        .cookie("refreshToken", refreshToken, options)
        .json(
            new ApiResponse(200, { user: loggedInUser, refreshToken, accessToken }, "User loggedin successfully")
        )

})


const logOut = asyncHandler(async (req, res) => {

    await User.findByIdAndUpdate(
        req.user._id,
        {
            $unset: {
                    refreshToken: 1
                }
            },
        {
            new: true
        }
    )

    const options = {
        httpOnly: true,
        secure: true
    }

    return res
        .status(200)
        .clearCookie("accessToken", options)
        .clearCookie("refreshToken", options)
        .json(new ApiResponse(200, {}, "User logout successfully"))
})

export { registerUser, loginUser, logOut }

