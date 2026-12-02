import { lazy } from 'react';

// Maps a template's key (stored in the database) to the React component that draws it.
// Adding a new design = add a component here + an entry in server/src/templates.js.
export const DESIGNS = {
  'wedding-garland': lazy(() => import('./designs/WeddingGarland.jsx')),
  'wedding-carnival': lazy(() => import('./designs/WeddingCarnival.jsx')),
  'wedding-royal': lazy(() => import('./designs/WeddingRoyal.jsx')),
  'birthday-balloons': lazy(() => import('./designs/BirthdayBalloons.jsx')),
  'engagement-ring': lazy(() => import('./designs/EngagementRing.jsx')),
  'anniversary-book': lazy(() => import('./designs/AnniversaryBook.jsx')),
  'corporate-pass': lazy(() => import('./designs/CorporatePass.jsx')),
};

const STYLE_COMPONENTS = {
  photo: lazy(() => import('./generic/PhotoStory.jsx')),
  card: lazy(() => import('./generic/FoldCard.jsx')),
  lights: lazy(() => import('./generic/NightLights.jsx')),
  botanical: lazy(() => import('./generic/Botanical.jsx')),
  scratch: lazy(() => import('./generic/ScratchReveal.jsx')),
  mist: lazy(() => import('./generic/MistMirror.jsx')),
  string: lazy(() => import('./generic/StringLights.jsx')),
};

// Finds the component for a design key, e.g. "birthday-lights" -> Night of Lights
export function designFor(key) {
  return DESIGNS[key] || STYLE_COMPONENTS[String(key).split('-').pop()];
}

export const SWATCH = {
  wedding: 'linear-gradient(135deg, #f3dcd8, #d98a95)',
  birthday: 'linear-gradient(135deg, #ffd84d, #ff4f8b)',
  engagement: 'linear-gradient(135deg, #0f2a2a, #e3c27a)',
  anniversary: 'linear-gradient(135deg, #2a0d16, #5a1a2b 60%, #c9a25a)',
  corporate: 'linear-gradient(135deg, #0d1b3d, #2f6bff)',
};
