// Your name, links and projects. Everything marked "Placeholder" still needs your words.
//
// Per project:
//   site    where the "Visit site" button goes
//   image   screenshot for the card (path relative to screen/); without it a cover is drawn
//   embed   true to show the live site on the project page (the site must allow iframes;
//           YouTube, GitHub and LinkedIn don't)
//   year    optional

export const profile = {
  name: 'Matthew Dong',
  role: 'Student · University of Illinois Urbana-Champaign',
  intro: 'I build things for the web. Here are a few projects I’ve worked on.',
  about:
    'Placeholder. A few sentences about you: what you study, what kind of work you like, and what you’re looking for next.',
  links: [
    { label: 'GitHub', href: 'https://github.com' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com' },
    { label: 'Email', href: 'mailto:you@example.com' },
  ],
};

const placeholder = {
  overview: 'Placeholder. What problem does this solve, and who uses it? Two or three sentences.',
  role: 'Placeholder. What you built yourself, how big the team was, and how long it took.',
  highlights: [
    'A result with a number, e.g. “cut page load from 3 s to 0.8 s”.',
    'The hardest technical problem and how you solved it.',
    'Something you’d do differently next time.',
  ],
};

export const projects = [
  {
    id: 'farmhelp',
    title: 'FarmHelp',
    site: 'https://farmhelp-two.vercel.app/farmHelp.html#home',
    blurb: 'An AI assistant for Illinois corn and soybean farmers.',
    tags: ['AI assistant', 'Crop models', 'Farm news'],
    image: 'img/farmhelp.jpg',
    embed: true,
    overview:
      'Farmers ask questions like what to plant this year or how much income to expect, and the assistant checks crop yield, economics and market trend models to give a clear answer. The site also has farm news and prices, a jargon buster, and a farmer profile so answers fit each farm.',
    role: placeholder.role,
    highlights: placeholder.highlights,
  },
  {
    id: 'two',
    title: 'Project Two',
    site: 'https://github.com',
    year: '2025',
    blurb: 'Placeholder developer-tools project. Links to GitHub for now.',
    tags: ['Developer tools', 'Git', 'API'],
    cover: { layout: 'code', accent: '#3fb950' },
    ...placeholder,
  },
  {
    id: 'three',
    title: 'Project Three',
    site: 'https://www.linkedin.com',
    year: '2025',
    blurb: 'Placeholder social project. Links to LinkedIn for now.',
    tags: ['Social', 'Search', 'Mobile'],
    cover: { layout: 'profile', accent: '#3b8fe8' },
    ...placeholder,
  },
];
