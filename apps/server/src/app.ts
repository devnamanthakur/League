import express from "express";
import { type Request, type Response, type Express } from "express";
import cookieParser from "cookie-parser";
import { query } from "./db/pool.ts";
import { errorHandler } from "./middleware/errorhandler.ts";
import authRouter from "./routes/auth.routes.ts";
import savesRouter from "./routes/saves.routes.ts";
import saveMemberRouter from "./routes/saveMember.routes.ts";
import competitionRouter from "./routes/competition.routes.ts";
import fixturesRouter from "./routes/fixtures.routes.ts";
const app: Express = express();
app.use(express.json());
app.use(cookieParser()); // parses the Cookie header into req.cookies

//for checking database connection
app.get("/db-check", async (req: Request, res: Response) => {
  try {
    const result = await query("select now() as time");
    res.json(result.rows[0]);
  } catch (error) {
    console.log("DB check error", error);
    res.status(500).json({ error: "database error" });
  }
});

//testing
app.get("/", (req: Request, res: Response) => {
  res.send("Hello world");
});

//routes
app.use("/auth", authRouter);
app.use("/saves", savesRouter);
app.use("/saveMember", saveMemberRouter);
app.use("/competitions", competitionRouter);
app.use("/fixtures", fixturesRouter);
app.use(errorHandler); //auth routes

export default app;
