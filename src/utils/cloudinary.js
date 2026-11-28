import { v2 as cloudinary } from 'cloudinary';


// Configuration
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

const uploadOnCloudinary = async (localFielPath) => {
    try {
        if (!localFielPath) {
            const response = await cloudinary.uploader.upload
                (localFielPath, {
                    resource_type: "auto"
                })
            console.log("File as been uploaded successfully", response.url)
            return response
        }
    } catch (error) {
        fs.unlinkSync(localFielPath)
        console.log(error)
        return null
    }
}

export { uploadOnCloudinary }
