import json
import os
import random

CELL_COUNT = 26 * 7
OUTPUT_PATH = os.path.join(os.path.dirname(__file__), '..', 'assets', 'data', 'activity.json')


def generate_activity_cells():
    # default fallback: random but weighted toward lower activity
    values = []
    for _ in range(CELL_COUNT):
        r = random.random()
        if r > 0.95:
            values.append(4)
        elif r > 0.8:
            values.append(3)
        elif r > 0.6:
            values.append(2)
        elif r > 0.4:
            values.append(1)
        else:
            values.append(0)
    return values


def save_activity(cells):
    payload = {'cells': cells}
    with open(os.path.abspath(OUTPUT_PATH), 'w', encoding='utf-8') as f:
        json.dump(payload, f, indent=2)
        f.write('\n')


def main():
    cells = generate_activity_cells()
    save_activity(cells)
    print(f'Generated {len(cells)} activity cells to {OUTPUT_PATH}')


if __name__ == '__main__':
    main()
