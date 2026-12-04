import { v2 as cloudinary } from "cloudinary";
import fs from "fs";

// Configuration
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

const uploadOnCloudinary = async (localFielPath) => {
    try {
        if (!localFielPath) return null;

        const response = await cloudinary.uploader.upload(localFielPath, {
            resource_type: "auto",
        });

        if (fs.existsSync(localFielPath)) fs.unlinkSync(localFielPath);
        return response;
    } catch (error) {
        if (localFielPath && fs.existsSync(localFielPath)) {
            fs.unlinkSync(localFielPath);
        }
        console.log(error);
        return null;
    }
};

export { uploadOnCloudinary };
