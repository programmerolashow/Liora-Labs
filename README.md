# Liora Club: customer prototype

A QR loyalty card for independent cafés, built as a clickable phone prototype. Plain HTML, CSS and JavaScript: no framework, no build step, no server. The card is saved in the phone's browser.

## Switch café

Edit the `CAFE` object at the top of `app.js`. The name, logo, colours, reward and number of stamps update everywhere.

| Setting | Notes |
|---|---|
| `name`, `outlet` | The outlet shows under the café name |
| `logo` | Put the file in `assets/` (square, 256 px, solid background) |
| `primaryColor` | 6-digit hex. Pale colours are darkened where needed so text stays readable |
| `rewardText` | "Free coffee" reads as "Every 8th coffee is on us." Anything else, such as "Tasting flight for two", reads as "Collect 8 stamps for your tasting flight for two." |
| `stampsNeeded` | 8 by default |
| `staffPin` | 4 digits |

Each café name keeps its own saved card.

## Run the demo

1. Scan the QR code (`demo/qr.png`) and join with a made-up name and number.
2. Tap **Demo** at the top right of the card. The controls open at the bottom.
3. Tap **Add stamp** until the reward unlocks, then **Redeem**.
4. Tap **Reset demo** before the next presentation. This erases the saved card.

Staff screen: open it from the demo controls, or add `#staff` to the link. It locks again when you leave it.

## Deploy

**GitHub Pages:** in the repository, open Settings → Pages, choose "Deploy from a branch", then `main` and `/ (root)`.

**Netlify:** drag the project folder onto app.netlify.com/drop.

If the address changes, make a new QR code for `demo/qr.png`.

To run it on a computer, open `index.html` in a browser.

## Limits

- The staff screen only finds a card saved in the same browser, because there is no server.
- WhatsApp messages are simulated. Nothing is sent.
- Use only made-up names and numbers. The name, number, code, stamps and redemption times are saved in the browser. The name, code and stamp count are also in the card link, so a home-screen icon opens the right card.
- The PIN is visible in `app.js`. It is for show, not security.
- Use "Demo Café" until a café agrees to its name and logo being used.

## With one more week

1. Sync the card between the customer's phone and the staff phone.
2. Let staff scan the customer's code instead of typing it.
3. Test with baristas during a real rush and cut anything that slows billing.

## Credits

Icons: [Solar](https://www.figma.com/community/file/1166831539721848736) by 480 Design, CC BY 4.0. Fonts: Instrument Sans and Newsreader, SIL Open Font License 1.1.
