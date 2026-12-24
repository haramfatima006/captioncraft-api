const GROQ_URL = 'https://api.groq.com/openai/v1/audio/transcriptions'
const MODEL = 'whisper-large-v3-turbo'
const MAX_WORDS_PER_LINE = 4
// Stay under Netlify's 60 second limit so the caller gets a readable error.
const GROQ_TIMEOUT_MS = 50_000

// Groq identifies the format by file extension, and browser recordings often
// arrive without one (e.g. "blob"), so fall back to the MIME type.
const SUPPORTED_EXTENSION = /\.(flac|mp3|mp4|mpeg|mpga|m4a|ogg|wav|webm)$/i
const EXTENSION_BY_TYPE = {
  'audio/flac': 'flac',
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/mp4': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/ogg': 'ogg',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/wave': 'wav',
  'audio/webm': 'webm',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
}

function getCors(req) {
  const allowed = (Netlify.env.get('ALLOWED_ORIGINS') || '*')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean)
  const origin = req.headers.get('origin')
  const headers = {
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Cache-Control': 'no-store',
    Vary: 'Origin',
  }

  if (allowed.includes('*')) {
    headers['Access-Control-Allow-Origin'] = '*'
    return { ok: true, headers }
  }
  if (origin && allowed.includes(origin)) {
    headers['Access-Control-Allow-Origin'] = origin
    return { ok: true, headers }
  }
  return { ok: !origin, headers }
}

function getUploadName(file) {
  if (SUPPORTED_EXTENSION.test(file.name)) return file.name
  const extension = EXTENSION_BY_TYPE[file.type.split(';')[0].trim().toLowerCase()]
  return extension ? `upload.${extension}` : file.name
}

function buildLines(words) {
  const lines = []
  for (let i = 0; i < words.length; i += MAX_WORDS_PER_LINE) {
    const group = words.slice(i, i + MAX_WORDS_PER_LINE)
    lines.push({
      text: group.map((w) => w.word).join(' '),
      start: group[0].start,
      end: group.at(-1).end,
      words: group,
    })
  }
  return lines
}

export default async (req) => {
  const cors = getCors(req)
  const json = (body, status = 200) => Response.json(body, { status, headers: cors.headers })
  const fail = (status, error) => json({ error }, status)

  if (!cors.ok) return fail(403, 'This website is not allowed to use this API.')
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors.headers })
  if (req.method !== 'POST') return fail(405, 'Use POST with a multipart form file upload.')

  const apiKey = Netlify.env.get('GROQ_API_KEY')?.trim()
  if (!apiKey) return fail(500, 'GROQ_API_KEY is not configured.')

  let form
  try {
    form = await req.formData()
  } catch {
    return fail(400, 'Send the file as multipart/form-data.')
  }

  // Prefer the "file" field, but accept a file sent under any other name.
  const file = [form.get('file'), ...form.values()].find((value) => value instanceof File)
  if (!file) return fail(400, 'No file was uploaded. Add it in a form field named "file".')
  if (file.size === 0) return fail(400, 'The uploaded file is empty.')

  const groqForm = new FormData()
  groqForm.append('file', file, getUploadName(file))
  groqForm.append('model', MODEL)
  groqForm.append('response_format', 'verbose_json')
  groqForm.append('timestamp_granularities[]', 'word')
  const language = form.get('language')
  if (typeof language === 'string' && /^[a-z]{2,3}$/i.test(language.trim())) {
    groqForm.append('language', language.trim().toLowerCase())
  }

  let status
  let result
  try {
    const response = await fetch(GROQ_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}` },
      body: groqForm,
      signal: AbortSignal.timeout(GROQ_TIMEOUT_MS),
    })
    status = response.status
    result = await response.json()
  } catch (error) {
    console.error('Groq request failed:', error.name, status ?? 'no response')
    if (error.name === 'TimeoutError') return fail(504, 'Transcription took too long. Try a shorter file.')
    return fail(502, 'Could not get a transcription from Groq. Try again.')
  }

  if (status !== 200) {
    console.error('Groq returned an error:', status, result?.error?.code ?? '')
    if (status === 401 || status === 403) return fail(502, 'Groq rejected the API key. Check GROQ_API_KEY.')
    if (status === 429) return fail(429, 'Groq rate limit reached. Wait a moment and try again.')
    if (status === 413) return fail(413, 'The file is too large for Groq.')
    if (status === 400) return fail(400, result?.error?.message ?? 'Groq could not read this file.')
    return fail(502, 'Groq had a problem transcribing this file. Try again.')
  }

  const words = (result.words ?? [])
    .map(({ word, start, end }) => ({ word: word.trim(), start, end }))
    .filter(({ word }) => word)

  return json({ text: (result.text ?? '').trim(), words, lines: buildLines(words) })
}
