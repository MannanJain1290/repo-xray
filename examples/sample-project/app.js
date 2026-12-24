import express from "express";
import { getUser } from "./services/user.js";

const app = express();

export { getUser };
export default app;