/** Starting points for what to write. [Brackets] are blanks to replace; the page points out any left. */
export interface Template {
  id: string;
  name: string;
  text: string;
}

export const TEMPLATES: Template[] = [
  {
    id: 'letter',
    name: 'A letter for the people I leave behind',
    text: `Written [month, year]. If something here no longer works, ask [name].

If you are reading this, enough of you came together to open it. Thank you.

First steps
- Call [name, phone]. They know my wishes.
- My will and important papers are [where].

Getting into my things
- Password manager: [which one]. Master password: [password]
  Its recovery or emergency kit is [where it is kept].
- Phone PIN: [PIN]. Computer password: [computer password]

Money and bills
- Banks: [which ones]. Contact at the bank: [name, phone]
- To cancel: [subscriptions, contracts]

[Anything else you want them to know. Delete this line if there is nothing.]`,
  },
  {
    id: 'where',
    name: 'Where things are (no passwords)',
    text: `Written [month, year].

- My will and important papers: [where]
- Insurance policies: [company, where the papers are]
- Spare keys: [where]
- Accounts and passwords: in [password manager or notebook], kept [where]
- People to tell: [names, phones]

[Anything else you want them to know. Delete this line if there is nothing.]`,
  },
  {
    id: 'manager',
    name: 'Access to my password manager',
    text: `Password manager: [Bitwarden, 1Password, ...]
Account email: [email]
Master password: [password]
Second factor: [where the backup codes or spare key are]
Recovery or emergency kit: [where it is, or its secret key]

Everything else (email, bank, documents) is inside it.`,
  },
  {
    id: 'wallet',
    name: 'A crypto wallet recovery phrase',
    text: `Wallet app or device: [name]
Recovery phrase, in order: [the words]
Extra passphrase, if any: [none, or where it is]

Never type these words into a website or give them to anyone who asks.
Restore them only in the official app of the wallet above.`,
  },
  {
    id: 'codes',
    name: 'Recovery codes for one account',
    text: `Account: [service and username]
Recovery codes:
[paste the codes here]

A note for whoever opens this: [for example, use these only if my phone is lost]`,
  },
];

// The closing "[Anything else...]" line is optional, so it is not counted as a blank.
const BLANKS = new Set(TEMPLATES.flatMap((t) => t.text.match(/\[[^\]\n]+\]/g) ?? []).filter((b) => !b.startsWith('[Anything else')));

/** Blanks from the templates that are still in the text (only those: a real "[2024]" is left alone). */
export function leftovers(text: string): string[] {
  const found = (text.match(/\[[^\]\n]+\]/g) ?? []).filter((b) => BLANKS.has(b));
  return [...new Set(found)];
}

/** How many template blanks are still in the text, counting repeats. */
export const countBlanks = (text: string) => (text.match(/\[[^\]\n]+\]/g) ?? []).filter((b) => BLANKS.has(b)).length;

/** Where the first blank of a template starts in `text`, at or after `from`. */
export function nextBlank(text: string, from = 0): [number, number] | null {
  const re = /\[[^\]\n]+\]/g;
  re.lastIndex = from;
  for (let m = re.exec(text); m; m = re.exec(text)) if (BLANKS.has(m[0])) return [m.index, m.index + m[0].length];
  if (from > 0) return nextBlank(text, 0);
  return null;
}
