// Reusable invitation designs. Each one is:
//  - key: the React component that draws it (client/src/invitations/registry.js)
//  - field_schema: the fields the admin can edit, so a design is customised without code changes
//  - default_details / default_theme: starting values for a new event
// Field types: text, textarea, date, time, number, url, image, images, list (with sub-fields)

const when = {
  group: 'Date and place',
  fields: [
    { key: 'date', label: 'Date', type: 'date', required: true },
    { key: 'time', label: 'Start time', type: 'time' },
    { key: 'venueName', label: 'Venue name', type: 'text' },
    { key: 'venueAddress', label: 'Venue address', type: 'textarea' },
    { key: 'mapUrl', label: 'Map link (Google Maps etc.)', type: 'url' },
  ],
};

const schedule = (label = 'Programme') => ({
  key: 'schedule',
  label,
  type: 'list',
  fields: [
    { key: 'time', label: 'Time', type: 'time' },
    { key: 'title', label: 'What happens', type: 'text' },
    { key: 'place', label: 'Where', type: 'text' },
  ],
});

const extras = {
  group: 'Guest information',
  fields: [
    { key: 'dressCode', label: 'Dress code', type: 'text' },
    { key: 'notes', label: 'Notes for guests', type: 'textarea' },
    { key: 'contactName', label: 'RSVP contact name', type: 'text' },
    { key: 'contactPhone', label: 'RSVP contact phone', type: 'text' },
  ],
};

export const TEMPLATES = [
  {
    key: 'wedding-garland',
    category: 'wedding',
    name: 'Floral Garland',
    description: 'A garland of flowers and leaves with a 3D envelope opening. No religious symbols, suits every faith.',
    field_schema: [
      {
        group: 'Couple',
        fields: [
          { key: 'hostLine', label: 'Opening line', type: 'text' },
          { key: 'partner1', label: 'First partner (short name)', type: 'text', required: true },
          { key: 'partner1Full', label: 'First partner (full name)', type: 'text' },
          { key: 'partner2', label: 'Second partner (short name)', type: 'text', required: true },
          { key: 'partner2Full', label: 'Second partner (full name)', type: 'text' },
          { key: 'message', label: 'Invitation message', type: 'textarea' },
          { key: 'photo', label: 'Couple photo', type: 'image' },
        ],
      },
      when,
      { group: 'Schedule', fields: [schedule('The day')] },
      extras,
    ],
    default_details: {
      hostLine: 'Together with their families',
      partner1: 'Aria',
      partner1Full: 'Aria Menon',
      partner2: 'Samuel',
      partner2Full: 'Samuel Clarke',
      message: 'joyfully invite you to celebrate their marriage and the beginning of their life together',
      photo: '',
      date: '2027-02-13',
      time: '16:00',
      venueName: 'The Glasshouse Gardens',
      venueAddress: '12 Rosewood Lane, Riverside',
      mapUrl: '',
      schedule: [
        { time: '16:00', title: 'Ceremony', place: 'Garden lawn' },
        { time: '17:30', title: 'Drinks and photos', place: 'Orangery terrace' },
        { time: '19:00', title: 'Dinner and dancing', place: 'The Glasshouse' },
      ],
      dressCode: 'Festive formal',
      notes: 'Vegetarian, vegan and halal menus are available. Tell us what you need.',
      contactName: 'Aria',
      contactPhone: '+1 555 555 0142',
    },
    default_theme: { primary: '#3b1530', accent: '#a67a2e', background: '#f3dcd8', flower: '#d98a95', leaf: '#6f8f72' },
  },
  {
    key: 'wedding-royal',
    category: 'wedding',
    name: 'Royal Wedding',
    description: 'Your picture hangs as framed art on a spot-lit palace wall; tap and the camera moves into the painting, then the names appear in gold.',
    field_schema: [
      {
        group: 'Couple',
        fields: [
          { key: 'hostLine', label: 'Opening line', type: 'text' },
          { key: 'partner1', label: 'First partner (short name)', type: 'text', required: true },
          { key: 'partner1Full', label: 'First partner (full name)', type: 'text' },
          { key: 'partner2', label: 'Second partner (short name)', type: 'text', required: true },
          { key: 'partner2Full', label: 'Second partner (full name)', type: 'text' },
          { key: 'message', label: 'Invitation message', type: 'textarea' },
        ],
      },
      {
        group: 'Photos',
        fields: [
          { key: 'heroPhoto', label: 'Main picture (hangs as framed art, then fills the screen)', type: 'image' },
          { key: 'gallery', label: 'Our moments (photo gallery)', type: 'images' },
        ],
      },
      when,
      { group: 'Schedule', fields: [schedule('Celebrations')] },
      extras,
    ],
    default_details: {
      hostLine: 'Together with their families',
      partner1: 'Aarav',
      partner1Full: 'Aarav Sharma',
      partner2: 'Diya',
      partner2Full: 'Diya Kapoor',
      message: 'request the pleasure of your company as we begin our journey together',
      heroPhoto: 'stock:royal-couple-art',
      gallery: ['stock:royal-bouquet', 'stock:royal-roses', 'stock:royal-mehndi', 'stock:royal-venue'],
      date: '2027-11-20',
      time: '18:00',
      venueName: 'The Royal Palace Gardens',
      venueAddress: '1 Palace Road, Jaipur',
      mapUrl: '',
      schedule: [
        { time: '11:00', title: 'Mehndi and haldi', place: 'Palace courtyard' },
        { time: '18:00', title: 'Wedding ceremony', place: 'Palace gardens' },
        { time: '20:30', title: 'Reception and dinner', place: 'Grand hall' },
      ],
      dressCode: 'Traditional festive',
      notes: 'Vegetarian, vegan and Jain menus are available.',
      contactName: 'Sharma family',
      contactPhone: '+1 555 555 0131',
    },
    default_theme: { primary: '#5b1220', accent: '#d4a857', background: '#fbf5ea', petal: '#b3122e', wall: '#efd3cc' },
  },
  {
    key: 'wedding-carnival',
    category: 'wedding',
    name: 'Wedding Carnival',
    description: 'A pastel garden carnival: curtains part and the illustrated couple walk in hand in hand. Upload your own couple picture to replace the illustration.',
    field_schema: [
      {
        group: 'Couple',
        fields: [
          { key: 'headline', label: 'Sign heading', type: 'text' },
          { key: 'partner1', label: 'Groom / first partner', type: 'text', required: true },
          { key: 'partner2', label: 'Bride / second partner', type: 'text', required: true },
          { key: 'message', label: 'Invitation message', type: 'textarea' },
          { key: 'backgroundPhoto', label: 'Background picture (optional, replaces the drawn scene)', type: 'image' },
          { key: 'groomPhoto', label: 'Groom picture, cut-out PNG facing right (optional, walks in from the left)', type: 'image' },
          { key: 'bridePhoto', label: 'Bride picture, cut-out PNG facing left (optional, walks in from the right)', type: 'image' },
          { key: 'couplePhoto', label: 'Or one couple picture, cut-out PNG (optional)', type: 'image' },
          { key: 'themeNote', label: 'Theme note on the sign', type: 'text' },
        ],
      },
      when,
      { group: 'Schedule', fields: [schedule('The celebration')] },
      extras,
    ],
    default_details: {
      headline: 'Wedding Carnival',
      partner1: 'Ishaan',
      partner2: 'Meera',
      message: 'Join us for an afternoon of music, food stalls, games and love as we begin our forever.',
      backgroundPhoto: '',
      groomPhoto: '',
      bridePhoto: '',
      couplePhoto: '',
      themeNote: 'Theme: any shade of pink',
      date: '2027-06-24',
      time: '13:00',
      venueName: 'Rosewood Gardens & Lawns',
      venueAddress: '14 Lake View Road, Udaipur',
      mapUrl: '',
      schedule: [
        { time: '13:00', title: 'Welcome drinks and carnival games', place: 'Garden lawns' },
        { time: '15:00', title: 'Wedding ceremony under the arches', place: 'Main lawn' },
        { time: '17:00', title: 'Food stalls, music and dancing', place: 'Carnival court' },
      ],
      dressCode: 'Festive, any shade of pink',
      notes: 'Vegetarian and vegan food stalls all afternoon.',
      contactName: 'Meera',
      contactPhone: '+1 555 555 0188',
    },
    default_theme: { primary: '#3b1f2b', accent: '#c9a35a', background: '#f6ede3', blush: '#ecc6bf', sage: '#a8bfa5', outfit: '#d6427a' },
  },
  {
    key: 'birthday-balloons',
    category: 'birthday',
    name: 'Balloon Party',
    description: 'Floating 3D balloons you can pop, and a cake whose candles guests blow out.',
    field_schema: [
      {
        group: 'Birthday',
        fields: [
          { key: 'name', label: 'Birthday person', type: 'text', required: true },
          { key: 'age', label: 'Age they are turning', type: 'number' },
          { key: 'message', label: 'Message', type: 'textarea' },
          { key: 'photo', label: 'Photo', type: 'image' },
        ],
      },
      when,
      { group: 'Schedule', fields: [schedule('Party plan')] },
      extras,
    ],
    default_details: {
      name: 'Maya',
      age: 30,
      message: 'Join us for cake, games and dancing under the city lights.',
      photo: '',
      date: '2027-03-20',
      time: '18:00',
      venueName: 'Lantern Rooftop',
      venueAddress: '48 Harbour Street, 9th floor',
      mapUrl: '',
      schedule: [
        { time: '18:00', title: 'Welcome drinks', place: 'Rooftop bar' },
        { time: '19:30', title: 'Dinner and cake', place: 'Garden tables' },
        { time: '21:00', title: 'Dancing', place: 'Main deck' },
      ],
      dressCode: 'Bright colours welcome',
      notes: 'Your company is the only present needed.',
      contactName: 'Jordan',
      contactPhone: '+1 555 555 0177',
    },
    default_theme: { primary: '#1d1a4f', accent: '#ff4f8b', background: '#ffd84d', balloon1: '#ff4f8b', balloon2: '#3dc6ff', balloon3: '#7c5cff' },
  },
  {
    key: 'engagement-ring',
    category: 'engagement',
    name: 'The Ring',
    description: 'A real-time 3D ring that guests can spin, with light catching the gold and the stone.',
    field_schema: [
      {
        group: 'Couple',
        fields: [
          { key: 'partner1', label: 'First partner', type: 'text', required: true },
          { key: 'partner2', label: 'Second partner', type: 'text', required: true },
          { key: 'headline', label: 'Headline', type: 'text' },
          { key: 'message', label: 'Message', type: 'textarea' },
          { key: 'photo', label: 'Couple photo', type: 'image' },
        ],
      },
      when,
      { group: 'Schedule', fields: [schedule('Evening')] },
      extras,
    ],
    default_details: {
      partner1: 'Leah',
      partner2: 'Omar',
      headline: 'are engaged',
      message: 'We said yes. Join our families for an evening of food, music and celebration.',
      photo: '',
      date: '2027-01-23',
      time: '19:00',
      venueName: 'The Orchard House',
      venueAddress: '3 Willow Road, Greenhill',
      mapUrl: '',
      schedule: [
        { time: '19:00', title: 'Welcome', place: 'Courtyard' },
        { time: '19:45', title: 'Ring ceremony and toasts', place: 'Main hall' },
        { time: '20:30', title: 'Dinner and music', place: 'Main hall' },
      ],
      dressCode: 'Evening wear',
      notes: 'Children are very welcome.',
      contactName: 'Leah',
      contactPhone: '+1 555 555 0163',
    },
    default_theme: { primary: '#f4efe6', accent: '#e3c27a', background: '#0f2a2a', stone: '#bfe3ff' },
  },
  {
    key: 'anniversary-book',
    category: 'anniversary',
    name: 'Memory Book',
    description: 'A 3D photo book whose pages turn, counting up the years together.',
    field_schema: [
      {
        group: 'Couple',
        fields: [
          { key: 'partner1', label: 'First partner', type: 'text', required: true },
          { key: 'partner2', label: 'Second partner', type: 'text', required: true },
          { key: 'years', label: 'Years together', type: 'number' },
          { key: 'since', label: 'Married since (year)', type: 'text' },
          { key: 'message', label: 'Message', type: 'textarea' },
          { key: 'photos', label: 'Photos for the book', type: 'images' },
        ],
      },
      when,
      { group: 'Schedule', fields: [schedule('Evening')] },
      extras,
    ],
    default_details: {
      partner1: 'Ruth',
      partner2: 'David',
      years: 25,
      since: '2002',
      message: 'Twenty-five years of love, laughter and family. Celebrate with us.',
      photos: [],
      date: '2027-04-17',
      time: '18:30',
      venueName: 'Maple Hall',
      venueAddress: '77 Chestnut Avenue, Old Town',
      mapUrl: '',
      schedule: [
        { time: '18:30', title: 'Drinks', place: 'Terrace' },
        { time: '19:30', title: 'Dinner', place: 'Maple Hall' },
        { time: '21:00', title: 'Our first dance, again', place: 'Ballroom' },
      ],
      dressCode: 'Smart',
      notes: '',
      contactName: 'Hannah (our daughter)',
      contactPhone: '+1 555 555 0119',
    },
    default_theme: { primary: '#5a1a2b', accent: '#c9a25a', background: '#2a0d16', paper: '#f6efe6' },
  },
  {
    key: 'corporate-pass',
    category: 'corporate',
    name: 'Event Pass',
    description: 'A 3D event badge that tilts with the pointer, with agenda, speakers and calendar file.',
    field_schema: [
      {
        group: 'Event',
        fields: [
          { key: 'companyName', label: 'Company', type: 'text', required: true },
          { key: 'eventName', label: 'Event name', type: 'text', required: true },
          { key: 'tagline', label: 'Tagline', type: 'textarea' },
          { key: 'logo', label: 'Company logo', type: 'image' },
        ],
      },
      {
        group: 'Date and place',
        fields: [
          { key: 'date', label: 'Date', type: 'date', required: true },
          { key: 'time', label: 'Start time', type: 'time' },
          { key: 'endTime', label: 'End time', type: 'time' },
          { key: 'venueName', label: 'Venue name', type: 'text' },
          { key: 'venueAddress', label: 'Venue address', type: 'textarea' },
          { key: 'mapUrl', label: 'Map link', type: 'url' },
        ],
      },
      {
        group: 'Agenda and speakers',
        fields: [
          schedule('Agenda'),
          {
            key: 'speakers',
            label: 'Speakers',
            type: 'list',
            fields: [
              { key: 'name', label: 'Name', type: 'text' },
              { key: 'role', label: 'Role', type: 'text' },
            ],
          },
        ],
      },
      extras,
    ],
    default_details: {
      companyName: 'Northwind Labs',
      eventName: 'Future of Work Summit 2027',
      tagline: 'One day of talks, demos and conversations about how teams will work next.',
      logo: '',
      date: '2027-05-12',
      time: '09:00',
      endTime: '17:30',
      venueName: 'Harbour Convention Centre, Hall B',
      venueAddress: '1 Pier Road, Bayside',
      mapUrl: '',
      schedule: [
        { time: '09:00', title: 'Registration and coffee', place: 'Foyer' },
        { time: '10:00', title: 'Keynote: Teams in 2030', place: 'Hall B' },
        { time: '11:30', title: 'Product demos', place: 'Demo floor' },
        { time: '13:00', title: 'Lunch', place: 'Terrace' },
        { time: '14:00', title: 'Panel: Hybrid that works', place: 'Hall B' },
        { time: '16:30', title: 'Networking drinks', place: 'Terrace' },
      ],
      speakers: [
        { name: 'Priya Raman', role: 'CEO, Northwind Labs' },
        { name: 'Tomás Ortega', role: 'Head of Research' },
        { name: 'Grace Okafor', role: 'VP People' },
      ],
      dressCode: 'Business casual',
      notes: 'Bring photo ID for registration.',
      contactName: 'Events team',
      contactPhone: '+1 555 555 0100',
    },
    default_theme: { primary: '#0d1b3d', accent: '#2f6bff', background: '#eef2fb', highlight: '#19d3a2' },
  },
];

/* ---------- four designs per event type ----------
   The reusable styles (Photo Story, Gold Foil Card, Night of Lights, Botanical Wreath) take each event
   type's own fields from its original design, so switching between designs keeps the customer's details. */
const BASE = { wedding: 'wedding-garland', engagement: 'engagement-ring', birthday: 'birthday-balloons', anniversary: 'anniversary-book', corporate: 'corporate-pass' };

const STYLES = {
  photo: {
    name: 'Photo Story',
    description: 'Real photography: your photo is revealed through an opening circle, the camera glides in, then a photo gallery.',
    theme: { primary: '#2d1b36', accent: '#d8b26a', background: '#faf5f7' },
  },
  card: {
    name: 'Gold Foil Card',
    description: 'A folded ivory card with a gold-foil monogram that opens in 3D, with shimmering gold lettering.',
    theme: { primary: '#2d1b36', accent: '#c9a35a', background: '#f3e4ea', paper: '#fffaf4', rose: '#d6537a' },
  },
  lights: {
    name: 'Night of Lights',
    description: 'A plum night sky full of glowing 3D lanterns that light up when the guest taps.',
    theme: { ink: '#f7eff9', accent: '#d8b26a', background: '#1c0f24', glow: '#ffb35c' },
  },
  scratch: {
    name: 'Scratch Reveal',
    description: 'Interactive: guests scratch a gold-foil circle with a finger or the mouse to reveal the date, then confetti bursts.',
    theme: { primary: '#2d1b36', accent: '#c9a35a', background: '#f6e9ee', rose: '#d6537a' },
  },
  mist: {
    name: 'Misty Mirror',
    description: 'Interactive: your photo waits behind frosted glass with water droplets; guests wipe the mist away to reveal it.',
    theme: { primary: '#2d1b36', accent: '#d8b26a', background: '#faf5f7' },
  },
  string: {
    name: 'String Lights',
    description: 'Interactive: guests pull a cord and strings of fairy lights switch on bulb by bulb over a night courtyard.',
    theme: { ink: '#f7eff9', accent: '#d8b26a', background: '#1c0f24', bulb: '#ffc46b' },
  },
  botanical: {
    name: 'Botanical Wreath',
    description: 'A blush and sage wreath of leaves and blooms grows around the names.',
    theme: { primary: '#3b1530', accent: '#c9a35a', background: '#fbf3f3', leaf: '#8fae95', flower: '#e8a1ae' },
  },
};

const PHOTOS = {
  wedding: { heroPhoto: 'stock:royal-bouquet', gallery: ['stock:royal-roses', 'stock:royal-venue'] },
  engagement: { heroPhoto: 'stock:royal-mehndi', gallery: ['stock:royal-roses', 'stock:royal-venue'] },
  birthday: { heroPhoto: 'stock:birthday-hero', gallery: ['stock:birthday-candles'] },
  anniversary: { heroPhoto: 'stock:anniversary-hero', gallery: ['stock:anniversary-couch'] },
  corporate: { heroPhoto: 'stock:corporate-hero', gallery: ['stock:corporate-audience'] },
};

const PLAN = {
  wedding: ['card', 'scratch', 'mist'],
  engagement: ['photo', 'card', 'lights', 'scratch', 'mist'],
  birthday: ['photo', 'lights', 'card', 'scratch', 'string'],
  anniversary: ['photo', 'card', 'botanical', 'mist', 'string'],
  corporate: ['photo', 'card', 'lights', 'string'],
};
const WITH_PHOTOS = ['photo', 'mist'];

const photoFields = {
  group: 'Photos',
  fields: [
    { key: 'heroPhoto', label: 'Main photo (revealed when the invitation opens)', type: 'image' },
    { key: 'gallery', label: 'Photo gallery', type: 'images' },
  ],
};

for (const [category, styles] of Object.entries(PLAN)) {
  const base = TEMPLATES.find((t) => t.key === BASE[category]);
  for (const style of styles) {
    const st = STYLES[style];
    TEMPLATES.push({
      key: `${category}-${style}`,
      category,
      name: st.name,
      description: st.description,
      field_schema: WITH_PHOTOS.includes(style) ? [...base.field_schema, photoFields] : base.field_schema,
      default_details: WITH_PHOTOS.includes(style) ? { ...base.default_details, ...PHOTOS[category] } : { ...base.default_details },
      default_theme: { ...st.theme },
    });
  }
}

// The design each event type's sample invitation uses
export const FEATURED = Object.values({ ...BASE, wedding: 'wedding-royal' });
