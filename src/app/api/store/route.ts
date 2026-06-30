import { promises as fs } from "fs";
import path from "path";
import { NextRequest, NextResponse } from "next/server";

const dataDirectory = path.join(process.cwd(), "data");
const dataFile = path.join(dataDirectory, "dynamic-form-store.json");

type StorePayload = {
  forms: unknown[];
  submissions: unknown[];
  users?: unknown[];
  templates?: unknown[];
};

const emptyStore: StorePayload = {
  forms: [],
  submissions: [],
  users: [],
  templates: [],
};

async function readStore() {
  try {
    const raw = await fs.readFile(dataFile, "utf8");
    return JSON.parse(raw) as StorePayload;
  } catch {
    return emptyStore;
  }
}

async function writeStore(payload: StorePayload) {
  await fs.mkdir(dataDirectory, { recursive: true });
  await fs.writeFile(dataFile, JSON.stringify(payload, null, 2));
}

export async function GET() {
  const store = await readStore();
  return NextResponse.json(store);
}

export async function POST(request: NextRequest) {
  const payload = (await request.json()) as StorePayload;
  await writeStore({
    forms: Array.isArray(payload.forms) ? payload.forms : [],
    submissions: Array.isArray(payload.submissions) ? payload.submissions : [],
    users: Array.isArray(payload.users) ? payload.users : [],
    templates: Array.isArray(payload.templates) ? payload.templates : [],
  });

  return NextResponse.json({ ok: true });
}
