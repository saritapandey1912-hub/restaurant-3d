/**
 * ============================================================================
 * DENTAL CLINIC CENTRAL CONFIGURATION (DELHI)
 * ============================================================================
 * Replace the bracketed placeholders below with your verified clinic details,
 * doctor credentials, phone/WhatsApp numbers, Google Maps embed link, and
 * patient feedback before publishing.
 * ============================================================================
 */

export const CLINIC_CONFIG = {
  name: '[CLINIC NAME]',
  shortLabel: 'NEW DELHI · DENTAL CARE',
  tagline: 'Modern Clinical & Cosmetic Dentistry in New Delhi',

  assets: {
    dracoDecoderPath: './assets/draco/',
    // Optional custom Draco-compressed GLB tooth sculpture (leave null for procedural glossy tooth)
    heroToothModelUrl: null,
  },

  audio: {
    // Ambient audio stays OFF by default and only starts if the user presses Play Sound
    ambientTrackUrl: null,
    masterVolume: 0.22,
  },

  hero: {
    eyebrow: 'NEW DELHI · CLINICAL & RESTORATIVE DENTISTRY',
    locationBadge: 'NEW DELHI · 28.6139° N, 77.2090° E',
    headline: 'Precision dentistry shaped with quiet clarity',
    subcopy:
      'Calm, evidence-guided dental care in New Delhi—from digital aligner planning and enamel whitening to microscopic endodontics and child-friendly visits.',
    primaryCta: 'Book Appointment',
    secondaryCta: 'Explore Treatments',
    scrollHint: 'Scroll to explore',
  },

  treatmentsSection: {
    eyebrow: '01 · TREATMENTS',
    title: 'Five Focused Disciplines',
    subtitle:
      'Tailored clinical protocols spanning preventive, restorative, orthodontic, and paediatric dental care.',
  },

  treatments: [
    {
      id: 'whitening',
      index: '01',
      category: 'AESTHETIC CARE',
      name: 'Teeth Whitening',
      value: 'Teeth Whitening',
      description:
        'Controlled shade-brightening protocols designed around enamel sensitivity evaluation and custom-fitted home maintenance trays.',
      notes: 'SHADE CONSULTATION · SENSITIVITY CHECK',
      motif: 'whitening',
    },
    {
      id: 'aligners',
      index: '02',
      category: 'ORTHODONTICS',
      name: 'Braces & Aligners',
      value: 'Braces & Aligners',
      description:
        'Clear removable aligner trays alongside conventional and ceramic bracket options mapped from digital intraoral scans.',
      notes: 'DIGITAL SCAN · BITE ALIGNMENT',
      motif: 'aligners',
    },
    {
      id: 'implants',
      index: '03',
      category: 'IMPLANTOLOGY',
      name: 'Dental Implants',
      value: 'Dental Implants',
      description:
        'Single-tooth and multi-unit root replacements planned using 3D CBCT imaging and custom prosthetic crowns.',
      notes: '3D PLANNING · CUSTOM CROWN WORK',
      motif: 'implants',
    },
    {
      id: 'root-canal',
      index: '04',
      category: 'ENDODONTICS',
      name: 'Root Canal Care',
      value: 'Root Canal Care',
      description:
        'Tooth-preserving rotary endodontic cleaning and sealed restoration under rubber-dam isolation and local anaesthesia.',
      notes: 'RUBBER-DAM ISOLATION · ROTARY CARE',
      motif: 'root-canal',
    },
    {
      id: 'kids',
      index: '05',
      category: 'PAEDIATRIC CARE',
      name: 'Kids Dentistry',
      value: 'Kids Dentistry',
      description:
        'Gentle first check-ups, habit guidance, fluoride varnish, and fissure sealants paced at a child’s comfort level.',
      notes: 'PREVENTIVE SEALANTS · GENTLE VISITS',
      motif: 'kids',
    },
  ],

  doctor: {
    eyebrow: '02 · MEET THE CLINICIAN',
    name: 'Dr. [Doctor Full Name]',
    role: '[Lead Dentist & Clinical Director Placeholder]',
    qualifications: '[BDS / MDS Specialty · Dental Council Reg. No. Placeholder]',
    bio: 'Replace this section with Dr. [Doctor Full Name]’s clinical background, university training, areas of daily practice in Delhi, and patient communication philosophy.',
    approachTitle: 'Calm, unhurried chairside communication',
    approachBody:
      'Every consultation begins by walking through clear digital visuals of your scan or radiograph so treatment options, timelines, and alternatives are understood before any procedure begins.',
    highlights: [
      { label: 'CREDENTIALS', value: '[Insert verified degree & registration number]' },
      { label: 'FOCUS AREAS', value: '[Restorative, Cosmetic & Preventive Dentistry]' },
      { label: 'CONSULTATION LANGUAGE', value: 'English / Hindi' },
    ],
  },

  technologySection: {
    eyebrow: '03 · CLINIC TECHNOLOGY & HYGIENE',
    title: 'Sterile Discipline & Digital Clarity',
    body: 'Designed around quiet clinical visibility and documented instrument sterilization between every patient chair change.',
    items: [
      {
        code: 'SCAN 01',
        title: 'Digital Intraoral Scanning',
        description:
          'Optical 3D tooth-surface impressions eliminate conventional putty trays for aligner, crown, and bite records.',
      },
      {
        code: 'IMAGING 02',
        title: '3D CBCT & Digital X-Ray',
        description:
          'Focused cross-sectional diagnostic imaging supports root anatomy review and implant placement planning.',
      },
      {
        code: 'STERILE 03',
        title: 'Class-B Autoclave Sterilization',
        description:
          'Vacuum-cycle Class-B autoclave sterilization and sealed dated pouches prepare handpieces and surgical instruments per visit.',
      },
      {
        code: 'HYGIENE 04',
        title: 'Single-Use & Barrier Protocols',
        description:
          'Disposable suction tips, needles, and surface barriers are replaced and disinfected between every appointment.',
      },
    ],
  },

  reviewsSection: {
    eyebrow: '04 · PATIENT REVIEWS',
    title: 'Patient Feedback Placeholders',
    subtitle:
      'Replace these placeholder cards with verified Google or clinic feedback from real patients before publishing.',
    disclaimer: 'Placeholder samples shown below — no unverified ratings or fabricated patient quotes.',
    items: [
      {
        tag: 'ALIGNERS · PLACEHOLDER',
        quote:
          '"[Replace with a verified patient quote describing the consultation clarity, scheduling, and follow-up experience.]"',
        author: '[Patient Name Placeholder 01]',
        area: '[South Delhi Locality Placeholder]',
      },
      {
        tag: 'ROOT CANAL · PLACEHOLDER',
        quote:
          '"[Replace with a verified patient review covering comfort during the procedure and hygiene standards.]"',
        author: '[Patient Name Placeholder 02]',
        area: '[Central Delhi Locality Placeholder]',
      },
      {
        tag: 'KIDS DENTISTRY · PLACEHOLDER',
        quote:
          '"[Replace with a verified parent review about their child’s check-up or preventive visit.]"',
        author: '[Parent Name Placeholder 03]',
        area: '[Delhi NCR Locality Placeholder]',
      },
    ],
  },

  hours: [
    { days: 'Monday – Saturday', time: '[10:00 AM – 7:30 PM Placeholder]' },
    { days: 'Lunch / Sterilization Break', time: '[2:00 PM – 3:00 PM Placeholder]' },
    { days: 'Sunday', time: '[Closed / Urgent Calls By Appointment]' },
  ],

  contact: {
    addressLine1: '[Clinic Suite / Plot No., Street Name Placeholder]',
    addressLine2: '[Neighbourhood, New Delhi 1100XX · Nearest Metro Placeholder]',
    phone: '+91-98XXX-XXXXX',
    whatsappDigits: '919800000000',
    whatsappMessage: 'Hello, I would like to inquire about a dental appointment in Delhi.',
    email: 'care@clinic-placeholder.in',
    googleMapsQuery: 'New+Delhi,+Delhi,+India',
    googleMapsEmbedUrl:
      'https://maps.google.com/maps?q=Connaught%20Place%2C%20New%20Delhi%2C%20Delhi&t=&z=13&ie=UTF8&iwloc=&output=embed',
    googleMapsDirectUrl: 'https://maps.google.com/?q=New+Delhi+Dental+Clinic',
  },

  booking: {
    eyebrow: '06 · BOOK APPOINTMENT',
    headline: 'Schedule Your Visit',
    subcopy:
      'Submit your preferred treatment and time slot via Netlify Forms—our front desk confirms exact chair availability by phone or WhatsApp.',
    submitLabel: 'Request Appointment',
  },
};
