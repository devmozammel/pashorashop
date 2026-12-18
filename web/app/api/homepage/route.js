import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { apiError } from "@/lib/error-handler";


export const dynamic = "force-dynamic";

export async function GET(req) {
    try {
        const config = await prisma.homepageConfig.findFirst();
        return NextResponse.json(
            { ok: true, data: config },
            {
                headers: {
                    "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
                },
            }
        );
    } catch (error) {
        return apiError(error, "Get Public Homepage Config");
    }
}
