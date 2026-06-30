const BITESHIP_API_KEY = "biteship_test.eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJuYW1lIjoiR2VzYW5ncGxleCIsInVzZXJJZCI6IjY5ODZkNmJkM2U5YzRkOTRlMjYwMGYwZiIsImlhdCI6MTc4MDA0Mjk5M30.o3MeUxJw4-ni1CjbfzUSc3sy6eT8sPNnsr5ckhTvqMU";
const BITESHIP_BASE_URL = "https://api.biteship.com/v1";

async function test() {
  const ratesPayload = {
    origin_postal_code: 16436,
    destination_postal_code: 40111,
    couriers: "ninja",
    items: [
      {
        name: "Test Product",
        description: "Test Product",
        value: 10000,
        quantity: 1,
        weight: 1000,
        length: 10,
        width: 10,
        height: 5,
      }
    ]
  };

  const res = await fetch(`${BITESHIP_BASE_URL}/rates/couriers`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${BITESHIP_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(ratesPayload),
  });

  const data = await res.json();
  console.log(JSON.stringify(data, null, 2));
}

test();
