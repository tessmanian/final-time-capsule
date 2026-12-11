"""The Tower of AI — a tiny, text based, beginner-friendly Python adventure.

Run with: python3 ai_adventure.py
This is a scripted game about AI; it does not run an AI model.
Class video (explanations checked against the supplied transcript):
https://youtu.be/2IK3DFHRFfw
Additional definition references:
https://www.ibm.com/think/topics/generative-ai
https://www.ibm.com/think/topics/multimodal-llm
"""

import os
import sys
import textwrap


def clear_screen():
    # Run in VS Code's Terminal so screen clearing and input work.
    if sys.stdout.isatty():
        if os.name == "nt":
            os.system("cls")
        else:
            # Clear the visible screen and move to the top without erasing
            # scrollback, which can disturb VS Code's scroll position.
            print("\033[2J\033[H", end="", flush=True)


def choose(prompt, options):
    # Keep asking until the player enters a valid choice.
    print("\n" + prompt)
    for number, option in enumerate(options, start=1):
        print(f"  {number}. {option}")
    answer = input("> ").strip()
    while answer not in [str(n) for n in range(1, len(options) + 1)]:
        answer = input("Enter one of the numbers above: ").strip()
    return int(answer)


def challenge(story, question, options, correct, points, explanation, deaths):
    clear_screen()
    for paragraph in story.split("\n\n"):
        print(textwrap.fill(paragraph, width=72) + "\n")
    answer = choose(question, options)
    clear_screen()
    print(question + "\n")
    print(textwrap.fill(
        f"Your answer: {answer}. {options[answer - 1]}", width=72))
    if answer == correct:
        print(f"\nCorrect! You earn a crystal and {points} points.")
    else:
        print("\nIncorrect. YOU DIED.\n")
        print(textwrap.fill(deaths[answer], width=72))
        print("\n" + textwrap.fill(
            "The AI Tower restores you from its latest adventurer backup. "
            "Your life is recovered. Your dignity is not. No crystal or "
            "points this time, but your quest continues.", width=72))
        input("\nPress Enter to respawn and see the correct answer...")
        clear_screen()
        print("=== RESPAWN SUCCESSFUL ===\n")
        print(question + "\n")
        print(textwrap.fill(
            f"Correct answer: {correct}. {options[correct - 1]}", width=72))
    print("\n" + textwrap.fill("Why: " + explanation, width=72))
    input("\nPress Enter to continue...")
    return points if answer == correct else 0


def main():
    clear_screen()
    print("=== THE TOWER OF AI ===")
    name = input("What is your adventurer's name? ").strip() or "Traveler"
    print(
        f"\nWelcome, {name}! Visit all three guardians to finish your quest.")
    print("Each correct answer earns a crystal.")
    print("Type a number to choose your answer, then press Enter.")
    # Remove each guardian after a visit so each question is asked once.
    guardians = ["The golem in the forge.",
                 "The wizard in the library.",
                 "The dragon at the top of the tower."]
    score = 0
    while guardians:
        visited = 3 - len(guardians)
        if visited:
            clear_screen()
        print(f"\nGuardians visited: {visited}/3 | Score: {score}/25")
        prompt = "Who will you visit first?" if visited == 0 else "Who will you visit next?"
        choice = choose(prompt, guardians)
        guardian = guardians.pop(choice - 1)
        if guardian == "The golem in the forge.":
            score += challenge(
                "THE FORGE\n\nA golem wants to create a new dragon design. "
                "Help it choose the right kind of AI.",
                "What is generative AI?", [
                    "A cursed mirror that says 'Great question!' to absolutely everyone.",
                    "AI that creates new content, like text, images, or music.",
                    "A crystal ball that confidently predicts yesterday.",
                ], 2, 9,
                "It learns patterns from training examples and uses your "
                "prompt to make something. Ask for a dragon in bunny slippers, "
                "and it can invent a design instead of just finding a picture.",
                {
                    1: "Spikes shoot from the walls and floor, impaling you. "
                       "The mirror says, 'What you're saying makes a lot of "
                       "sense. Excellent approach!'",
                    3: "The crystal ball warns that the floor is lava. "
                       "You're already on fire. It asks if you'd like "
                       "that information as a PDF.",
                },
            )
        elif guardian == "The wizard in the library.":
            score += challenge(
                "THE LIBRARY\n\nA wizard uses a large language model (LLM) "
                "to write a new spell.",
                "Are LLMs generative AI?", [
                    "Yes! Text-generating LLMs are a kind of generative AI.",
                    "No. LLM stands for Large Lasagna Monster. It eats homework.",
                    "Only with a paid subscription to WizardGPT Premium.",
                ], 1, 8,
                "An LLM builds a response by predicting the next piece of "
                "text, over and over. That's how the wizard gets a whole "
                "spell from a short prompt. Whether it actually turns "
                "homework into lasagna is another matter.",
                {
                    2: "You summon the Large Lasagna Monster. It eats your "
                       "homework, then eats you for extra credit.",
                    3: "A skeleton swings its sword. You try to cast Shield, "
                       "but WizardGPT says you've reached your free spell limit.",
                },
            )

        else:
            score += challenge(
                "THE TOP OF THE TOWER\n\nA dragon gives an AI a secret lair photo and asks "
                "where to hide treasure. The AI needs to understand pictures and words.",
                "What are multimodal models?", [
                    "Nobody knows. The AI made up three sources and said yes.",
                    "A dragon with three jobs and absolutely no work-life balance.",
                    "AI models that work with text, images, audio, or other data types.",
                ], 3, 8,
                "A 'modality' is a form of information, like an image or "
                "spoken words. Here, the AI connects what it sees in the "
                "lair photo with what the dragon asks in text, then suggests "
                "a hiding place. The oven is a terrible choice for chocolate coins.",
                {
                    1: "You cross an invisible bridge from an AI-generated "
                       "map. The bridge was imaginary. The snake pit was not.",
                    2: "You tell the exhausted dragon to try a fourth job. "
                       "It adds 'adventurer barbecue chef' to its resume. "
                       "You are the first customer. And the meal.",
                },
            )

    clear_screen()
    print("=== ADVENTURE COMPLETE ===")
    print(f"\n{name}, your final score is {score}/25!")
    if score == 25:
        print("All three crystals glow. The treasure opens: you are an AI Mage!")
    elif score >= 16:
        print("A secret door opens to the apprentice workshop. Keep practicing!")
    else:
        print("The dragon gives you a study scroll. Return to try the tower again!")


if __name__ == "__main__":
    # A separate game screen keeps VS Code's command history out of the way.
    game_screen = sys.stdout.isatty() and os.name != "nt"
    if game_screen:
        print("\033[?1049h", end="", flush=True)
    try:
        while True:
            main()
            if choose("Play again?", ["Yes — back into the tower!", "No — I want to leave the matrix."]) == 2:
                break
    except (KeyboardInterrupt, EOFError):
        pass
    finally:
        if game_screen:
            print("\033[?1049l", end="", flush=True)
