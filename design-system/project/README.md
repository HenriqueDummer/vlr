A quiet interface with collectible cards. The app is black, white and gray, so the cards carry all the color.

## Principles

- **Color means rarity.** Use `rare`, `epic` and `legendary` only for cards. The other colors are `win`, `loss` and `focus`.
- **One next step.** Each view has one `action` button. If two things compete, the player's next daily step wins.
- **Lines, not shadows.** Separate panels with a 1px `line`. Use `shadow-floating` only for dialogs and menus.
- **Explain results.** Every win, loss and limit says why in plain words.

## Where it comes from

- **Vercel's Geist** gives the Geist fonts, the gray scale, the heading sizes, the 6, 12 and 16px corners, and the near-white primary button.
- **Resend** gives the pure black `page`, the cool see-through hairlines and the serif used for big moments.
- **The game** adds the rarity colors and the dot print on each card.

Take the feel from these two brands, never their logos, illustrations or page layouts.

## Color

- Put `ink` and `ink-muted` on `page`, `surface` or `surface-raised`.
- Use `line` and `line-subtle` for decoration. When a border is the only thing that shows a control, use `line-control`.
- Rarity always has pips and a word, or pips and a full `aria-label`, beside its color.
- `win` and `loss` always sit beside the word, because red and green look alike to some players.
- There is one theme, dark. Set `color-scheme: dark` on the page.

## Type

- **Geist** is for the interface. Use `heading-32` for a page title, `heading-24` for a panel and `copy-14` for everything else.
- **Geist Mono** is for anything the game measures: ratings, scores, coins, teams and dates.
- **Newsreader** is for moments worth sharing: a season recap or a title. Use it once on a screen, and never on buttons, labels or numbers.

## Layout

- Design for a 390px phone first, with a `space-4` margin. Desktop content is at most 1,080px wide.
- Pad panels with `space-6` on desktop and 20px on mobile. Separate sections with `space-8`.
- Player cards are always 5:7.
- Touch targets are at least 44px tall.

## Motion

- Interface changes take 150 to 200ms. Animate only `transform` and `opacity`, plus color on hover.
- The card flip takes 500ms and is the one long animation. Players can always skip it.
- With reduced motion, show the final state at once.

## Focus

Every control shows a 2px `focus` ring with a 2px `page` gap, for keyboard users.

## Words

- Use sentence case and speak to the player as "you": "You earn 300 coins and a pack."
- Start buttons with a verb: "Open pack", "Play match".
- Keep players' nicknames exactly as they write them: aspas, f0rsakeN, TenZ.
- Say what to do about a problem: "aspas puts you 28 over the cap. Swap in someone cheaper first."
- No emoji and no hype.

## Icons and images

- Use Lucide icons at 16 or 20px with a 1.5px line, in `ink-muted`, beside a word. The screens here need none yet.
- Never use player photos, team logos, agent art or Riot's marks. Write names and team tags as text.
- The game has no logo yet. Set its name in `heading-24`.
