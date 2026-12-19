# [CLINIC NAME] — New Delhi Dental Clinic Website

An immersive, dark-editorial 3D single-page website for a dental clinic in New Delhi built with **Vite**, **Three.js (WebGL + GLSL shaders)**, **GSAP + ScrollTrigger**, and **Lenis**.

## Visual System & Architecture
- **Palette**: Deep Navy (`#0B1220`) base with calm Aqua (`#4FD1C5`) accents.
- **Desktop 3D Scene**: Sculpted glossy abstract tooth geometry with soft optical rings, floating light particles, smooth spline camera travel, subtle bloom, and film grain.
- **Mobile-First Lightweight Fallback**: Mobile / touch viewports (`<= 900px` or coarse pointer) automatically bypass heavy WebGL and display a fast CSS/SVG deep-navy & aqua abstract tooth composition.
- **Audio**: Ambient audio controller stays **OFF by default** until toggled by the user.

## Sections
1. **Hero** — Clinic headline, Delhi coordinates, primary booking CTA, and 3D abstract tooth (lightweight SVG fallback on phones).
2. **Treatments** — Teeth Whitening, Braces & Aligners, Dental Implants, Root Canal Care, Kids Dentistry.
3. **Meet Dr. [Name]** — Placeholder clinician profile, qualifications, and care approach.
4. **Clinic Technology & Hygiene** — Digital intraoral scanning, 3D CBCT & X-ray, Class-B autoclave sterilization, and single-use barrier protocols.
5. **Patient Reviews** — Clearly labeled placeholder cards ready for verified patient feedback.
6. **Opening Hours & Location** — Delhi clinic schedule, contact placeholders, and embedded Google Maps frame.
7. **Book Appointment Form** — Configured with **Netlify Forms** (`name="appointment-booking"`, `data-netlify="true"`, honeypot protection) collecting Name, Phone, Treatment, and Preferred Time.
8. **Floating WhatsApp Button** — Fixed quick-chat CTA at bottom-right.

## Commands
```bash
pnpm install
pnpm dev      # Local dev server
pnpm build    # Production bundle in dist/
pnpm preview  # Preview production build
```

## Replacing Placeholders
Update `[CLINIC NAME]`, doctor name/qualifications, phone/WhatsApp digits, address, hours, Google Maps URL, and verified patient reviews inside `src/config/clinic.js` and `index.html`.
