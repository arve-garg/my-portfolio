import json
import os
import random
import sys
from datetime import datetime, timedelta

CELL_COUNT = 26 * 7
OUTPUT_PATH = os.path.join(os.path.dirname(__file__), '..', 'assets', 'data', 'activity.json')


def quantize(count, thresholds):
    for i, t in enumerate(thresholds, start=1):
        if count <= t:
            return i
    return len(thresholds) + 1


def map_counts_to_levels(counts):
    # Map raw contribution counts to 0-4 levels using simple quantiles
    if not counts:
        return [0] * CELL_COUNT
    sorted_vals = sorted(counts)
    # thresholds at 50th, 75th, 90th percentiles
    p50 = sorted_vals[max(0, int(len(sorted_vals) * 0.5) - 1)]
    p75 = sorted_vals[max(0, int(len(sorted_vals) * 0.75) - 1)]
    p90 = sorted_vals[max(0, int(len(sorted_vals) * 0.9) - 1)]
    thresholds = [p50, p75, p90]
    levels = []
    for c in counts:
        if c == 0:
            levels.append(0)
        else:
            q = quantize(c, thresholds)  # 1..4
            levels.append(min(q, 4))
    return levels


def save_activity(cells):
    payload = {'cells': cells}
    out = os.path.abspath(OUTPUT_PATH)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, 'w', encoding='utf-8') as f:
        json.dump(payload, f, indent=2)
        f.write('\n')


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


def fetch_github_contributions(username, token):
    # Query GitHub GraphQL for the user's contribution calendar
    import requests

    url = 'https://api.github.com/graphql'
    headers = {'Authorization': f'bearer {token}'}
    query = '''
    query($login: String!) {
      user(login: $login) {
        contributionsCollection {
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                date
                contributionCount
              }
            }
          }
        }
      }
    }
    '''
    resp = requests.post(url, json={'query': query, 'variables': {'login': username}}, headers=headers, timeout=20)
    resp.raise_for_status()
    data = resp.json()
    try:
        weeks = data['data']['user']['contributionsCollection']['contributionCalendar']['weeks']
    except Exception as e:
        print('Unexpected GraphQL response structure', file=sys.stderr)
        raise

    days = []
    for w in weeks:
        for d in w['contributionDays']:
            days.append({'date': d['date'], 'count': d['contributionCount']})

    # keep last CELL_COUNT days
    days = days[-CELL_COUNT:]
    counts = [d['count'] for d in days]
    # convert counts to levels 0..4
    levels = map_counts_to_levels(counts)
    return levels


def main():
    # If GITHUB_USERNAME and GITHUB_TOKEN provided, try live fetch.
    gh_user = os.environ.get('GH_USERNAME') or os.environ.get('GITHUB_ACTOR') or 'arve-garg'
    gh_token = os.environ.get('GITHUB_TOKEN') or os.environ.get('GH_TOKEN')
    if gh_token:
        try:
            print(f'Fetching contributions for {gh_user}...')
            cells = fetch_github_contributions(gh_user, gh_token)
            if cells and len(cells) == CELL_COUNT:
                save_activity(cells)
                print(f'Wrote {len(cells)} cells to {OUTPUT_PATH} (GitHub data)')
                return
            else:
                print('Fetched cell length mismatch — falling back to generator', file=sys.stderr)
        except Exception as e:
            print('GitHub fetch failed:', str(e), file=sys.stderr)

    # fallback
    cells = generate_activity_cells()
    save_activity(cells)
    print(f'Generated {len(cells)} activity cells to {OUTPUT_PATH} (fallback)')


if __name__ == '__main__':
    main()
