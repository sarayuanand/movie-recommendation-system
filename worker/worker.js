// Cloudflare Worker: hides your TMDB API key from visitors.
// It forwards any request to TMDB, attaching your secret key server-side.
// Deploy this once; your frontend calls this worker instead of TMDB directly.

export default {
  async fetch(request, env) {
    // CORS preflight
    if (request.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
        },
      });
    }

    const url = new URL(request.url);
    const tmdbUrl = new URL("https://api.themoviedb.org/3" + url.pathname);

    // copy through any query params the frontend sent (query, page, etc.)
    url.searchParams.forEach((value, key) => tmdbUrl.searchParams.set(key, value));

    // attach the secret key + default language — never sent to the browser
    tmdbUrl.searchParams.set("api_key", env.TMDB_API_KEY);
    if (!tmdbUrl.searchParams.has("language")) {
      tmdbUrl.searchParams.set("language", "en-US");
    }

    const tmdbResponse = await fetch(tmdbUrl.toString());
    const body = await tmdbResponse.text();

    return new Response(body, {
      status: tmdbResponse.status,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
      },
    });
  },
};