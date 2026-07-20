import { NextResponse } from "next/server";
import { getVerifiedScenarios, getCalibrationScore } from "@/lib/scenarios";

export const dynamic = "force-dynamic";

export async function GET() {
  const [calibration, verified] = await Promise.all([
    getCalibrationScore(),
    getVerifiedScenarios(50)
  ]);
  return NextResponse.json({ calibration, verified });
}