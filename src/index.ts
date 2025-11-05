import express, { Request, Response } from "express";
import dotenv from "dotenv";
import cors from "cors";
import connectDB from "./DB/db";
import authRoutes from "./Routes/auth.routes";
import projectRoutes from "./Routes/project.routes";
import postRoutes from "./Routes/post.routes";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req: Request, res: Response) => {
  res.send("VisitFix backend is running ");
});

// Add auth routes
app.use("/api/auth", authRoutes);
// Add project routes
app.use("/api/projects", projectRoutes);
// Add post routes
app.use("/api/posts", postRoutes);

const PORT: number = parseInt(process.env.PORT || "5000", 10);

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
});