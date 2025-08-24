require("dotenv").config();
const express = require("express");
const cors = require("cors");

const connectDB = require("./config/database");
const { configureCloudinary } = require("./config/cloudinary");
const environmentRoutes = require("./routes/environmentRoutes");

const app = express();
const PORT = process.env.PORT || 3000;

const corsOptions = {
  origin: "*",
  methods: "GET,HEAD,PUT,PATCH,POST,DELETE",
  credentials: true,
};

app.use(cors(corsOptions));
app.use(express.json());

connectDB();
configureCloudinary();

// Routes
app.use("/environments", environmentRoutes);

// Health check route
app.get("/", (req, res) => {
  res.json({ message: "Server is running!" });
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
