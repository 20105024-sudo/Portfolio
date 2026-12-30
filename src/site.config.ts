// Everything you may want to change without touching the design.
export const site = {
  name: 'A. K. M. Rubyat Hasan Apu',
  shortName: 'Rubyat Hasan',
  email: '',            // the address to show in public; while empty, no address appears
  whatsapp: '8801320585717',
  whatsappLabel: '+880 1320-585717',
  location: 'Dhaka, Bangladesh',
};

// Offered on the writing page. Any other tag can be typed there too, and visitors see only tags that have posts.
export const starterTags = ['civil-engineering', 'travel', 'adventure', 'science', 'math', 'digital-drawing', 'research', 'technical-writing'];

// A profile with an empty url is left off the site.
export const profiles = [
  { name: 'ORCID', url: 'https://orcid.org/0009-0001-5497-3460', label: '0009-0001-5497-3460' },
  { name: 'ResearchGate', url: 'https://www.researchgate.net/profile/Akm-Apu', label: 'Akm-Apu' },
  { name: 'Google Scholar', url: '', label: 'Citations' },
  { name: 'LinkedIn', url: 'https://www.linkedin.com/in/rubyat-hasan-ce/', label: 'rubyat-hasan-ce' },
].filter((p) => p.url);

// From Supabase: Project settings > API keys. The publishable key is meant to be public.
// Never put the secret key here.
export const database = {
  url: 'https://brifcnquwfhqvpuqiznu.supabase.co',
  publishableKey: 'sb_publishable_k0ixIHjIEsqT-zqGSLwKlg_UIuIMVXh',
};
