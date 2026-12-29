import { NextResponse } from "next/server";

export function POST() {
  return NextResponse.json({ error: "Not available in static mode" }, { status: 404 });
}
