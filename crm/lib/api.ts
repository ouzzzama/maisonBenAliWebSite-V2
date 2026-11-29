import { NextRequest, NextResponse } from "next/server";
import { CollectionName } from "./types";
import {
  createRow,
  deleteRow,
  getRow,
  listRows,
  newId,
  updateRow,
} from "./repo";
import type { Row } from "./types";

const PREFIX: Record<CollectionName, string> = {
  leads: "ld",
  clients: "cl",
  bookings: "bk",
  rentals: "cr",
  projects: "pr",
  products: "pd",
  shop: "sh",
  marketplaces: "mp",
  posts: "bl",
  transactions: "tx",
  media: "md",
  emails: "em",
  vehicles: "vh",
  announcements: "an",
  tasks: "tk",
  paperDocs: "dc",
  paperFiles: "pf",
  paperProfile: "pp",
};

const now = () => new Date().toISOString();

/** Adds the ids / references a new row needs when the form omits them. */
export function withDefaults(collection: CollectionName, body: Row): Row {
  const row: Row = { ...body, id: body.id ?? newId(PREFIX[collection]) };
  if (collection === "bookings") row.reference ??= `BK-${Math.floor(2400 + Math.random() * 500)}`;
  if (collection === "rentals") row.reference ??= `CR-${Math.floor(1180 + Math.random() * 300)}`;
  if (collection === "transactions") row.reference ??= `TX-${Math.floor(9850 + Math.random() * 400)}`;
  if ((collection === "projects" || collection === "products" || collection === "posts" || collection === "shop") && !row.slug) {
    row.slug = String(row.title ?? "projet")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\\u0300-\\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
  }
  if (collection === "products") {
    row.published ??= false;
    row.sortOrder ??= 10;
    row.gallery ??= [];
    row.badge ??= null;
  }
  if (collection === "shop") {
    row.published ??= false;
    row.sortOrder ??= 10;
    row.mode ??= "vente";
    row.stock ??= 0;
    row.unit ??= null;
  }
  if (collection === "marketplaces") {
    row.platform ??= "airbnb";
    row.status ??= "draft";
    row.views ??= 0;
    row.contacts ??= 0;
    row.externalUrl ??= null;
    row.productId ??= null;
    row.notes ??= null;
  }
  if (collection === "posts") {
    row.published ??= false;
    row.sortOrder ??= 10;
    row.readMinutes ??= 5;
    row.year ??= new Date().getFullYear();
    row.excerpt ??= "";
    row.content ??= "";
  }
  if (collection === "paperDocs") {
    row.status ??= "DRAFT";
    row.kind ??= "FACTURE";
    row.items ??= [];
    row.taxRate ??= 20;
    row.issueDate ??= now();
    row.clientName ??= "";
    row.clientEmail ??= "";
    row.clientAddress ??= "";
    row.subject ??= "";
    row.notes ??= "";
    if (!row.number) {
      const prefix: Record<string, string> = {
        FACTURE: "FA",
        DEVIS: "DV",
        CONTRAT: "CT",
        RECU: "RC",
        ATTESTATION: "AT",
        BON: "BC",
      };
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
      row.number = `${prefix[String(row.kind)] ?? "DOC"}-${stamp}-${String(Math.floor(Math.random() * 900 + 100))}`;
    }
  }
  if (collection === "paperFiles") {
    row.category ??= "DOCUMENT";
    row.mime ??= "";
    row.size ??= 0;
    row.notes ??= "";
  }
  if (collection === "announcements") {
    row.active ??= true;
    row.badge ??= "Best seller";
    row.ctaLabel ??= "Voir les lancements";
    row.ctaHref ??= "proprietes-projets";
    row.items ??= [];
  }
  if (collection === "tasks") {
    row.pole ??= "COMMERCIAL";
    row.status ??= "TODO";
    row.priority ??= "NORMAL";
    row.assignee ??= "";
    row.description ??= null;
    row.dueAt ??= null;
  }
  if (collection === "media") {
    row.pageSlot ??= "OTHER";
    row.sortOrder ??= 1;
    row.active ??= true;
    row.mimeType ??= "image/jpeg";
    row.filename ??= String(row.url ?? "image.jpg").split("/").pop();
  }
  row.createdAt ??= now();
  return row;
}

export function collectionHandlers(collection: CollectionName) {
  return {
    GET: async () => {
      try {
        return NextResponse.json(await listRows(collection));
      } catch (error) {
        return NextResponse.json(
          { error: "Lecture impossible", detail: String(error) },
          { status: 500 }
        );
      }
    },
    POST: async (request: NextRequest) => {
      try {
        const body = (await request.json()) as Row;
        const created = await createRow(collection, withDefaults(collection, body));
        return NextResponse.json(created, { status: 201 });
      } catch (error) {
        return NextResponse.json(
          { error: "Création impossible", detail: String(error) },
          { status: 400 }
        );
      }
    },
  };
}

type Context = { params: Promise<{ id: string }> };

export function itemHandlers(collection: CollectionName) {
  return {
    GET: async (_request: NextRequest, context: Context) => {
      const { id } = await context.params;
      const row = await getRow(collection, id);
      return row
        ? NextResponse.json(row)
        : NextResponse.json({ error: "Introuvable" }, { status: 404 });
    },
    PATCH: async (request: NextRequest, context: Context) => {
      try {
        const { id } = await context.params;
        const body = (await request.json()) as Row;
        const updated = await updateRow(collection, id, body);
        return updated
          ? NextResponse.json(updated)
          : NextResponse.json({ error: "Introuvable" }, { status: 404 });
      } catch (error) {
        return NextResponse.json(
          { error: "Mise à jour impossible", detail: String(error) },
          { status: 400 }
        );
      }
    },
    DELETE: async (_request: NextRequest, context: Context) => {
      const { id } = await context.params;
      const ok = await deleteRow(collection, id);
      return ok
        ? NextResponse.json({ ok: true })
        : NextResponse.json({ error: "Introuvable" }, { status: 404 });
    },
  };
}
