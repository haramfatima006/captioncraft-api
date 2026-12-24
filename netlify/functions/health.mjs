const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Cache-Control': 'no-store',
}

export default async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers })

  return Response.json(
    { ok: true, groqConfigured: Boolean(Netlify.env.get('GROQ_API_KEY')?.trim()) },
    { headers },
  )
}
