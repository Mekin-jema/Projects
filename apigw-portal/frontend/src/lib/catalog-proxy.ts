const backendUrl = process.env.BACKEND_URL ?? "http://localhost:8000";

export async function proxyCatalogRequest(path: string, search = ""): Promise<Response> {
  try {
    const response = await fetch(new URL(`${path}${search}`, backendUrl), {
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
    return new Response(response.body, {
      status: response.status,
      headers: {
        "Content-Type": response.headers.get("content-type") ?? "application/json",
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return Response.json(
      { error: { code: "BACKEND_UNAVAILABLE", message: "The catalog service is unavailable." } },
      { status: 502 },
    );
  }
}
