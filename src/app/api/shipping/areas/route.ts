import { NextRequest, NextResponse } from "next/server";

const BITESHIP_BASE_URL = "https://api.biteship.com/v1";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const input = searchParams.get("input");

    if (!input || input.length < 3) {
      return NextResponse.json(
        { error: "Input query must be at least 3 characters" },
        { status: 400 }
      );
    }

    const response = await fetch(
      `${BITESHIP_BASE_URL}/maps/areas?countries=ID&input=${encodeURIComponent(input)}`,
      {
        headers: {
          Authorization: `Bearer ${process.env.BITESHIP_API_KEY}`,
          "Content-Type": "application/json",
        },
      }
    );

    if (!response.ok) {
      const errorData = await response.json();
      return NextResponse.json(
        { error: errorData.error || "Failed to fetch areas" },
        { status: response.status }
      );
    }

    const data = await response.json();
    
    return NextResponse.json({
      success: true,
      areas: data.areas || [],
    });
  } catch (error) {
    console.error("Error fetching shipping areas:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
