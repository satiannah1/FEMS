# Figma Mockup — User Registration / Signup Form

Use this spec to build the frame in **Figma** (or open `docs/signup-mockup.html` as a visual reference).

## Frame
- **Name**: `Signup / Register`
- **Size**: 1440 × 900 (desktop); add 390 × 844 mobile variant
- **Background**: `#0F1419` with radial gradient `#1A2332` → `#0F1419` (top center)

## Card (center)
- Width: **420px**, padding **32px**
- Fill: `#1A2332`, border `1px #2D3A4F`, radius **12px**

## Components

### Logo block
- Emoji/icon 🔥 48×48
- Title: **TWZ Ltd** — DM Sans 24px Bold `#E8EDF4`
- Subtitle: *Fire Extinguisher Management* — 14px `#8B9CB3`

### Form fields (Auto-layout vertical, gap 16px)
| Label | Input | Notes |
|-------|-------|-------|
| First name | Text | Required |
| Last name | Text | Required |
| Email | Email | Required |
| Password | Password + show toggle | Min 6 chars hint |
| Confirm password | Password | Match validation |
| Role | **Hidden on public signup** — always registers as `user` |

**Input style**: height 44px, bg `#0F1419`, border `#2D3A4F`, radius 8px, focus border `#E85D04`

### Primary button
- Label: **Create account**
- Fill `#E85D04`, text white, height 48px, full width, radius 8px

### Footer link
- *Already have an account?* **Sign in** — link color `#E85D04`

## States to design
1. Default empty
2. Validation errors (red `#DC2F02` under field)
3. Loading (button spinner)
4. Success → redirect to dashboard

## Figma checklist
- [ ] Create color styles: Primary, Surface, Border, Text, Muted, Danger
- [ ] Create text styles: H1, Body, Label, Caption
- [ ] Component: `Input/Default`, `Input/Error`, `Button/Primary`, `Button/Loading`
- [ ] Prototype: Sign in link → Login frame

## HTML reference
Open in browser: `docs/signup-mockup.html`
