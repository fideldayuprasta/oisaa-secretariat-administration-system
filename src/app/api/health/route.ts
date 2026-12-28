import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json(
    {
      status: "ok",
      service: "ksa-pengajuan-administrasi-ppi-dunia",
      period: "2026/2027",
      timestamp: new Date().toISOString(),
    },
    { status: 200 }
  );
}
