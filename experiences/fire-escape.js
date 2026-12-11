import { dataset, heading, image, link, node } from './shared.js';

const motivation = [
  "At the Genius Bar, I often meet people who are scared, overwhelmed, or embarrassed because they don't understand what's happening with their technology. Sometimes the most valuable thing I can offer them isn't my technical expertise. It's patience, reassurance, and an explanation that makes them feel a little more capable.",
  "But what happens when I'm not there? When someone's account is compromised in the middle of the night, they can't reach support, and they're terrified of making things worse?",
  "That's the person I had in mind when I started this project.",
  "I wanted to explore whether AI could offer some of the support I try to provide at work—not simply telling people what to do, but helping them understand their options, regain a sense of control, and feel a little less alone in the process.",
];

export async function render(view, signal) {
  const projects = await dataset('projects', signal);
  const project = projects.find(item => item.id === 'digital-fire-escape');
  view.classList.add('fire-escape-editorial');
  view.append(
    node('article', { className: 'fire-escape-story' },
      heading('The Digital Fire Escape'),
      ...motivation.map(text => node('p', { text })),
      project?.path
        ? link('Explore the project', project.path, { className: 'action-link', external: true })
        : node('p', { className: 'missing-media', text: 'The original PDF is currently unavailable.' }),
    ),
    node('figure', { className: 'fire-escape-illustration' },
      image('assets/projects/digital-fire-escape-illustration.webp',
        'A person holding a key looks toward a glowing lock inside a phone-shaped doorway.'),
    ),
  );
}
