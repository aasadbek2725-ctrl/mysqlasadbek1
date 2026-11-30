import { getDatabase } from "@netlify/database";

const db = getDatabase();

const json = (data, status = 200) => Response.json(data, { status });

function parseStudent(body) {
  const ism = String(body?.ism ?? "").trim();
  const familiya = String(body?.familiya ?? "").trim();
  const guruh = String(body?.guruh ?? "").trim();
  const yoshRaw = body?.yosh;
  const yosh = yoshRaw === "" || yoshRaw == null ? null : Number(yoshRaw);

  if (!ism || !familiya) return { error: "Ism va familiya majburiy" };
  if (ism.length > 100 || familiya.length > 100 || guruh.length > 50) {
    return { error: "Maydon juda uzun" };
  }
  if (yosh !== null && (!Number.isInteger(yosh) || yosh < 1 || yosh > 120)) {
    return { error: "Yosh 1 dan 120 gacha butun son bo'lishi kerak" };
  }
  return { value: { ism, familiya, guruh, yosh } };
}

export default async (req, context) => {
  const id = context.params?.id ? Number(context.params.id) : null;
  if (context.params?.id && !Number.isInteger(id)) {
    return json({ error: "Noto'g'ri ID" }, 400);
  }

  try {
    if (req.method === "GET") {
      const rows = await db.sql`
        SELECT id, ism, familiya, guruh, yosh, created_at
        FROM talabalar
        ORDER BY id DESC
      `;
      return json(rows);
    }

    if (req.method === "POST" && id === null) {
      const body = await req.json().catch(() => null);
      const { value, error } = parseStudent(body);
      if (error) return json({ error }, 400);
      const [row] = await db.sql`
        INSERT INTO talabalar (ism, familiya, guruh, yosh)
        VALUES (${value.ism}, ${value.familiya}, ${value.guruh}, ${value.yosh})
        RETURNING id, ism, familiya, guruh, yosh, created_at
      `;
      return json(row, 201);
    }

    if (req.method === "PUT" && id !== null) {
      const body = await req.json().catch(() => null);
      const { value, error } = parseStudent(body);
      if (error) return json({ error }, 400);
      const [row] = await db.sql`
        UPDATE talabalar
        SET ism = ${value.ism}, familiya = ${value.familiya},
            guruh = ${value.guruh}, yosh = ${value.yosh}
        WHERE id = ${id}
        RETURNING id, ism, familiya, guruh, yosh, created_at
      `;
      return row ? json(row) : json({ error: "Topilmadi" }, 404);
    }

    if (req.method === "DELETE" && id !== null) {
      const rows = await db.sql`DELETE FROM talabalar WHERE id = ${id} RETURNING id`;
      return rows.length ? json({ ok: true }) : json({ error: "Topilmadi" }, 404);
    }

    return json({ error: "Method not allowed" }, 405);
  } catch (err) {
    console.error(err);
    return json({ error: "Server xatosi" }, 500);
  }
};

export const config = {
  path: ["/api/talabalar", "/api/talabalar/:id"],
};
