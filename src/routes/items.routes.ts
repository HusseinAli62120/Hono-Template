import { Hono } from "hono";
import type { AppEnv } from "../types/app.ts";
import {
  createItem,
  getItemById,
  listItems,
} from "../controllers/items.controller.ts";

const itemsRoutes = new Hono<AppEnv>();

itemsRoutes.get("/", listItems);
itemsRoutes.get("/:id", getItemById);
itemsRoutes.post("/", createItem);

export default itemsRoutes;
