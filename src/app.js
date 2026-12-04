import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
// Router
import userRoute from "./routes/user.router.js";

const app = express();

// handel cors-origin
app.use(
    cors({
        origin: process.env.CORS_ORIGIN,
        credentials: true,
    })
);

// Configuration Responce API
app.use(express.json({ limit: "20kb" }));
app.use(express.urlencoded({ extended: true, limit: "20kb" }));
app.use(express.static("Public"));
app.use(cookieParser());

// Routers
app.use("/api/v1/users", userRoute);

export { app };
