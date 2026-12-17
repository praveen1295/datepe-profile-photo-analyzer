# DatePe Profile Photo Analyzer

Full-stack **Profile Photo Analyzer** built for the DatePe Frontend Engineer Assignment (including the **Bonus 3-Photo Comparison & Ranking** feature).

## Key Features
1. **Single Photo Analysis (`POST /api/analyze`)**
   - Clear **Suitability Verdict** (`Good & Suitable`, `Usable, But Needs Improvements`, or `Not Suitable`).
   - **Likeability Rating out of 10** with exact weighted breakdown.
   - **Why That Rating** — explains strengths, weaknesses, and any rule caps applied.
   - **Actionable Improvement Plan** — prioritized steps with estimated score lift.
   - **Print / Save Sample Report** button for clean PDF/sample report export.
2. **Bonus: 3-Photo Compare & Rank (`POST /api/analyze-batch`)**
   - Upload 3 photos of yourself, rates each separately out of 10, orders them most-likeable first (`#1`, `#2`, `#3`), and explains why `#1` beats `#2` and `#3`.
   - Zero face recognition or identity claims.
3. **Hybrid Deterministic CV + Optional Vision AI Architecture**
   - Works **100% out-of-the-box without an API key** using `sharp` pixel analysis (resolution, aspect ratio, 3×3 Laplacian sharpness, skin-tone-neutral dynamic range & clipping, center-vs-border background separation, saturation naturalness).
   - Adding `GEMINI_API_KEY` or `OPENAI_API_KEY` in `server/.env` automatically upgrades to **Hybrid Mode**, where Vision AI semantic signals (expression, eye contact, sunglasses, group photo, safety) are cross-checked and bounded by `server/src/services/ruleEngine.js`.

## Scoring Weights (`server/src/config/scoringConfig.js`)
| Signal | Weight |
| --- | ---: |
| Face Visibility & Clarity | 22% |
| Lighting, Sharpness & Resolution | 20% |
| Expression & Eye Contact | 18% |
| Pose, Composition & Framing | 15% |
| Background Cleanliness | 13% |
| Authenticity & Natural Look | 12% |

## Quick Start
Requires **Node.js 18+**.

```bash
# 1. Install all dependencies (root, server, client)
npm run install:all

# 2. (Optional) Configure Hybrid Vision AI
cp server/.env.example server/.env
# Add GEMINI_API_KEY or OPENAI_API_KEY if you want Hybrid AI + CV mode.
# Leave blank to run in Local Deterministic CV Mode.

# 3. Start both Backend (port 5000) & Frontend (port 5173)
npm run dev
```

Open **http://localhost:5173** in your browser.

## Fairness & Ethics
- **Presentation only**: Never scores physical attractiveness, gender, age, ethnicity, or skin tone.
- **Skin-tone-neutral lighting**: Evaluates exposure via luminance dynamic range (`p95 - p05`) and highlight/shadow clipping rather than raw brightness.
- **No face recognition**: Zero biometric embeddings or identity matching.
