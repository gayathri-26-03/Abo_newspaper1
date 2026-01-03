"use client";

import { format } from "date-fns";
import { useMemo, useState } from "react";

type Address = {
  firstName: string;
  lastName: string;
  street: string;
  postalCode: string;
  city: string;
  country: string;
  deliveryNotes?: string;
};

type Config = {
  edition: string;
  subscriptionType: "daily" | "weekend";
  paymentInterval: "monthly" | "yearly";
  startDate: string;
  deliveryNotes: string;
};

type Payment = {
  billingSameAsDelivery: boolean;
  billing: Address;
  paymentMethod: "invoice" | "debit";
  iban: string;
  acceptTerms: boolean;
};

const editions = [
  { id: "city", name: "Stadt-Ausgabe", area: "City center", tone: "direkt" },
  { id: "regional", name: "Regional", area: "Umland", tone: "ausgewogen" },
  { id: "national", name: "National", area: "Deutschlandweit", tone: "kompakt" },
];

function startDateDefault() {
  const today = new Date();
  const twoDays = new Date(today);
  twoDays.setDate(today.getDate() + 2);
  return format(twoDays, "yyyy-MM-dd");
}

function normalizeCountry(value: string) {
  return value.trim().toUpperCase() || "DE";
}

function deliveryMode(address: Address) {
  const country = normalizeCountry(address.country);
  if (!address.city) return "unbekannt" as const;
  if (country === "DE") return "lokal" as const;
  if (["AT", "CH", "LU", "NL"].includes(country)) return "postnah" as const;
  return "international" as const;
}

function recommendedEdition(address: Address) {
  const city = address.city.toLowerCase();
  if (city.includes("berlin")) return "city";
  if (city.length > 0) return "regional";
  return "national";
}

function computePrice(config: Config, address: Address, payment: Payment) {
  const mode = deliveryMode(address);
  const base = config.subscriptionType === "daily" ? 39 : 24; // monthly base
  const deliverySurcharge =
    mode === "lokal" ? 0 : mode === "postnah" ? 12 : mode === "international" ? 30 : 5;
  const paymentBenefit = payment.paymentMethod === "debit" ? -1.5 : 0;
  const monthly = Math.max(8, base + deliverySurcharge + paymentBenefit);
  const yearly = monthly * 12 * 0.9; // 10% yearly discount
  const intervalTotal = config.paymentInterval === "monthly" ? monthly : yearly;
  return {
    monthly: monthly.toFixed(2),
    intervalTotal: intervalTotal.toFixed(2),
    intervalLabel: config.paymentInterval === "monthly" ? "pro Monat" : "jährlich (10% Rabatt)",
  };
}

function Label({ text }: { text: string }) {
  return <span className="text-sm font-medium text-slate-500">{text}</span>;
}

const fieldStyle = "w-full rounded-lg border border-slate-200 bg-white px-4 py-2.5 shadow-sm outline-none focus:ring-2 focus:ring-sky-400 focus:border-sky-300 transition";

export default function Home() {
  const [step, setStep] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [orderConfirmed, setOrderConfirmed] = useState(false);
  const [orderId, setOrderId] = useState<string | null>(null);

  const [deliveryAddress, setDeliveryAddress] = useState<Address>({
    firstName: "",
    lastName: "",
    street: "",
    postalCode: "",
    city: "",
    country: "DE",
    deliveryNotes: "",
  });

  const [config, setConfig] = useState<Config>({
    edition: "regional",
    subscriptionType: "daily",
    paymentInterval: "monthly",
    startDate: startDateDefault(),
    deliveryNotes: "",
  });

  const [payment, setPayment] = useState<Payment>({
    billingSameAsDelivery: true,
    billing: {
      firstName: "",
      lastName: "",
      street: "",
      postalCode: "",
      city: "",
      country: "DE",
    },
    paymentMethod: "invoice",
    iban: "",
    acceptTerms: false,
  });

  const price = useMemo(
    () => computePrice(config, deliveryAddress, payment),
    [config, deliveryAddress, payment],
  );

  const mode = useMemo(() => deliveryMode(deliveryAddress), [deliveryAddress]);
  const recommended = useMemo(() => recommendedEdition(deliveryAddress), [deliveryAddress]);

  const steps = [
    { id: 1, label: "Lieferadresse" },
    { id: 2, label: "Abo konfigurieren" },
    { id: 3, label: "Checkout" },
    { id: 4, label: "Review & Bestätigung" },
  ];

  function validateCurrentStep() {
    if (step === 1) {
      const required = ["firstName", "lastName", "street", "postalCode", "city", "country"] as const;
      const missing = required.filter((field) => !deliveryAddress[field]);
      if (missing.length) return "Bitte fülle die Lieferadresse aus.";
    }
    if (step === 2) {
      if (!config.startDate) return "Bitte wähle ein Startdatum.";
    }
    if (step === 3) {
      if (!payment.billingSameAsDelivery) {
        const req = ["firstName", "lastName", "street", "postalCode", "city", "country"] as const;
        const miss = req.filter((f) => !payment.billing[f]);
        if (miss.length) return "Bitte fülle die Rechnungsadresse aus.";
      }
      if (payment.paymentMethod === "debit" && !payment.iban.trim()) {
        return "IBAN erforderlich für Lastschrift.";
      }
    }
    if (step === 4) {
      if (!payment.acceptTerms) return "Bitte AGB & Widerruf akzeptieren.";
    }
    return null;
  }

  function goNext() {
    const validation = validateCurrentStep();
    if (validation) {
      setError(validation);
      return;
    }
    setError(null);
    if (step < 4) {
      setStep((s) => s + 1);
    } else {
      const syntheticId = `ABO-${Math.floor(Math.random() * 899999 + 100000)}`;
      setOrderId(syntheticId);
      setOrderConfirmed(true);
    }
  }

  function goBack() {
    setError(null);
    setOrderConfirmed(false);
    if (step > 1) setStep((s) => s - 1);
  }

  function handleAddressChange(field: keyof Address, value: string) {
    setDeliveryAddress((prev) => ({ ...prev, [field]: value }));
  }

  function handleBillingChange(field: keyof Address, value: string) {
    setPayment((prev) => ({ ...prev, billing: { ...prev.billing, [field]: value } }));
  }

  const deliveryDescriptor =
    mode === "lokal"
      ? "Lieferung durch Zusteller im Gebiet"
      : mode === "postnah"
        ? "Postzustellung nah (Nachbarländer)"
        : mode === "international"
          ? "Internationale Postzustellung"
          : "Zustellart wird nach Adresse ermittelt";

  const summaryAddress = payment.billingSameAsDelivery ? deliveryAddress : payment.billing;

  return (
    <div className="mx-auto flex min-h-screen max-w-6xl flex-col gap-6 px-6 py-10 text-slate-900">
      <header className="flex flex-col gap-3 rounded-2xl bg-white/80 p-6 shadow-lg backdrop-blur">
        <div className="flex items-center gap-3 text-sm font-semibold text-slate-500">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-sky-400" />
            Digitaler Vertriebsprozess
          </div>
          <span className="text-slate-300">•</span>
          <span>Print-Abo MVP</span>
        </div>
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-semibold text-slate-900">Zeitungsabo online abschließen</h1>
            <p className="text-slate-600">
              Lieferadresse erfassen, Ausgabe wählen, Preisvorschau sehen und in einem Checkout bestätigen.
            </p>
          </div>
          <div className="rounded-full bg-sky-50 px-4 py-2 text-sm font-medium text-sky-700">
            Lieferart: {deliveryDescriptor}
          </div>
        </div>
      </header>

      <section className="grid gap-4 rounded-2xl bg-white/80 p-6 shadow-lg backdrop-blur">
        <div className="flex flex-wrap items-center gap-3">
          {steps.map((s, idx) => {
            const active = step === s.id;
            const done = step > s.id;
            return (
              <div key={s.id} className="flex items-center gap-2">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold ${
                    active
                      ? "bg-sky-500 text-white shadow"
                      : done
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {s.id}
                </div>
                <span className={`text-sm ${active ? "text-sky-700" : "text-slate-500"}`}>{s.label}</span>
                {idx < steps.length - 1 && <span className="text-slate-300">→</span>}
              </div>
            );
          })}
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="grid gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2 grid gap-4">
            {step === 1 && (
              <div className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-slate-900">1. Lieferadresse</h2>
                  <div className="text-xs text-slate-500">Benötigt für Zustellart & Preis</div>
                </div>
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <div>
                    <Label text="Vorname" />
                    <input
                      className={fieldStyle}
                      value={deliveryAddress.firstName}
                      onChange={(e) => handleAddressChange("firstName", e.target.value)}
                      placeholder="Alex"
                    />
                  </div>
                  <div>
                    <Label text="Nachname" />
                    <input
                      className={fieldStyle}
                      value={deliveryAddress.lastName}
                      onChange={(e) => handleAddressChange("lastName", e.target.value)}
                      placeholder="Muster"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <Label text="Straße & Nr." />
                    <input
                      className={fieldStyle}
                      value={deliveryAddress.street}
                      onChange={(e) => handleAddressChange("street", e.target.value)}
                      placeholder="Beispielweg 12"
                    />
                  </div>
                  <div>
                    <Label text="PLZ" />
                    <input
                      className={fieldStyle}
                      value={deliveryAddress.postalCode}
                      onChange={(e) => handleAddressChange("postalCode", e.target.value)}
                      placeholder="10115"
                    />
                  </div>
                  <div>
                    <Label text="Ort" />
                    <input
                      className={fieldStyle}
                      value={deliveryAddress.city}
                      onChange={(e) => handleAddressChange("city", e.target.value)}
                      placeholder="Berlin"
                    />
                  </div>
                  <div>
                    <Label text="Land" />
                    <input
                      className={fieldStyle}
                      value={deliveryAddress.country}
                      onChange={(e) => handleAddressChange("country", e.target.value)}
                      placeholder="DE"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <Label text="Hinweise für Zustellung (optional)" />
                    <textarea
                      className={`${fieldStyle} min-h-[96px]`}
                      value={deliveryAddress.deliveryNotes}
                      onChange={(e) => handleAddressChange("deliveryNotes", e.target.value)}
                      placeholder="Bitte im Hausflur ablegen."
                    />
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-slate-900">2. Abo konfigurieren</h2>
                  <div className="text-xs text-slate-500">Empfohlen: {editions.find((e) => e.id === recommended)?.name}</div>
                </div>
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <div>
                    <Label text="Ausgabe" />
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      {editions.map((edition) => {
                        const active = config.edition === edition.id;
                        return (
                          <button
                            key={edition.id}
                            onClick={() => setConfig((c) => ({ ...c, edition: edition.id }))}
                            className={`rounded-lg border px-3 py-3 text-left shadow-sm transition ${
                              active
                                ? "border-sky-400 bg-sky-50 text-sky-800"
                                : "border-slate-200 bg-white text-slate-700 hover:border-sky-200"
                            }`}
                          >
                            <div className="text-sm font-semibold">{edition.name}</div>
                            <div className="text-xs text-slate-500">{edition.area}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div>
                      <Label text="Typ" />
                      <div className="grid grid-cols-2 gap-2">
                        {[{ id: "daily", label: "Täglich" }, { id: "weekend", label: "Nur Wochenende" }].map(
                          (opt) => (
                            <button
                              key={opt.id}
                              onClick={() => setConfig((c) => ({ ...c, subscriptionType: opt.id as Config["subscriptionType"] }))}
                              className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${
                                config.subscriptionType === opt.id
                                  ? "border-sky-400 bg-sky-50 text-sky-800"
                                  : "border-slate-200 bg-white text-slate-700 hover:border-sky-200"
                              }`}
                            >
                              {opt.label}
                            </button>
                          ),
                        )}
                      </div>
                    </div>
                    <div>
                      <Label text="Zahlintervall" />
                      <div className="grid grid-cols-2 gap-2">
                        {[{ id: "monthly", label: "Monatlich" }, { id: "yearly", label: "Jährlich (-10%)" }].map(
                          (opt) => (
                            <button
                              key={opt.id}
                              onClick={() => setConfig((c) => ({ ...c, paymentInterval: opt.id as Config["paymentInterval"] }))}
                              className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${
                                config.paymentInterval === opt.id
                                  ? "border-sky-400 bg-sky-50 text-sky-800"
                                  : "border-slate-200 bg-white text-slate-700 hover:border-sky-200"
                              }`}
                            >
                              {opt.label}
                            </button>
                          ),
                        )}
                      </div>
                    </div>
                  </div>
                  <div>
                    <Label text="Startdatum (erste Zustellung)" />
                    <input
                      className={fieldStyle}
                      type="date"
                      value={config.startDate}
                      min={startDateDefault()}
                      onChange={(e) => setConfig((c) => ({ ...c, startDate: e.target.value }))}
                    />
                  </div>
                  <div>
                    <Label text="Zustellhinweis (optional)" />
                    <textarea
                      className={`${fieldStyle} min-h-[96px]`}
                      value={config.deliveryNotes}
                      onChange={(e) => setConfig((c) => ({ ...c, deliveryNotes: e.target.value }))}
                      placeholder="Bitte in den Briefkasten legen."
                    />
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-slate-900">3. Checkout</h2>
                  <div className="text-xs text-slate-500">Rechnung oder Lastschrift</div>
                </div>
                <div className="mt-4 space-y-4">
                  <label className="flex items-center gap-3 text-sm font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={payment.billingSameAsDelivery}
                      onChange={(e) => setPayment((p) => ({ ...p, billingSameAsDelivery: e.target.checked }))}
                      className="h-4 w-4 rounded border-slate-300 text-sky-500 focus:ring-sky-400"
                    />
                    Rechnungsadresse = Lieferadresse
                  </label>

                  {!payment.billingSameAsDelivery && (
                    <div className="grid gap-4 md:grid-cols-2">
                      <div>
                        <Label text="Vorname" />
                        <input
                          className={fieldStyle}
                          value={payment.billing.firstName}
                          onChange={(e) => handleBillingChange("firstName", e.target.value)}
                          placeholder="Alex"
                        />
                      </div>
                      <div>
                        <Label text="Nachname" />
                        <input
                          className={fieldStyle}
                          value={payment.billing.lastName}
                          onChange={(e) => handleBillingChange("lastName", e.target.value)}
                          placeholder="Muster"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <Label text="Straße & Nr." />
                        <input
                          className={fieldStyle}
                          value={payment.billing.street}
                          onChange={(e) => handleBillingChange("street", e.target.value)}
                          placeholder="Beispielweg 5"
                        />
                      </div>
                      <div>
                        <Label text="PLZ" />
                        <input
                          className={fieldStyle}
                          value={payment.billing.postalCode}
                          onChange={(e) => handleBillingChange("postalCode", e.target.value)}
                          placeholder="80331"
                        />
                      </div>
                      <div>
                        <Label text="Ort" />
                        <input
                          className={fieldStyle}
                          value={payment.billing.city}
                          onChange={(e) => handleBillingChange("city", e.target.value)}
                          placeholder="München"
                        />
                      </div>
                      <div>
                        <Label text="Land" />
                        <input
                          className={fieldStyle}
                          value={payment.billing.country}
                          onChange={(e) => handleBillingChange("country", e.target.value)}
                          placeholder="DE"
                        />
                      </div>
                    </div>
                  )}

                  <div className="grid gap-3 sm:grid-cols-2">
                    {[{ id: "invoice", label: "Rechnung", desc: "Zahlung nach Erhalt der Rechnung" }, { id: "debit", label: "SEPA-Lastschrift", desc: "Bequem einziehen lassen" }].map(
                      (option) => {
                        const active = payment.paymentMethod === option.id;
                        return (
                          <button
                            key={option.id}
                            onClick={() => setPayment((p) => ({ ...p, paymentMethod: option.id as Payment["paymentMethod"] }))}
                            className={`flex h-full flex-col items-start gap-1 rounded-lg border px-4 py-3 text-left shadow-sm transition ${
                              active
                                ? "border-sky-400 bg-sky-50 text-sky-800"
                                : "border-slate-200 bg-white text-slate-700 hover:border-sky-200"
                            }`}
                          >
                            <span className="text-sm font-semibold">{option.label}</span>
                            <span className="text-xs text-slate-500">{option.desc}</span>
                          </button>
                        );
                      },
                    )}
                  </div>

                  {payment.paymentMethod === "debit" && (
                    <div className="sm:w-2/3">
                      <Label text="IBAN" />
                      <input
                        className={fieldStyle}
                        value={payment.iban}
                        onChange={(e) => setPayment((p) => ({ ...p, iban: e.target.value }))}
                        placeholder="DE89 3704 0044 0532 0130 00"
                      />
                    </div>
                  )}
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-slate-900">4. Review & Bestätigung</h2>
                  <div className="text-xs text-slate-500">Preis wird simuliert</div>
                </div>
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <div className="rounded-lg border border-slate-100 bg-slate-50 p-4">
                    <div className="text-sm font-semibold text-slate-800">Lieferung</div>
                    <div className="mt-2 text-sm text-slate-700">
                      {deliveryAddress.firstName} {deliveryAddress.lastName}
                      <br />
                      {deliveryAddress.street}
                      <br />
                      {deliveryAddress.postalCode} {deliveryAddress.city}
                      <br />
                      {deliveryAddress.country.toUpperCase()}
                      {deliveryAddress.deliveryNotes && (
                        <div className="mt-1 text-xs text-slate-500">Hinweis: {deliveryAddress.deliveryNotes}</div>
                      )}
                    </div>
                    <div className="mt-3 text-xs text-sky-700">Zustellart: {deliveryDescriptor}</div>
                  </div>
                  <div className="rounded-lg border border-slate-100 bg-slate-50 p-4">
                    <div className="text-sm font-semibold text-slate-800">Abo</div>
                    <div className="mt-2 text-sm text-slate-700">
                      Ausgabe: {editions.find((e) => e.id === config.edition)?.name}
                      <br />
                      Typ: {config.subscriptionType === "daily" ? "Täglich" : "Wochenende"}
                      <br />
                      Intervall: {config.paymentInterval === "monthly" ? "Monatlich" : "Jährlich"}
                      <br />
                      Start: {config.startDate}
                      {config.deliveryNotes && (
                        <div className="mt-1 text-xs text-slate-500">Zustellhinweis: {config.deliveryNotes}</div>
                      )}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-100 bg-slate-50 p-4">
                    <div className="text-sm font-semibold text-slate-800">Zahlung</div>
                    <div className="mt-2 text-sm text-slate-700">
                      Methode: {payment.paymentMethod === "invoice" ? "Rechnung" : "SEPA-Lastschrift"}
                      <br />
                      Rechnungsadresse:
                      <br />
                      {summaryAddress.firstName} {summaryAddress.lastName}
                      <br />
                      {summaryAddress.street}
                      <br />
                      {summaryAddress.postalCode} {summaryAddress.city}
                      <br />
                      {summaryAddress.country.toUpperCase()}
                      {payment.paymentMethod === "debit" && payment.iban && (
                        <div className="mt-1 text-xs text-slate-500">IBAN: {payment.iban}</div>
                      )}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-100 bg-slate-50 p-4">
                    <div className="text-sm font-semibold text-slate-800">Preisvorschau</div>
                    <div className="mt-2 text-sm text-slate-700">
                      <div className="flex items-center justify-between">
                        <span>Monatlicher Richtpreis</span>
                        <span className="font-semibold">{price.monthly} €</span>
                      </div>
                      <div className="mt-1 flex items-center justify-between text-slate-600">
                        <span>{price.intervalLabel}</span>
                        <span className="font-semibold">{price.intervalTotal} €</span>
                      </div>
                      <div className="mt-2 text-xs text-slate-500">
                        Preis wird simuliert (Annahme: Basispreis + Lieferzuschlag + Zahlartbonus).
                      </div>
                    </div>
                  </div>
                </div>
                <label className="mt-4 flex items-start gap-3 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-sky-500 focus:ring-sky-400"
                    checked={payment.acceptTerms}
                    onChange={(e) => setPayment((p) => ({ ...p, acceptTerms: e.target.checked }))}
                  />
                  <span>
                    Ich akzeptiere die AGB und die Widerrufsbelehrung. Widerruf binnen 14 Tagen möglich.
                  </span>
                </label>
              </div>
            )}

            {orderConfirmed && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-emerald-800">Danke für die Bestellung!</h3>
                    <p className="text-sm text-emerald-700">Bestellnummer: {orderId}</p>
                  </div>
                  <div className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-emerald-700">Bestätigt</div>
                </div>
                <p className="mt-3 text-sm text-emerald-800">
                  Wir senden eine Auftragsbestätigung und legen den Lieferauftrag im Abosystem an. Erste Zustellung ab
                  {" "}
                  {config.startDate}.
                </p>
                <div className="mt-4 flex flex-wrap gap-3 text-sm font-medium text-emerald-800">
                  <a
                    href="https://www.tagesschau.de"
                    className="rounded-lg bg-emerald-700 px-4 py-2 text-white shadow-sm transition hover:bg-emerald-800"
                  >
                    Zur Homepage
                  </a>
                  <button
                    onClick={() => setOrderConfirmed(false)}
                    className="rounded-lg border border-emerald-300 px-4 py-2 text-emerald-800 transition hover:border-emerald-400"
                  >
                    Bestellung ansehen
                  </button>
                </div>
              </div>
            )}
          </div>

          <aside className="sticky top-8 h-fit rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">Live-Preis</h3>
              <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700">
                {mode === "lokal" ? "Lokal" : mode === "postnah" ? "Post" : mode === "international" ? "International" : "TBD"}
              </span>
            </div>
            <div className="mt-3 space-y-2 text-sm text-slate-700">
              <div className="flex items-center justify-between text-lg font-semibold text-slate-900">
                <span>{config.paymentInterval === "monthly" ? "Monatlich" : "Jährlich"}</span>
                <span>{price.intervalTotal} €</span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span>Richtpreis pro Monat</span>
                <span>{price.monthly} €</span>
              </div>
              <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
                Simulierte Formel: Basis (Typ) + Lieferzuschlag ({deliveryDescriptor}) + Zahlartbonus (Lastschrift -1,50 €).
              </div>
            </div>
            <div className="mt-4 flex flex-col gap-2 text-sm text-slate-700">
              <div className="flex items-center justify-between">
                <span>Startdatum</span>
                <span className="font-medium text-slate-900">{config.startDate}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Ausgabe</span>
                <span className="font-medium text-slate-900">{editions.find((e) => e.id === config.edition)?.name}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Zahlung</span>
                <span className="font-medium text-slate-900">{payment.paymentMethod === "invoice" ? "Rechnung" : "Lastschrift"}</span>
              </div>
            </div>
            <div className="mt-5 flex items-center gap-2">
              {step > 1 && !orderConfirmed && (
                <button
                  onClick={goBack}
                  className="w-1/2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-slate-300"
                >
                  Zurück
                </button>
              )}
              {!orderConfirmed && (
                <button
                  onClick={goNext}
                  className="w-full rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700"
                >
                  {step < 4 ? "Weiter" : "Zahlungspflichtig bestellen"}
                </button>
              )}
            </div>
            <p className="mt-3 text-xs text-slate-500">
              Online-Shop agiert als digitaler Vertriebsmitarbeiter: Daten sammeln, Preis simulieren, Auftrag bestätigen.
            </p>
          </aside>
        </div>
      </section>
    </div>
  );
}
