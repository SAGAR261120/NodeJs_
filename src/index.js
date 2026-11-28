// import mongoose from "mongoose";
// import { DB_NAME } from "./constants.js";
import "dotenv/config";
import { app } from "./app.js";
import connectDB from "./db/index.js";

const PORT = process.env.PORT || 8000;

const startServer = async () => {
    try {
        await connectDB();

        app.on("error", (error) => {
            console.log("Server Error:", error);
        });

        const server = app.listen(PORT, () => {
            console.log(`Server is running on port ${PORT}`);
        });

        server.on("error", (error) => {
            console.log("Server Error:", error);
        });

    } catch (error) {
        console.log("Error while connecting to MongoDB:", error);
        process.exit(1);
    }
};

startServer();

// (async () => {
//   try {
//     await mongoose.connect(`${process.env.MONGO_BD_URI}/${DB_NAME}`);
//     app.on("error", (err) => {
//       console.log("Error while connecting to MongoDB", err);
//       throw err;
//     });
//     app.listen(process.env.PORT, () => {
//       console.log(`Server is running on port ${process.env.PORT}`);
//     });
//   } catch (error) {
//     console.log("Error while connecting to MongoDB", error);
//   }
// })();
