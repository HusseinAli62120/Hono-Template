import { createDb } from "../db/index.ts";
import { users } from "../db/schema.ts";
import { factory } from "../lib/factory.ts";
import {
  createItemSchema,
  itemIdParamSchema,
} from "../schemas/items.schema.ts";

export const listItems = factory.defineHandler(async (c) => {
  const db = createDb(c.env.DB);
  const rows = await db
    .select({
      id: users.id,
      userName: users.userName,
      role: users.role,
      createdAt: users.createdAt,
      updatedAt: users.updatedAt,
    })
    .from(users)
    .all();

  return c.json({
    ok: true,
    data: rows,
  });
});

export const getItemById = factory.defineHandler({
  param: itemIdParamSchema,
})((c, { param }) => {
  return c.json({
    ok: true,
    data: { id: param.id },
  });
});

export const createItem = factory.defineHandler({
  json: createItemSchema,
})((c, { json }) => {
  return c.json(
    {
      ok: true,
      data: {
        id: crypto.randomUUID(),
        name: json.name,
        description: json.description,
      },
    },
    201,
  );
});
