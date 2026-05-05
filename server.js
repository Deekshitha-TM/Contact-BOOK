const path = require("path");
const express = require("express");
const sqlite3 = require("sqlite3");

const app = express();
const PORT = process.env.PORT || 3000;
const dbPath = path.join(__dirname, "contacts.db");
const db = new sqlite3.Database(dbPath);

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS contacts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT NOT NULL
    )
  `);
});

function dbAll(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (error, rows) => {
      if (error) reject(error);
      else resolve(rows);
    });
  });
}

function dbRun(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function runCallback(error) {
      if (error) reject(error);
      else resolve({ id: this.lastID, changes: this.changes });
    });
  });
}

app.get("/contacts", async (_req, res) => {
  try {
    const contacts = await dbAll("SELECT id, name, email, phone FROM contacts ORDER BY id DESC");
    res.json(contacts);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch contacts" });
  }
});

app.post("/contacts", async (req, res) => {
  const { name, email, phone } = req.body;
  if (!name || !email || !phone) {
    return res.status(400).json({ error: "Name, email and phone are required" });
  }

  try {
    const result = await dbRun("INSERT INTO contacts (name, email, phone) VALUES (?, ?, ?)", [
      name.trim(),
      email.trim(),
      phone.trim(),
    ]);
    const contacts = await dbAll("SELECT id, name, email, phone FROM contacts WHERE id = ?", [result.id]);
    return res.status(201).json(contacts[0]);
  } catch (error) {
    if (String(error.message).includes("UNIQUE")) {
      return res.status(409).json({ error: "Email already exists" });
    }
    return res.status(500).json({ error: "Failed to add contact" });
  }
});

app.put("/contacts/:id", async (req, res) => {
  const { id } = req.params;
  const { name, email, phone } = req.body;
  if (!name || !email || !phone) {
    return res.status(400).json({ error: "Name, email and phone are required" });
  }

  try {
    const result = await dbRun("UPDATE contacts SET name = ?, email = ?, phone = ? WHERE id = ?", [
      name.trim(),
      email.trim(),
      phone.trim(),
      id,
    ]);
    if (!result.changes) {
      return res.status(404).json({ error: "Contact not found" });
    }
    const contacts = await dbAll("SELECT id, name, email, phone FROM contacts WHERE id = ?", [id]);
    return res.json(contacts[0]);
  } catch (error) {
    if (String(error.message).includes("UNIQUE")) {
      return res.status(409).json({ error: "Email already exists" });
    }
    return res.status(500).json({ error: "Failed to update contact" });
  }
});

app.delete("/contacts/:id", async (req, res) => {
  const { id } = req.params;
  try {
    const result = await dbRun("DELETE FROM contacts WHERE id = ?", [id]);
    if (!result.changes) {
      return res.status(404).json({ error: "Contact not found" });
    }
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: "Failed to delete contact" });
  }
});

app.get("/{*path}", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`Contact Book running at http://localhost:${PORT}`);
});
