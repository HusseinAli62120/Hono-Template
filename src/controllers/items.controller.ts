import { factory } from "../lib/factory.ts";
import {
  createItemSchema,
  itemIdParamSchema,
} from "../schemas/items.schema.ts";

export const listItems = factory.defineHandler((c) => {
  return c.json({
    ok: true,
    data: [],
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
