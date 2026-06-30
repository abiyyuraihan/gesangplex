import { NextRequest, NextResponse } from "next/server";

const BITESHIP_BASE_URL = "https://api.biteship.com/v1";
const INSURANCE_RATE = 0.005; // 0.5% of item value

interface ShippingItem {
  name: string;
  description?: string;
  value: number;
  length: number;
  width: number;
  height: number;
  weight: number;
  quantity: number;
}

interface RatesRequestBody {
  origin_postal_code: string;
  destination_postal_code: string;
  items: ShippingItem[];
  couriers?: string;
}

export async function POST(request: NextRequest) {
  try {
    const body: RatesRequestBody = await request.json();

    const { origin_postal_code, destination_postal_code, items, couriers } = body;

    if (!origin_postal_code || !destination_postal_code || !items || items.length === 0) {
      return NextResponse.json(
        { error: "Missing required fields: origin_postal_code, destination_postal_code, items" },
        { status: 400 }
      );
    }

    // Calculate total item value for insurance
    const totalValue = items.reduce((sum, item) => sum + (item.value * item.quantity), 0);
    const insuranceCost = Math.ceil(totalValue * INSURANCE_RATE);

    const response = await fetch(`${BITESHIP_BASE_URL}/rates/couriers`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.BITESHIP_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        origin_postal_code: parseInt(origin_postal_code),
        destination_postal_code: parseInt(destination_postal_code),
        items,
        couriers: couriers || "jne,jnt,sicepat,anteraja,ninja",
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      return NextResponse.json(
        { error: errorData.error || "Failed to fetch rates" },
        { status: response.status }
      );
    }

    const data = await response.json();

    // Add insurance cost to each pricing option
    const pricingWithInsurance = data.pricing?.map((pricing: {
      courier_code: string;
      courier_name: string;
      shipping_type: string;
      price: number;
      duration: string;
      [key: string]: unknown;
    }) => ({
      ...pricing,
      insurance_cost: insuranceCost,
      total_price: pricing.price + insuranceCost,
    })) || [];

    return NextResponse.json({
      success: true,
      origin_postal_code,
      destination_postal_code,
      insurance_cost: insuranceCost,
      insurance_rate: INSURANCE_RATE,
      pricing: pricingWithInsurance,
    });
  } catch (error) {
    console.error("Error fetching shipping rates:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
