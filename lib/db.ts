import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";

const globalForDb = globalThis as typeof globalThis & { labkitDb?: Database.Database };
function openDb() {
  const filename = process.env.DATABASE_PATH || (process.env.VERCEL ? "/tmp/labkit.sqlite" : path.join(process.cwd(), "data", "labkit.sqlite"));
  fs.mkdirSync(path.dirname(filename), { recursive: true });
  const db = new Database(filename);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.exec(`
    CREATE TABLE IF NOT EXISTS equipment (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, category TEXT NOT NULL,
      total_units INTEGER NOT NULL CHECK(total_units >= 0)
    );
    CREATE TABLE IF NOT EXISTS requests (
      id TEXT PRIMARY KEY, student_name TEXT NOT NULL, roll_number TEXT NOT NULL,
      equipment_id TEXT NOT NULL REFERENCES equipment(id), quantity INTEGER NOT NULL CHECK(quantity BETWEEN 1 AND 2),
      borrow_date TEXT NOT NULL, return_date TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('Pending','Approved','Rejected','Returned','Cancelled')),
      created_at TEXT NOT NULL, returned_at TEXT, final_fine INTEGER NOT NULL DEFAULT 0 CHECK(final_fine >= 0)
    );
    CREATE INDEX IF NOT EXISTS idx_requests_roll ON requests(roll_number, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_requests_equipment_status ON requests(equipment_id, status);
    CREATE INDEX IF NOT EXISTS idx_requests_status_due ON requests(status, return_date);
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
  `);
  const count = db.prepare("SELECT COUNT(*) AS n FROM equipment").get() as {n:number};
  if (count.n === 0) {
    const insert = db.prepare("INSERT INTO equipment(id,name,category,total_units) VALUES(?,?,?,?)");
    const seed = [
      ["ARD-UNO","Arduino Uno","Boards",4],["ARD-MEGA","Arduino Mega","Boards",2],["PI-PICO","Raspberry Pi Pico","Boards",3],
      ["DMM-01","Digital Multimeter","Instruments",1],["US-01","Ultrasonic Sensor","Sensors",5],["IR-01","IR Sensor","Sensors",5],
      ["DHT-11","DHT11 Sensor","Sensors",4],["LDR-01","LDR Module","Sensors",4],["SG90-01","SG90 Servo Motor","Components",4],
      ["DC-01","DC Motor","Components",6],["BB-01","Breadboard","Components",10],["JW-01","Jumper Wire Kit","Components",8]
    ];
    const tx = db.transaction(() => seed.forEach(x => insert.run(...x)));
    tx();
  }
  db.prepare("INSERT OR IGNORE INTO settings(key,value) VALUES('today',?)").run(new Date().toISOString().slice(0,10));
  return db;
}
export const db = globalForDb.labkitDb ?? openDb();
if (process.env.NODE_ENV !== "production") globalForDb.labkitDb = db;
export function availableUnits(equipmentId: string) {
  const item = db.prepare("SELECT total_units FROM equipment WHERE id=?").get(equipmentId) as {total_units:number}|undefined;
  if (!item) return 0;
  const used = db.prepare("SELECT COALESCE(SUM(quantity),0) AS n FROM requests WHERE equipment_id=? AND status='Approved'").get(equipmentId) as {n:number};
  return item.total_units - used.n;
}
export function today() {
  return (db.prepare("SELECT value FROM settings WHERE key='today'").get() as {value:string}).value;
}
export function makeId() { return "LK-" + randomUUID().slice(0,8).toUpperCase(); }
