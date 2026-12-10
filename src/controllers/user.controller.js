import { asyncHandler } from "../utils/asyncHandler.js"
import { ApiError } from "../utils/ApiError.js"
import { User } from "../models/users.models.js"
import { uploadOnCloudinary } from "../utils/cloudinary.js"
import { ApiResponse } from "../utils/ApiResponse.js"
import jwt from "jsonwebtoken"
import mongoose from "mongoose";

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

const refreshAccessToken = asyncHandler(async (req, res) => {

    const incomingRefreshToken = req.cookie.refreshToken || req.body.refreshToken

    if (!incomingRefreshToken) {
        throw new ApiError(401, "Unauthorized request")
    }
    try {

        const decodedToken = jwt.verify(incomingRefreshToken, process.env.REFRESH_TOKEN_SECRET)

        const user = await User.findById(decodedToken._id)

        if (!user) {
            throw new ApiError(401, "Invalid refresh token")
        }

        if (incomingRefreshToken !== user.refreshToken) {
            throw new ApiError(401, "Refresn token is invalid or used")
        }

        const options = {
            httpOnly: true,
            secure: true
        }

        const { newRefreshToken, newAccessToken } = generateaccessAndRefreshToken(user._id)

        return res
            .status(200)
            .cookie("accessToken", newAccessToken, options)
            .cookie("refreshToken", newRefreshToken, options)
            .json(
                new ApiResponse(200, { accessToken: newRefreshToken, refreshToken: newAccessToken }, "Access token refresh")
            )

    }
    catch (error) {
        throw new ApiError(401, error?.message || "Invalid access token")
    }


})

const changeUserPassword = asyncHandler(async (req, res) => {

    const { oldPassword, newPassword, confirmPassword } = req.body


    const user = await User.findById(req.user._id)

    const isOldPasswordCorrect = await user.isPasswordCorrect(oldPassword)

    if (!isOldPasswordCorrect) {
        new ApiError(400, "Invalid Old password")
    }

    if (newPassword !== confirmPassword) {
        new ApiError(400, "New password & confirm password should be same")
    }

    req.password = newPassword
    await user.save({ validateBeforeSave: false })

    return res
        .status(200)
        .json(new ApiResponse(200, {}, "Password change successfully"))


})

const getCurrentUser = asyncHandler(async (req, res) => {
    return res
        .status(200)
        .json(new ApiResponse(200, { res.user }, "User fetch successfully"))

})

const updateAccountDetails = asyncHandler(async (req, res) => {
    const { username, email, fullname } = res.body
    const user = await User.findByIdAndUpdate(req.user._id,
        {
            fullname: fullname,
            email: email,
            username: username
        },
        {
            new: true
        }).select("-password -refreshToken")

    return res
        .status(200)
        .json(new ApiResponse(200, user, "User updated successfully"))

})

const updateUserAvatar = asyncHandler(async (req, res) => {
    const avatarFilePath = req.file.path

    if (!avatarFilePath) {
        throw new ApiError(400, "Avatar file is missing")
    }

    const updateAvatar = await uploadOnCloudinary(avatarFilePath)

    if (!updateAvatar?.url) {
        throw new ApiError(400, "Error while uploading avatar")
    }

    const user = User.findByIdAndUpdate(req.user._id,
        {
            $set: {
                avtar: updateAvatar?.url
            }
        },
        {
            new: true
        }).select("-password -refreshToken")

    return res
        .status(200)
        .json(new ApiResponse(200, user, "Avatar updated successfully"))

})

const updateUserCoverImage = asyncHandler(async (req, res) => {
    const coverImageFilePath = req.file.path

    if (!coverImageFilePath) {
        throw new ApiError(400, "Cover Image file is missing")
    }

    const updatecoverImage = await uploadOnCloudinary(coverImageFilePath)

    if (!updatecoverImage?.url) {
        throw new ApiError(400, "Error while uploading Cover Image")
    }

    const user = User.findByIdAndUpdate(req.user._id,
        {
            $set: {
                coverImage: updatecoverImage?.url
            }
        },
        {
            new: true
        }).select("-password -refreshToken")

    return res
        .status(200)
        .json(new ApiResponse(200, user, "Cover Image updated successfully"))

})

const getUserChannelprofile = asyncHandler(async (req, res) => {

    const { username } = req?.params

    if (!username?.trim()) {
        throw new ApiError(400, "Invalid request")
    }

    const channel = await User.aggregate([
        {
            $match:
            {
                username: username?.toLowerCase() // $match is used to find/filter documents based on a condition in a MongoDB collection.
            }
        },
        {
            $lookup:
            {
                from: "subscriptions", // The from property tells MongoDB which collection you want to get data from (join with).
                localField: "_id", // MongoDB goes to the Users collection and takes username _id.
                foreignField: "channel",// Now MongoDB goes to the Subscriptions collection and searches for records where: channel === "localField id"
                as: "subscribers" // MongoDB stores those matching records in a new array called subscribers
            }
        },
        {
            $lookup:
            {
                from: "subscriptions",
                localField: "_id",
                foreignField: "subscriber",
                as: "subscribedTo"
            },
        },
        {
            $addFields:
            {
                subscribersCount: {
                    $size: "$subscribers"
                },
                channelSubscribedToCount: {
                    $size: "$subscribedTo"
                },
                isSubscribed: {
                    $cond: {
                        if: { $in: [req.user?._id, "$subscribers.subscriber"] },
                        then: true,
                        else: false
                    }
                }
            }
        },
        {
            $project:
            {
                username: 1,
                fullname: 1,
                email: 1,
                avatar: 1,
                coverImage: 1,
                subscribersCount: 1,
                channelSubscribedToCount: 1,
                isSubscribed: 1

            }
        }



    ])

    if (!channel?.length) {
        throw new ApiError(400, "Channel not exist")
    }

    return res
        .status(200)
        .json(new ApiResponse(200, channel[0], "Channel profile fetched successfully"))
})

const getWatchHistory =  asyncHandler(async (req, res) => {

    const user = await User.aggregate([
        {
        $match :{
           _id : new mongoose.Types.ObjectId(req.user._id)
        }
    },
    {
        $lookup :{
            from : "videos", // The from property tells MongoDB which collection you want to get data from (join with).
            localField : "watchHistory", // MongoDB goes to the Users collection and takes (match id) watchHistory.
            foreignField : "_id",// Now MongoDB goes to the videos collection and searches for records where: videos _id === "localField watchHistory"
            as : "watchHistoryVideos", // MongoDB stores those matching records in a new array called watchHistoryVideos
            pipeline: [
{
            $lookup :{
            from : "user",
            localField : "owner", 
            foreignField : "_id",
            as : "owner", 
            pipeline: [{
                $project:{
                    fullname:1,
                    username:1,
                    avatar:1,
                }
            }]
            }
}
            ]
        }
    }
    ])

    return res
    .status(200)
    .json(new ApiResponse(200 , user[0].watchHistory , "WatchHistory fetch successfully."))

})


export {
    registerUser,
    loginUser,
    logOut,
    refreshAccessToken,
    changeUserPassword,
    getCurrentUser,
    updateAccountDetails,
    updateUserAvatar,
    updateUserCoverImage,
    getUserChannelprofile,
    getWatchHistory
}

