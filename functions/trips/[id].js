/**
 * Cloudflare Pages Function — /trips/:id
 *
 * For social media crawlers (WhatsApp, iMessage, Slack, Discord, Telegram…):
 *   - Fetches the trip from Supabase using the service role key
 *   - Returns minimal HTML with dynamic og:title / og:description / og:image
 *
 * For regular browsers:
 *   - Falls through to the SPA (index.html)
 *
 * Required environment variables (set in Cloudflare Pages › Settings › Environment variables):
 *   SUPABASE_URL             — e.g. https://xxxxx.supabase.co
 *   SUPABASE_SERVICE_ROLE_KEY — the "service_role" secret key (not the anon key)
 */

const CRAWLERS =
  /whatsapp|facebookexternalhit|facebot|twitterbot|slackbot|telegrambot|discordbot|applebot|linkedinbot|vkshare|iframely|embedly|rogerbot|outbrain|pinterest|w3c_validator/i;

const DEFAULT_IMAGE =
  'https://images.unsplash.com/photo-1542684710-d9ce791b2724?w=1200&h=630&fit=crop&q=85';

const BASE_URL = 'https://plan-it-damn-it.pages.dev';

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtDate(ymd) {
  if (!ymd) return null;
  return new Date(ymd + 'T00:00:00').toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  });
}

export async function onRequestGet(context) {
  const { params, env, request } = context;
  const tripId = params.id;
  const ua = request.headers.get('user-agent') ?? '';

  // Regular browser — let the SPA handle it
  if (!CRAWLERS.test(ua)) {
    return context.next();
  }

  // Social crawler — build dynamic OG response
  const supabaseUrl = env.SUPABASE_URL;
  const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;

  let title = 'A Trip on PlanItDamnIt';
  let description = 'Check out this adventure on PlanItDamnIt.';
  let image = DEFAULT_IMAGE;

  if (supabaseUrl && serviceKey) {
    try {
      const res = await fetch(
        `${supabaseUrl}/rest/v1/trips?id=eq.${tripId}&select=title,location,start_date,end_date,image_url&limit=1`,
        {
          headers: {
            apikey: serviceKey,
            Authorization: `Bearer ${serviceKey}`,
          },
        },
      );
      if (res.ok) {
        const [trip] = await res.json();
        if (trip) {
          title = trip.title;
          const parts = [
            trip.location,
            trip.start_date && trip.end_date
              ? `${fmtDate(trip.start_date)} – ${fmtDate(trip.end_date)}`
              : fmtDate(trip.start_date),
          ].filter(Boolean);
          description = parts.length
            ? parts.join(' · ')
            : 'An upcoming adventure planned on PlanItDamnIt.';
          if (trip.image_url) image = trip.image_url;
        }
      }
    } catch (_) {
      // fall through to defaults
    }
  }

  const pageUrl = `${BASE_URL}/trips/${tripId}`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${esc(title)} · PlanItDamnIt</title>
  <meta name="description" content="${esc(description)}" />

  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="PlanItDamnIt" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:image" content="${esc(image)}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:url" content="${esc(pageUrl)}" />

  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(description)}" />
  <meta name="twitter:image" content="${esc(image)}" />

  <meta http-equiv="refresh" content="0;url=${esc(pageUrl)}" />
</head>
<body>
  <p>Loading <a href="${esc(pageUrl)}">${esc(title)}</a>…</p>
</body>
</html>`;

  return new Response(html, {
    headers: {
      'Content-Type': 'text/html;charset=UTF-8',
      'Cache-Control': 'public, max-age=300', // 5 min cache for preview bots
    },
  });
}
