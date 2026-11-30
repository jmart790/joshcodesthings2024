// The Resume tab on the options screen (from the May 2026 resume PDF in public/)

export const RESUME_PDF = '/Resume_Joshua_Martinez.pdf';

export const resume = {
  name: 'Joshua Martinez',
  role: 'Senior Front End Developer',
  summary:
    'Senior Front End Software Engineer with 6+ years of experience building scalable, accessible, and high-performing web applications for enterprise, B2B, healthcare, and automotive brands. Strong expertise in React, Next.js, Vue/Nuxt, TypeScript, design systems, accessibility, performance optimization, and cross-functional delivery.',
  skills: [
    {
      group: 'Front End',
      items: ['React', 'Next.js', 'Vue / Nuxt', 'TypeScript', 'JavaScript', 'HTML', 'CSS / SASS', 'Tailwind']
    },
    { group: 'Craft', items: ['Accessibility / WCAG', 'Responsive Design', 'Design Systems', 'Storybook', 'UX / UI'] },
    { group: 'Testing', items: ['Cypress', 'Jest', 'Unit / E2E', 'Code Reviews'] },
    { group: 'Tools', items: ['Git', 'Jira', 'Figma', 'Webpack', 'Contentful', 'GitHub Copilot', 'AI Agents'] }
  ],
  education: [
    { school: 'Florida International University', detail: 'B.S. Information Technology, Software Development' },
    { school: 'Wyncode Academy', detail: 'Fullstack Developer Certificate' }
  ]
};

export const contacts = [
  { label: 'LinkedIn', value: 'linkedin.com/in/joshualeemartinez', href: 'https://www.linkedin.com/in/joshualeemartinez' },
  { label: 'GitHub', value: 'github.com/jmart790', href: 'https://github.com/jmart790' },
  { label: 'Email', value: 'JoshuaLeeMartinez@gmail.com', href: 'mailto:JoshuaLeeMartinez@gmail.com' }
];
