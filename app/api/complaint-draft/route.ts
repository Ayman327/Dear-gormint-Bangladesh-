import { NextRequest, NextResponse } from 'next/server';
import { GEMINI_COMPLAINT_MODEL, getGeminiClient } from '@/lib/gemini-server';
import {
  BANGLADESH_DISTRICTS,
  MINISTRY_CC_EMAIL,
  type IncidentCategory,
  type Severity,
} from '@/lib/bangladesh-data';
import {
  BUMP_TARIFF,
  formatBdt,
  isWithinBangladeshBounds,
  resolveAuthorityForSpot,
} from '@/lib/bump-bill';

const VALID_SEVERITIES = new Set<Severity>(['minor', 'major', 'severe']);
const VALID_CATEGORIES = new Set<IncidentCategory>([
  'crater',
  'waterlogging',
  'manhole',
  'construction',
  'streetlight',
]);

interface ComplaintDraftRequestBody {
  roughNote?: unknown;
  district?: unknown;
  roadName?: unknown;
  severity?: unknown;
  category?: unknown;
  lat?: unknown;
  lng?: unknown;
  outputLanguage?: unknown;
}

function sanitizeLine(input: unknown, maxLen: number): string {
  if (typeof input !== 'string') return '';
  return input.replace(/[\r\n\t]+/g, ' ').trim().slice(0, maxLen);
}

export async function POST(req: NextRequest) {
  let body: ComplaintDraftRequestBody;
  try {
    body = (await req.json()) as ComplaintDraftRequestBody;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request payload.' }, { status: 400 });
  }

  const roughNote = typeof body.roughNote === 'string' ? body.roughNote.trim().slice(0, 600) : '';
  const roadName = sanitizeLine(body.roadName, 140);
  const rawDistrict = sanitizeLine(body.district, 64) || 'Dhaka';
  const matchedDistrict =
    BANGLADESH_DISTRICTS.find((d) => d.name.toLowerCase() === rawDistrict.toLowerCase()) ||
    BANGLADESH_DISTRICTS[0];

  if (roughNote.length < 4 && roadName.length < 2) {
    return NextResponse.json(
      { error: 'Please write a short note (Bangla, Banglish, or English) or a road name first.' },
      { status: 400 }
    );
  }

  const severity: Severity =
    typeof body.severity === 'string' && VALID_SEVERITIES.has(body.severity as Severity)
      ? (body.severity as Severity)
      : 'major';

  const category: IncidentCategory | undefined =
    typeof body.category === 'string' && VALID_CATEGORIES.has(body.category as IncidentCategory)
      ? (body.category as IncidentCategory)
      : undefined;

  const lat =
    typeof body.lat === 'number' && Number.isFinite(body.lat)
      ? body.lat
      : matchedDistrict.lat;
  const lng =
    typeof body.lng === 'number' && Number.isFinite(body.lng)
      ? body.lng
      : matchedDistrict.lng;
  const hasValidCoords = isWithinBangladeshBounds(lat, lng);

  const outputLanguage =
    body.outputLanguage === 'bn'
      ? 'bn'
      : body.outputLanguage === 'bilingual'
        ? 'bilingual'
        : 'en';

  const authority = resolveAuthorityForSpot(
    matchedDistrict.name,
    roadName || roughNote || 'Main Road',
    hasValidCoords ? lat : matchedDistrict.lat
  );

  const mapsLink = hasValidCoords
    ? `https://www.google.com/maps?q=${lat.toFixed(5)},${lng.toFixed(5)}`
    : null;

  const languageDirective =
    outputLanguage === 'bn'
      ? 'Write the formal email subject and body in clear, polite, official Bangladeshi Bangla (প্রমিত বাংলা).'
      : outputLanguage === 'bilingual'
        ? 'Write the formal email in concise professional English followed by a brief Bangla summary paragraph.'
        : 'Write the formal email subject and body in clear, polite, official English appropriate for a Bangladesh government engineering office.';

  const systemInstruction = [
    'You are a civic complaint drafting assistant for Dear Gormint BD (a community road-safety map in Bangladesh).',
    'Convert rough citizen notes written in Bangla, Banglish (Romanized Bengali), or English into a respectful, actionable, formal road-repair complaint email addressed to the matched Bangladesh road authority.',
    languageDirective,
    'Never fabricate injuries, false statistics, or personal contact details not provided by the user.',
    'Keep the email crisp (120–220 words), include exact location details, safety impact for daily commuters/ambulances/motorcycles, and a polite closing asking for inspection and repair.',
    'Also return a concise 1–2 sentence "polishedSummary" suitable for pasting into the public road report notes field.',
  ].join(' ');

  const prompt = [
    `Matched Authority: ${authority.name} (${authority.shortName}) — ${authority.jurisdiction}`,
    `Authority Email: ${authority.email} (CC: ${authority.ccEmail || MINISTRY_CC_EMAIL})`,
    `District / Division: ${matchedDistrict.name} (${matchedDistrict.bnName}), ${matchedDistrict.division} Division`,
    roadName ? `Road / Landmark: ${roadName}` : null,
    category ? `Hazard Category: ${category}` : `Pothole Severity: ${severity} (${formatBdt(BUMP_TARIFF[severity])} satirical tariff)`,
    mapsLink ? `GPS Link: ${mapsLink}` : null,
    `Citizen's rough note (may be Bangla, Banglish, or English):`,
    roughNote || `(No extra note — draft a clear repair request for ${roadName} in ${matchedDistrict.name}.)`,
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: GEMINI_COMPLAINT_MODEL,
      input: prompt,
      system_instruction: systemInstruction,
      generation_config: {
        thinking_level: 'low',
      },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            subject: {
              type: 'string',
              description: 'Formal concise email subject line.',
            },
            body: {
              type: 'string',
              description: 'Polite formal complaint email body ready to send.',
            },
            polishedSummary: {
              type: 'string',
              description: 'Concise 1-2 sentence clean hazard description for the public report.',
            },
          },
          required: ['subject', 'body', 'polishedSummary'],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      return NextResponse.json(
        { error: 'Gemini returned an empty response. Please try again.' },
        { status: 502 }
      );
    }

    let parsed: { subject?: string; body?: string; polishedSummary?: string };
    try {
      parsed = JSON.parse(rawText) as {
        subject?: string;
        body?: string;
        polishedSummary?: string;
      };
    } catch {
      return NextResponse.json(
        { error: 'Could not parse structured draft from Gemini response.' },
        { status: 502 }
      );
    }

    const subject = (parsed.subject || '').trim().slice(0, 200);
    const emailBody = (parsed.body || '').trim().slice(0, 3500);
    const polishedSummary = (parsed.polishedSummary || '').trim().slice(0, 380);

    if (!subject || !emailBody) {
      return NextResponse.json(
        { error: 'Gemini response missed required email subject or body.' },
        { status: 502 }
      );
    }

    const cc = authority.ccEmail || MINISTRY_CC_EMAIL;
    const mailtoUrl = `mailto:${encodeURIComponent(authority.email)}?cc=${encodeURIComponent(
      cc
    )}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(emailBody)}`;

    return NextResponse.json({
      authority,
      to: authority.email,
      cc,
      subject,
      body: emailBody,
      polishedSummary,
      mailtoUrl,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to generate complaint draft.';
    const status =
      message.includes('API_KEY') || message.includes('GEMINI_API_KEY')
        ? 500
        : message.includes('429') || message.includes('RESOURCE_EXHAUSTED')
          ? 429
          : 502;
    return NextResponse.json(
      { error: `AI complaint helper error: ${message}` },
      { status }
    );
  }
}
