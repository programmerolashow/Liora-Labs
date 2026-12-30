# Liora Club: customer prototype

A clickable phone prototype of the Liora Club stamp card. Plain HTML, CSS and JavaScript. Nothing is sent to a server; the card is saved in the phone's browser.

## Switch café

Edit the `CAFE` object at the top of `app.js`. Put the logo in `assets/` (square, 256 px, solid background). `primaryColor` must be a 6-digit hex value. The stage light on the welcome and reward screens is a vivid version of the same colour, always dark enough for white text.

Rewards starting with "Free" read as "Every 8th coffee is on us." Anything else, such as "Tasting flight for two", reads as "Collect 8 stamps for your tasting flight for two."

## Run the demo

1. Scan the QR code (`demo/qr.png`) and join with a made-up name and number.
2. Tap the café logo on the card three times. The demo controls appear.
3. Tap **Demo: add stamp** until the reward unlocks, then **Demo: redeem**.
4. Tap **Start over** before the next demo.

Staff screen: open it from the demo controls or add `#staff` to the link. The PIN is `staffPin` in `app.js`.

## Limits

- The staff screen only finds a card saved on the same phone, because there is no server.
- WhatsApp messages are simulated.
- Use only made-up names and numbers. The phone number is checked but never saved. The name is saved on the phone and is part of the card link.
- Use "Demo Café" until a café agrees to its name and logo being used.

## With one more week

1. Sync the card between the customer's phone and the staff phone.
2. Let staff scan the customer's code instead of typing it.
3. Test with baristas during a real rush and cut anything that slows billing.

## Credits

Icons: [Solar](https://www.figma.com/community/file/1166831539721848736) by 480 Design, CC BY 4.0. Font: Instrument Sans, SIL Open Font License 1.1.
