## Zeitung Abo Shop (MVP)

Interactive Next.js (App Router) prototype for selling print newspaper subscriptions online. Implements the described flow: delivery address → configurator → checkout → review/confirmation with simulated pricing.

### Features
- Delivery address capture to derive delivery mode (lokal/postnah/international) and recommended edition.
- Configurator: edition selection, daily vs. weekend type, monthly vs. yearly interval, configurable start date, optional delivery notes.
- Checkout: billing address (or reuse delivery), payment via invoice or SEPA direct debit, IBAN field when needed.
- Review with live price simulation and required terms acceptance; confirmation produces a synthetic order ID and “Zur Homepage” link.

### Pricing simulation (simplified)
`monthly = base(subscription type) + delivery surcharge(mode) + payment bonus (debit -1.50 €)`

- Base: daily 39 €, weekend 24 €
- Delivery surcharge: lokal 0 €, postnah 12 €, international 30 €
- Yearly interval applies a 10% discount to 12× monthly

### Tech stack
- Next.js 16 (App Router), TypeScript, React 19
- Tailwind CSS v4 (native), Geist fonts
- date-fns for date handling

### Run locally
```bash
npm install
npm run dev
```
Open http://localhost:3000 and walk through the four steps. Linting: `npm run lint`.

### Notes
- Authentication is simulated/omitted; focus is on the sales flow.
- Pricing is calculated on the client to mimic backend calls in the original project.
- Final page links back to tagesschau.de as a placeholder homepage.
