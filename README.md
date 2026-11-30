# BolSaathi — Voice-First AI Career & Scholarship Assistant (PWA)

BolSaathi is a zero-backend, offline-ready Progressive Web App helping Indian students discover **internships, apprenticeships, entry-level jobs, and scholarships** using natural voice conversations across **Hindi, Hinglish, English (India), Marathi, and Tamil**.

---

## Setup & Running Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in a modern browser. No backend server, `.env` secrets, API keys, or paid services are required.

To create an optimized production PWA build and preview it locally:

```bash
npm run build
npm run preview
```

---

## Key Features & Six Screens

1. **Home**: Large microphone tap target, CSS waveform animation, live **editable** transcript box, voice replay, automatic mixed-language handling (`hi`, `hinglish`, `en`, `mr`, `ta`), text input fallback, two-failure noise recovery prompt, and an interactive **Demo Mode** toggle executing 5 scripted utterances through the live extraction/matching/sandbox pipeline.
2. **Profile**: Editable qualification, field/stream, city/location, state, age, study year, annual family income, opportunity preferences, and stipend preference. Speech-extracted or low-confidence critical fields are visibly flagged as **Unconfirmed** until reviewed.
3. **Discover**: Deterministic eligibility matching (`Matched`, `Not Matched`, `Information Needed`) across 16 fictional Indian listings in `src/data/demo.json`, clear satisfied/unmet/unknown criteria explanations, strict `DEMO DATA – not a live opportunity.` notices, and the **Personalized Career Progression Roadmap** tailored to the student's profile and chosen goal track.
4. **Apply**: Full draft readback of consequential details before any action. Supports `MockSubmissionAdapter` (`SANDBOX – no real application sent.`) gated by explicit confirmation (`Confirm Submission` button or spoken/typed `Yes`/`Haan`/`Confirm`) and safe external portal guidance (`I can't submit this directly. I'll open the official page and guide you step by step.`).
5. **My Applications**: Tracks only user-entered application statuses (`Status unavailable – check official portal.` fallback when blank), interactive document checklists, and local `.ics` calendar deadline reminders.
6. **Interview & Privacy**: One-question-at-a-time interview coach giving supportive feedback on **Clarity**, **Relevance**, and **Structure** (never criticizing accents or grammar), plus explicit local-storage consent, under-18 guardian consent (`Placeholder – needs legal review.`), JSON export, and one-tap data deletion.

Always visible safety notice on every screen: **"Real jobs and scholarships never ask you to pay."**

---

## Browser Support & Known Limitations

- **Speech Recognition (`SpeechProvider`)**: Uses browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`), best supported in Google Chrome and Microsoft Edge on Android and desktop over HTTPS/`localhost`. Browsers without Web Speech API automatically fall back cleanly to the live editable text input and Demo Mode.
- **Text-to-Speech (`TTSProvider`)**: Uses browser `window.speechSynthesis`. When a native Hindi, Marathi, or Tamil voice pack is missing on a user's OS/browser, BolSaathi displays an inline notice and continues rendering native-script text on screen.
- **Demo Data & Sandbox**: All 16 opportunities are marked `is_demo: true` (`DEMO DATA – not a live opportunity.`), and `Verified` badges are strictly suppressed unless `is_demo === false` and hostname matches `*.gov.in`.
- **Offline Storage**: Profile, applications, and roadmap progress persist locally in `localStorage` only after explicit consent (and guardian consent placeholder if age < 18).

---

## Future Production Integration Points

- **BHASHINI ASR / TTS**: Swap `BrowserWebSpeechProvider` and `BrowserSpeechSynthesisProvider` via the `SpeechProvider` and `TTSProvider` interfaces in `src/services/voiceService.ts` to support regional Indian ASR/TTS over BHASHINI APIs.
- **LLM Extraction & NLG**: Replace `FutureLLMExtractorPlaceholder` (`Extractor` interface in `src/services/extractor.ts`) with an LLM extraction layer while keeping deterministic `matcher.ts` eligibility verification authoritative.
- **Live Verified Opportunities**: Feed verified government (`*.gov.in` — NCS, NATS/NAPS, NSP) and vetted employer feeds with `is_demo: false`.
- **Authenticated Submission Adapters**: Implement official portal API adapters conforming to `SubmissionAdapter` (`src/services/submissionAdapter.ts`) alongside explicit readback and confirmation safeguards.

---

## Acceptance Test Checklist

| # | Acceptance Criterion | Result | Notes |
| --- | --- | --- | --- |
| 1 | Zero-backend Vite SPA runs with `npm install && npm run dev` (`< 300 KB` gzipped) | **Pass** | Verified `npm run build` total initial gzipped JS+CSS+HTML = `179.71 KB` (`dist/sw.js` & `dist/manifest.webmanifest` generated). |
| 2 | Six screens + Blue/White/Saffron accessible UI + permanent anti-fraud banner | **Pass** | `Home`, `Profile`, `Discover` (with `CareerRoadmapSection`), `Apply`, `My Applications`, `Interview & Privacy`; `"Real jobs and scholarships never ask you to pay."` rendered globally. |
| 3 | Interchangeable `SpeechProvider` / `TTSProvider`, 5 languages + Hindi greeting + 2-failure recovery + voice check | **Pass** | Tested automatic detection across `hi`, `hinglish`, `en`, `mr`, `ta`; `INITIAL_GREETING`, `FAILURE_RECOVERY_MESSAGE`, and `checkVoiceAvailability` implemented. |
| 4 | `Extractor` never guesses critical fields; missing/low confidence stays Unconfirmed; `"Maine suna: ... Sahi hai?"` | **Pass** | Verified via automated test: missing confidence marks `qualification` & `location` `confirmed: false`; Step 3 (`0.52` conf) flags ₹20L income `Unconfirmed` + `misheardFlag: true`; Step 4 corrects to ₹2L (`confirmed: true`). |
| 5 | Deterministic matching (`Matched`, `Not Matched`, `Information Needed`) across >=15 `demo.json` listings + `Verified` guard | **Pass** | Verified 16 demo items (`is_demo: true`); `isVerifiedGovOpportunity` strictly requires `is_demo === false && *.gov.in`. |
| 6 | Safe Apply (`MockSubmissionAdapter` sandbox + explicit Yes/Confirm + external official guide) | **Pass** | Verified `MockSubmissionAdapter` rejects `explicitConfirmed: false` and issues `SBX-...` receipt only after confirmation; external mode shows exact notice + user-clicked link. |
| 7 | Consent-gated storage, `<18` guardian consent placeholder, view/export/delete, `"Status unavailable – check official portal."` | **Pass** | Verified `isStoragePermitted` blocks age `< 18` without guardian consent (`Placeholder – needs legal review.`) and `getStatusDisplay` returns exact portal fallback. |
| 8 | Live browser microphone capture in Chrome headless sandbox | **Fail** | Browser Web Speech microphone hardware capture cannot run in headless server sandbox; verified via scripted pipeline + editable text fallback. |
