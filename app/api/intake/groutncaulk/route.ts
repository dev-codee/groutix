import { createHash, timingSafeEqual } from "node:crypto";
import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";
import { readQuotePhotos } from "@/lib/quotePhotoUpload";
import { getSubmission, recordSubmission } from "@/lib/submissions";
import { groutCaulkQuoteChecklist } from "@/lib/groutCaulkChecklist";

export const runtime = "nodejs";
export const maxDuration = 60;

const maxPhotosBytes = 3_500_000;
const maxBodyBytes = 3_900_000;
const hash = (value: string) => createHash("sha256").update(value).digest();
const text = (value: unknown, limit: number) => typeof value === "string" ? value.trim().slice(0, limit) : "";

export async function POST(request: Request) {
  const secret = process.env.GROUTNCAULK_INTAKE_SECRET;
  const authorization = request.headers.get("authorization");
  if (!secret) return new Response(null, { status: 503 });
  if (!authorization || !timingSafeEqual(hash(authorization), hash(`Bearer ${secret}`))) {
    return new Response(null, { status: 401 });
  }
  if (!request.headers.get("content-type")?.startsWith("multipart/form-data;")) {
    return new Response(null, { status: 415 });
  }
  const length = Number(request.headers.get("content-length"));
  if (!Number.isFinite(length) || length > maxBodyBytes) return new Response(null, { status: 413 });

  try {
    const form = await request.formData();
    const reference = form.get("requestId");
    const rawDetails = form.get("lead");
    if (typeof reference !== "string" || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(reference) ||
        typeof rawDetails !== "string" || rawDetails.length > 75_000) {
      return new Response(null, { status: 400 });
    }
    const data = JSON.parse(rawDetails);
    const name = text(data?.name, 161);
    const phone = text(data?.phone, 26);
    const email = text(data?.email, 254);
    const address = text(data?.address, 250);
    const service = text(data?.service, 160);
    if (!name || !phone || !email || !address || !service || !["quote", "inspection"].includes(data?.quoteRequestMode)) {
      return new Response(null, { status: 400 });
    }

    const id = new ObjectId(hash(`groutncaulk:${reference.toLowerCase()}`).toString("hex").slice(0, 24));
    if (await getSubmission(id.toHexString())) return NextResponse.json({ saved: true, duplicate: true });

    const photos = form.getAll("photos");
    const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
    if (photos.length > 6 || photos.some(photo => !(photo instanceof File) || !allowedTypes.has(photo.type)) ||
        photos.reduce((total, photo) => total + (photo instanceof File ? photo.size : 0), 0) > maxPhotosBytes) {
      return new Response(null, { status: 400 });
    }
    // Only accept photo files uploaded by the website, never caller-supplied URLs.
    form.delete("uploadedPhotos");
    const categories = form.getAll("photoCategory").map(value => text(value, 120));
    const uploaded = await readQuotePhotos(form, { categories });
    if (!uploaded) return new Response(null, { status: 400 });

    const tenants = Array.isArray(data.tenants) ? data.tenants.slice(0, 5).map((tenant: Record<string, unknown> | null) => ({
      name: text(tenant?.name, 80), phone: text(tenant?.phone, 26), email: text(tenant?.email, 254),
    })).filter((tenant: { name: string; phone: string }) => tenant.name && tenant.phone) : [];
    const time = new Date().toISOString();
    const saved = await recordSubmission({
      type: "quote", name, phone, email, address, service, areas: service,
      agency: text(data.agency, 120) || undefined,
      customerType: data.customerType === "Property Manager / Agent" ? data.customerType : undefined,
      tenants: tenants.length ? tenants : undefined,
      quoteRequestMode: data.quoteRequestMode,
      message: text(data.message, 36_000),
      quoteChecklist: groutCaulkQuoteChecklist(data.checklistAreas, text(data.summaryNotes, 1000)),
      source: "Website",
      sourcePage: "https://groutncaulk.com/",
      leadBrand: "groutncaulk",
      assigned: "", received: time, priority: "Medium",
      photos: uploaded.submissionPhotos,
      photosCount: uploaded.submissionPhotos.length,
      activity: [{ time, actor: "system", action: "Lead created", detail: "Grout & Caulk website" }],
    }, id);
    return saved ? NextResponse.json({ saved: true }) : new Response(null, { status: 503 });
  } catch (error) {
    if (error instanceof SyntaxError) return new Response(null, { status: 400 });
    console.error("Grout & Caulk intake failed", error);
    return new Response(null, { status: 503 });
  }
}
