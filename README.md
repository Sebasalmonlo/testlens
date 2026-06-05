# TestLens

TestLens is a local-first QA tool that converts MP4 workflow recordings into structured QA documentation.

It extracts screenshots from a recording, sends them to an OpenAI-compatible API, renders editable test cases, and exports CSV or Markdown.

## Requirements

- Node.js
- npm
- An OpenAI-compatible API endpoint with a vision-capable model

## Setup

```bash
npm install
```

Update `.env`:

```env
OPENAI_API_KEY=
OPENAI_BASE_URL=
OPENAI_MODEL=
```

Examples:

```env
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_MODEL=gpt-4.1-mini
```

```env
OPENAI_BASE_URL=http://localhost:11434/v1
OPENAI_MODEL=llava
```

## Run

```bash
npm run dev
```

Open the Vite URL shown in the terminal.

## Use

1. Upload an MP4 workflow recording.
2. Add optional workflow notes.
3. Generate the QA repository.
4. Edit title, category, or expected result in the table.
5. Export CSV or Markdown.

Generated files are written under `generated/exports`. Uploaded videos and generated frames stay local and are ignored by git.
