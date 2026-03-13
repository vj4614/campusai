import anthropic
import base64
import json
import re
import io
from config import get_settings
from models.schemas import TimetableParseResponse, SubjectCreate, ClassificationResult, FileTypeEnum

# Predefined colors for subjects
SUBJECT_COLORS = [
    "#7c5cfc", "#22d3ee", "#22c55e", "#f97316",
    "#f43f5e", "#e879f9", "#fbbf24", "#3b82f6",
]


def get_client() -> anthropic.Anthropic:
    return anthropic.Anthropic(api_key=get_settings().anthropic_api_key)


# ─── Timetable Parsing ───────────────────────────────────────

async def parse_timetable(
    file_bytes: bytes,
    mime_type: str,
    semester: int = 1,
) -> TimetableParseResponse:
    """
    Send timetable to Claude and extract subjects.
    Uses claude-3-5-sonnet for accuracy on complex layouts.
    """
    client = get_client()

    # Build content — image or PDF
    if mime_type.startswith("image/"):
        content = [
            {
                "type": "image",
                "source": {
                    "type": "base64",
                    "media_type": mime_type,
                    "data": base64.b64encode(file_bytes).decode(),
                },
            },
            {
                "type": "text",
                "text": TIMETABLE_PROMPT,
            },
        ]
    else:
        # For PDF/text, extract text first (handled by caller or inline)
        text_content = file_bytes.decode("utf-8", errors="ignore")[:8000]
        content = [{"type": "text", "text": f"Timetable content:\n\n{text_content}\n\n{TIMETABLE_PROMPT}"}]

    response = client.messages.create(
        model="claude-3-5-sonnet-20241022",
        max_tokens=2000,
        messages=[{"role": "user", "content": content}],
    )

    raw_text = response.content[0].text
    subjects = _parse_timetable_json(raw_text, semester)

    return TimetableParseResponse(
        subjects=subjects,
        raw_text_preview=raw_text[:500],
    )


TIMETABLE_PROMPT = """
You are extracting subjects from a college timetable.
Return ONLY valid JSON — no explanation, no markdown, no backticks.

JSON format:
{
  "subjects": [
    {
      "code": "CS301",
      "name": "Data Structures and Algorithms",
      "short_name": "DSA",
      "credits": 4,
      "slot_info": "MON 9AM, WED 11AM, FRI 9AM"
    }
  ]
}

Rules:
- Extract ONLY academic subjects (not labs listed separately unless they have unique codes)
- code: use the subject code if visible, else create a 2-4 letter abbreviation
- name: full subject name
- short_name: 2-4 letter abbreviation shown on cards
- credits: credit hours if visible, else null
- slot_info: when/where the class meets, as a string
- Deduplicate — each subject appears once
"""


def _parse_timetable_json(raw: str, semester: int) -> list[SubjectCreate]:
    # Extract JSON from response
    match = re.search(r'\{[\s\S]*\}', raw)
    if not match:
        return []
    try:
        data = json.loads(match.group())
        subjects = []
        for i, s in enumerate(data.get("subjects", [])):
            subjects.append(SubjectCreate(
                code=s.get("code", f"SUB{i+1}"),
                name=s.get("name", "Unknown Subject"),
                short_name=s.get("short_name", s.get("code", "SUB")[:3]),
                credits=s.get("credits"),
                slot_info=s.get("slot_info"),
                color=SUBJECT_COLORS[i % len(SUBJECT_COLORS)],
                semester=semester,
            ))
        return subjects
    except Exception:
        return []


# ─── File Classification ─────────────────────────────────────

async def classify_file(
    file_bytes: bytes,
    filename: str,
    mime_type: str,
    subject_list: list[dict],
) -> ClassificationResult:
    """
    Classify a file using Claude Haiku (fast + cheap).
    Returns subject, file type, deadlines, summary.
    """
    client = get_client()

    # Prepare subject list string for context
    subjects_str = "\n".join(
        f"- {s['code']}: {s['name']} ({s.get('short_name', '')})"
        for s in subject_list
    ) or "No subjects available — use best guess."

    # Extract text from file
    extracted_text = await _extract_text(file_bytes, mime_type)

    # Build prompt
    prompt = CLASSIFICATION_PROMPT.format(
        subjects_str=subjects_str,
        filename=filename,
        mime_type=mime_type,
        extracted_text=extracted_text[:3500],
    )

    # For images, send as vision; for text, send as text
    if mime_type.startswith("image/"):
        content = [
            {
                "type": "image",
                "source": {
                    "type": "base64",
                    "media_type": mime_type,
                    "data": base64.b64encode(file_bytes).decode(),
                },
            },
            {"type": "text", "text": prompt},
        ]
    else:
        content = [{"type": "text", "text": prompt}]

    response = client.messages.create(
        model="claude-haiku-4-5-20251001",
        max_tokens=1000,
        messages=[{"role": "user", "content": content}],
    )

    return _parse_classification_json(response.content[0].text, filename)


CLASSIFICATION_PROMPT = """You are classifying an academic file for a college student.
Return ONLY valid JSON — no explanation, no markdown, no backticks.

Student's subjects:
{subjects_str}

File info:
- Filename: {filename}
- Type: {mime_type}
- Content preview: {extracted_text}

Return this exact JSON:
{{
  "subject_code": "the matching subject code, or UNKNOWN if cannot determine",
  "file_type": "one of: notes, assignment, lab, question_paper, notice, other",
  "confidence": 0.0,
  "deadlines": [
    {{"date": "YYYY-MM-DD", "label": "description", "time": "23:59:00"}}
  ],
  "summary": "one sentence describing this file",
  "suggested_filename": "clean human-readable filename without extension"
}}

Rules:
- confidence: 0.0-1.0 (how certain you are about subject_code)
- deadlines: extract any due dates, submission dates, exam dates mentioned. Empty array if none.
- summary: max 15 words
- suggested_filename: descriptive, no special chars except underscore/hyphen
"""


def _parse_classification_json(raw: str, filename: str) -> ClassificationResult:
    match = re.search(r'\{[\s\S]*\}', raw)
    if not match:
        return _default_classification(filename)
    try:
        data = json.loads(match.group())
        return ClassificationResult(
            subject_code=data.get("subject_code", "UNKNOWN"),
            subject_name=None,
            file_type=FileTypeEnum(data.get("file_type", "other")),
            confidence=float(data.get("confidence", 0.0)),
            deadlines=data.get("deadlines", []),
            summary=data.get("summary", "Uploaded file"),
            suggested_filename=data.get("suggested_filename", filename.rsplit(".", 1)[0]),
        )
    except Exception:
        return _default_classification(filename)


def _default_classification(filename: str) -> ClassificationResult:
    return ClassificationResult(
        subject_code="UNKNOWN",
        subject_name=None,
        file_type=FileTypeEnum.other,
        confidence=0.0,
        deadlines=[],
        summary="Could not classify this file",
        suggested_filename=filename.rsplit(".", 1)[0],
    )


# ─── Text Extraction ─────────────────────────────────────────

async def _extract_text(file_bytes: bytes, mime_type: str) -> str:
    """Extract readable text from file for classification context."""
    try:
        if mime_type == "application/pdf":
            import fitz  # PyMuPDF
            doc = fitz.open(stream=file_bytes, filetype="pdf")
            text = ""
            for page in doc[:5]:  # Max 5 pages
                text += page.get_text()
            return text[:4000]

        elif mime_type.startswith("image/"):
            # For images, Claude Vision handles it directly — return empty
            return "(image — Claude Vision will analyze)"

        elif mime_type == "text/plain":
            return file_bytes.decode("utf-8", errors="ignore")[:4000]

        elif "word" in mime_type:
            # Basic extraction for .docx
            import zipfile
            import xml.etree.ElementTree as ET
            with zipfile.ZipFile(io.BytesIO(file_bytes)) as z:
                with z.open("word/document.xml") as f:
                    tree = ET.parse(f)
                    return " ".join(t.text or "" for t in tree.iter("{http://schemas.openxmlformats.org/wordprocessingml/2006/main}t"))[:4000]
    except Exception:
        pass
    return ""
