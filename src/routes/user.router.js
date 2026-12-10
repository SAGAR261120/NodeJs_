import { Router } from "express";
import { registerUser, loginUser, logOut, refreshAccessToken, changeUserPassword, getCurrentUser, updateAccountDetails, updateUserAvatar, updateUserCoverImage, getWatchHistory, getUserChannelprofile } from "../controllers/user.controller.js";
import { upload } from "../middlewares/multer.middleware.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

router.route("/register").post(
    upload.fields([
        { name: "avtar", maxCount: 1 },
        { name: "coverImage", maxCount: 1 },
    ]),
    registerUser
);

router.route("/login").post(
    loginUser
)

router.route("/logout").post(
    verifyJWT,
    logOut
)

router.route("/refresh-token").post(
    refreshAccessToken
)

router.route("/change-password").post(
    verifyJWT,
    changeUserPassword
)

router.route("/curent-user").post(
    verifyJWT,
    getCurrentUser
)

router.route("/update-account-details").patch(
     verifyJWT,
    updateAccountDetails
)

router.route("/update-avatar").patch(
     verifyJWT,
     upload.single("avtar"),
     updateUserAvatar
)

router.route("/update-coverImage").patch(
     verifyJWT,
     upload.single("coverImage"),
     updateUserCoverImage
)

router.route("/c/:username").get(
     verifyJWT,
     getUserChannelprofile
)


router.route("/watchHistory").get(
     verifyJWT,
     getWatchHistory
)


export default router;
