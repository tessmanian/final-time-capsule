import { button, node, openDetail } from './shared.js';

// Questions, outcomes, and point values from assets/projects/ai_adventure.py.
const guardians = [
  {
    "guardian": "The golem in the forge",
    "title": "The forge",
    "story": "A golem wants to create a new dragon design. Help it choose the right kind of AI.",
    "question": "What is generative AI?",
    "options": [
      "A cursed mirror that says 'Great question!' to absolutely everyone.",
      "AI that creates new content, like text, images, or music.",
      "A crystal ball that confidently predicts yesterday."
    ],
    "answer": 2,
    "points": 9,
    "explanation": "It learns patterns from training examples and uses your prompt to make something. Ask for a dragon in bunny slippers, and it can invent a design instead of just finding a picture.",
    "failed": {
      "1": "Spikes shoot from the walls and floor, impaling you. The mirror says, 'What you're saying makes a lot of sense. Excellent approach!'",
      "3": "The crystal ball warns that the floor is lava. You're already on fire. It asks if you'd like that information as a PDF."
    }
  },
  {
    "guardian": "The wizard in the library",
    "title": "The library",
    "story": "A wizard uses a large language model (LLM) to write a new spell.",
    "question": "Are LLMs generative AI?",
    "options": [
      "Yes! Text-generating LLMs are a kind of generative AI.",
      "No. LLM stands for Large Lasagna Monster. It eats homework.",
      "Only with a paid subscription to WizardGPT Premium."
    ],
    "answer": 1,
    "points": 8,
    "explanation": "An LLM builds a response by predicting the next piece of text, over and over. That's how the wizard gets a whole spell from a short prompt. Whether it actually turns homework into lasagna is another matter.",
    "failed": {
      "2": "You summon the Large Lasagna Monster. It eats your homework, then eats you for extra credit.",
      "3": "A skeleton swings its sword. You try to cast Shield, but WizardGPT says you've reached your free spell limit."
    }
  },
  {
    "guardian": "The dragon at the top of the tower",
    "title": "The top of the tower",
    "story": "A dragon gives an AI a secret lair photo and asks where to hide treasure. The AI needs to understand pictures and words.",
    "question": "What are multimodal models?",
    "options": [
      "Nobody knows. The AI made up three sources and said yes.",
      "A dragon with three jobs and absolutely no work-life balance.",
      "AI models that work with text, images, audio, or other data types."
    ],
    "answer": 3,
    "points": 8,
    "explanation": "A 'modality' is a form of information, like an image or spoken words. Here, the AI connects what it sees in the lair photo with what the dragon asks in text, then suggests a hiding place. The oven is a terrible choice for chocolate coins.",
    "failed": {
      "1": "You cross an invisible bridge from an AI-generated map. The bridge was imaginary. The snake pit was not.",
      "2": "You tell the exhausted dragon to try a fourth job. It adds 'adventurer barbecue chef' to its resume. You are the first customer. And the meal."
    }
  }
];

export function playTower(view, signal, trigger, title) {
  const game = node('div', { className: 'tower-game' });
  const progress = node('p', { className: 'tower-progress', attrs: { role: 'status' } });
  const scene = node('section', { className: 'tower-scene' });
  game.append(progress, scene);
  openDetail(view, signal, trigger, { title, className: 'tower-dialog', closeLabel: 'Close the game' }, game);

  let name;
  let score;
  let crystals;
  let remaining;

  function show(title, ...content) {
    const visited = guardians.length - remaining.length;
    progress.textContent = `Guardians visited ${visited}/3 · Score ${score}/25 · Crystals ${crystals}`;
    const heading = node('h4', { text: title, attrs: { tabindex: '-1' } });
    scene.replaceChildren(heading, ...content);
    heading.focus({ preventScroll: true });
    scene.scrollIntoView({ block: 'nearest' });
  }

  function action(label, handle) {
    const control = button(label, 'tower-action');
    control.addEventListener('click', handle);
    return control;
  }

  function selectGuardian() {
    if (!remaining.length) {
      const ending = score === 25
        ? 'All three crystals glow. The treasure opens: you are an AI Mage!'
        : score >= 16
          ? 'A secret door opens to the apprentice workshop. Keep practicing!'
          : 'The dragon gives you a study scroll. Return to try the tower again!';
      show('Adventure complete', node('p', { text: `${name}, your final score is ${score}/25!` }),
        node('p', { text: ending }), action('Play again', start),
      );
      return;
    }

    const choices = node('ul', { className: 'tower-choices' });
    for (const guardian of remaining) {
      choices.append(node('li', {}, action(guardian.guardian, () => challenge(guardian))));
    }
    const firstVisit = remaining.length === guardians.length;
    show(firstVisit ? 'Who will you visit first?' : 'Who will you visit next?',
      ...(firstVisit ? [node('p', { text: `Welcome, ${name}! Visit all three guardians to finish your quest. Each correct answer earns a crystal.` })] : []),
      choices,
    );
  }

  function challenge(guardian) {
    const choices = node('ol', { className: 'tower-choices' });
    guardian.options.forEach((option, index) => {
      choices.append(node('li', {}, action(option, () => answer(guardian, index + 1))));
    });
    show(guardian.title, node('p', { text: guardian.story }),
      node('p', { className: 'tower-question', text: guardian.question }), choices,
    );
  }

  function answer(guardian, pick) {
    remaining = remaining.filter(choice => choice !== guardian);
    const correct = pick === guardian.answer;
    if (correct) {
      score += guardian.points;
      crystals++;
      reveal('Correct!', guardian, `You earn a crystal and ${guardian.points} points.`);
      return;
    }
    show('Incorrect. You died.',
      node('p', { text: guardian.failed[pick] }),
      node('p', { text: 'The AI Tower restores you from its latest adventurer backup. Your life is recovered. Your dignity is not. No crystal or points this time, but your quest continues.' }),
      action('Respawn', () => reveal('Respawn successful', guardian, guardian.options[guardian.answer - 1])),
    );
  }

  function reveal(title, guardian, result) {
    show(title,
      node('p', { className: 'tower-question', text: guardian.question }),
      node('p', { text: result }),
      node('p', { text: guardian.explanation }),
      action('Continue', selectGuardian),
    );
  }

  function start() {
    remaining = [...guardians];
    score = 0;
    crystals = 0;
    const nameField = node('input', { id: 'tower-name', attrs: { type: 'text', maxlength: '40', autocomplete: 'off', placeholder: 'Traveler' } });
    const enter = node('button', { className: 'tower-action', text: 'Enter the tower', attrs: { type: 'submit' } });
    const form = node('form', { className: 'tower-form' }, node('label', { text: 'Adventurer’s name', attrs: { for: nameField.id } }), nameField, enter);
    form.addEventListener('submit', event => {
      event.preventDefault();
      name = nameField.value.trim() || 'Traveler';
      selectGuardian();
    });
    show('Enter the tower', form);
  }

  start();
}
