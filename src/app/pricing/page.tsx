"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PLAN_DETAILS, PlanType, BillingInterval } from "@/types/billing";
import { createCheckoutAndRedirect } from "@/lib/stripe-client";
import { getFeatureComparison, getPricingFAQ } from "@/lib/plans";

export default function PricingPage() {
  const [interval, setInterval] = useState<BillingInterval>("monthly");
  const [loading, setLoading] = useState<string | null>(null);
  const [openFAQ, setOpenFAQ] = useState<number | null>(0);
  const router = useRouter();

  const featureComparison = getFeatureComparison();
  const faqItems = getPricingFAQ();

  const handleSubscribe = async (plan: PlanType) => {
    if (plan === "free") {
      router.push("/signup");
      return;
    }

    setLoading(plan);

    try {
      // Check if user is logged in by trying to get workspace
      const response = await fetch("/api/workspace");

      if (!response.ok) {
        // Not logged in, redirect to signup with plan info
        router.push(`/signup?plan=${plan}&interval=${interval}`);
        return;
      }

      const { workspaceId } = await response.json();

      // User is logged in, create checkout session
      await createCheckoutAndRedirect({
        workspaceId,
        plan: plan as "pro" | "team",
        interval,
      });
    } catch (error) {
      console.error("Subscription error:", error);
      alert("Une erreur est survenue. Veuillez reessayer.");
    } finally {
      setLoading(null);
    }
  };

  const getYearlyDiscount = (monthly: number, yearly: number) => {
    if (monthly === 0) return 0;
    return Math.round((1 - yearly / (monthly * 12)) * 100);
  };

  return (
    <div className="min-h-screen bg-bg">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border bg-bg/90 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-orange flex items-center justify-center shadow-[0_4px_20px_rgba(255,102,0,0.3)]">
              <span className="text-black font-bold text-lg font-display">M</span>
            </div>
            <span className="font-semibold text-lg font-display tracking-tight">moqup</span>
          </Link>

          <div className="flex items-center gap-3">
            <Link href="/login" className="btn btn-ghost text-sm">
              Connexion
            </Link>
            <Link href="/signup" className="btn btn-primary text-sm">
              Commencer
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-32 pb-16 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-caption text-orange mb-4">Tarifs</p>
          <h1 className="text-display mb-6">
            Des tarifs <span className="text-gradient">simples et transparents</span>
          </h1>
          <p className="text-body-lg text-text-secondary max-w-2xl mx-auto mb-10">
            Commencez gratuitement, passez a un plan payant quand vous etes pret.
            Aucun frais cache, annulez a tout moment.
          </p>

          {/* Billing toggle */}
          <div className="inline-flex items-center gap-3 p-1.5 rounded-full bg-bg-elevated border border-border">
            <button
              onClick={() => setInterval("monthly")}
              className={`px-5 py-2.5 rounded-full text-sm font-medium transition-all ${
                interval === "monthly"
                  ? "bg-orange text-black shadow-[0_4px_20px_rgba(255,102,0,0.3)]"
                  : "text-text-secondary hover:text-text"
              }`}
            >
              Mensuel
            </button>
            <button
              onClick={() => setInterval("yearly")}
              className={`px-5 py-2.5 rounded-full text-sm font-medium transition-all flex items-center gap-2 ${
                interval === "yearly"
                  ? "bg-orange text-black shadow-[0_4px_20px_rgba(255,102,0,0.3)]"
                  : "text-text-secondary hover:text-text"
              }`}
            >
              Annuel
              <span className={`text-xs px-2 py-0.5 rounded-full ${
                interval === "yearly" ? "bg-black/20" : "bg-success/20 text-success"
              }`}>
                -20%
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* Pricing Cards */}
      <section className="pb-24 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="grid md:grid-cols-3 gap-8">
            {PLAN_DETAILS.map((plan) => {
              const price = interval === "monthly" ? plan.monthlyPrice : plan.yearlyPrice;
              const monthlyEquivalent = interval === "yearly" && plan.yearlyPrice > 0
                ? Math.round(plan.yearlyPrice / 12)
                : plan.monthlyPrice;
              const discount = getYearlyDiscount(plan.monthlyPrice, plan.yearlyPrice);

              return (
                <div
                  key={plan.id}
                  className={`card p-8 relative overflow-hidden ${
                    plan.popular
                      ? "border-orange shadow-[0_20px_60px_rgba(255,102,0,0.15)]"
                      : ""
                  }`}
                >
                  {/* Popular badge */}
                  {plan.popular && (
                    <>
                      <div className="absolute -top-20 -right-20 w-40 h-40 bg-orange/20 rounded-full blur-[60px] pointer-events-none" />
                      <div className="absolute top-4 right-4">
                        <span className="badge badge-orange">Populaire</span>
                      </div>
                    </>
                  )}

                  <div className="relative">
                    {/* Plan info */}
                    <div className="mb-6">
                      <h3 className="text-title mb-2">{plan.name}</h3>
                      <p className="text-small text-text-muted">{plan.description}</p>
                    </div>

                    {/* Price */}
                    <div className="mb-8">
                      <div className="flex items-baseline gap-1">
                        <span className={`text-[3.5rem] font-extrabold tracking-tighter ${
                          plan.popular ? "text-orange" : ""
                        }`}>
                          {price}€
                        </span>
                        <span className="text-text-muted font-medium">
                          /{interval === "monthly" ? "mois" : "an"}
                        </span>
                      </div>
                      {interval === "yearly" && plan.yearlyPrice > 0 && (
                        <p className="text-sm text-text-muted mt-1">
                          soit {monthlyEquivalent}€/mois ({discount}% d'economie)
                        </p>
                      )}
                      {plan.id === "free" && (
                        <p className="text-sm text-success mt-1">Gratuit pour toujours</p>
                      )}
                    </div>

                    {/* Features */}
                    <ul className="space-y-4 mb-10">
                      {plan.features.map((feature, idx) => (
                        <li key={idx} className="flex items-start gap-3">
                          {feature.included ? (
                            <svg
                              width="20"
                              height="20"
                              viewBox="0 0 20 20"
                              fill="none"
                              className="mt-0.5 shrink-0"
                            >
                              <path
                                d="M6 10l3 3 5-6"
                                stroke="var(--orange)"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          ) : (
                            <svg
                              width="20"
                              height="20"
                              viewBox="0 0 20 20"
                              fill="none"
                              className="mt-0.5 shrink-0"
                            >
                              <path
                                d="M6 10h8"
                                stroke="var(--text-muted)"
                                strokeWidth="2"
                                strokeLinecap="round"
                              />
                            </svg>
                          )}
                          <span
                            className={`text-body ${
                              feature.included ? "text-text-secondary" : "text-text-muted"
                            }`}
                          >
                            {feature.name}
                          </span>
                        </li>
                      ))}
                    </ul>

                    {/* CTA */}
                    <button
                      onClick={() => handleSubscribe(plan.id)}
                      disabled={loading === plan.id}
                      className={`w-full py-4 font-semibold rounded-xl transition-all ${
                        plan.popular
                          ? "btn btn-primary"
                          : "btn btn-secondary"
                      } ${loading === plan.id ? "opacity-50 cursor-wait" : ""}`}
                    >
                      {loading === plan.id ? (
                        <span className="flex items-center justify-center gap-2">
                          <svg
                            className="animate-spin h-5 w-5"
                            viewBox="0 0 24 24"
                            fill="none"
                          >
                            <circle
                              className="opacity-25"
                              cx="12"
                              cy="12"
                              r="10"
                              stroke="currentColor"
                              strokeWidth="4"
                            />
                            <path
                              className="opacity-75"
                              fill="currentColor"
                              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                            />
                          </svg>
                          Chargement...
                        </span>
                      ) : plan.id === "free" ? (
                        "Commencer gratuitement"
                      ) : (
                        `Passer au ${plan.name}`
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Feature Comparison Table */}
      <section className="py-24 px-6 border-t border-border bg-bg-elevated/30">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-caption text-orange mb-4">Comparatif</p>
            <h2 className="text-headline">Comparez les fonctionnalites</h2>
            <p className="text-body text-text-secondary mt-4 max-w-xl mx-auto">
              Trouvez le plan qui correspond le mieux a vos besoins
            </p>
          </div>

          {/* Comparison Table */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-4 px-4 font-medium text-text-secondary">
                    Fonctionnalite
                  </th>
                  <th className="text-center py-4 px-4 font-medium text-text-secondary w-32">
                    Free
                  </th>
                  <th className="text-center py-4 px-4 font-medium text-orange w-32">
                    Pro
                  </th>
                  <th className="text-center py-4 px-4 font-medium text-text-secondary w-32">
                    Team
                  </th>
                </tr>
              </thead>
              <tbody>
                {featureComparison.map((feature, idx) => (
                  <tr
                    key={idx}
                    className="border-b border-border/50 hover:bg-bg-elevated/50 transition-colors"
                  >
                    <td className="py-4 px-4">
                      <div>
                        <p className="font-medium text-text">{feature.name}</p>
                        <p className="text-sm text-text-muted mt-0.5">
                          {feature.description}
                        </p>
                      </div>
                    </td>
                    <td className="text-center py-4 px-4">
                      {typeof feature.free === "boolean" ? (
                        feature.free ? (
                          <svg
                            width="20"
                            height="20"
                            viewBox="0 0 20 20"
                            fill="none"
                            className="mx-auto"
                          >
                            <path
                              d="M6 10l3 3 5-6"
                              stroke="var(--success)"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        ) : (
                          <svg
                            width="20"
                            height="20"
                            viewBox="0 0 20 20"
                            fill="none"
                            className="mx-auto"
                          >
                            <path
                              d="M6 10h8"
                              stroke="var(--text-muted)"
                              strokeWidth="2"
                              strokeLinecap="round"
                            />
                          </svg>
                        )
                      ) : (
                        <span className="text-text-secondary">{feature.free}</span>
                      )}
                    </td>
                    <td className="text-center py-4 px-4 bg-orange/5">
                      {typeof feature.pro === "boolean" ? (
                        feature.pro ? (
                          <svg
                            width="20"
                            height="20"
                            viewBox="0 0 20 20"
                            fill="none"
                            className="mx-auto"
                          >
                            <path
                              d="M6 10l3 3 5-6"
                              stroke="var(--orange)"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        ) : (
                          <svg
                            width="20"
                            height="20"
                            viewBox="0 0 20 20"
                            fill="none"
                            className="mx-auto"
                          >
                            <path
                              d="M6 10h8"
                              stroke="var(--text-muted)"
                              strokeWidth="2"
                              strokeLinecap="round"
                            />
                          </svg>
                        )
                      ) : (
                        <span className="text-orange font-medium">{feature.pro}</span>
                      )}
                    </td>
                    <td className="text-center py-4 px-4">
                      {typeof feature.team === "boolean" ? (
                        feature.team ? (
                          <svg
                            width="20"
                            height="20"
                            viewBox="0 0 20 20"
                            fill="none"
                            className="mx-auto"
                          >
                            <path
                              d="M6 10l3 3 5-6"
                              stroke="var(--success)"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        ) : (
                          <svg
                            width="20"
                            height="20"
                            viewBox="0 0 20 20"
                            fill="none"
                            className="mx-auto"
                          >
                            <path
                              d="M6 10h8"
                              stroke="var(--text-muted)"
                              strokeWidth="2"
                              strokeLinecap="round"
                            />
                          </svg>
                        )
                      ) : (
                        <span className="text-text-secondary">{feature.team}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* CTA below table */}
          <div className="text-center mt-12">
            <button
              onClick={() => handleSubscribe("pro")}
              disabled={loading === "pro"}
              className="btn btn-primary px-10 py-4 text-lg"
            >
              {loading === "pro" ? "Chargement..." : "Commencer avec Pro - 12€/mois"}
            </button>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-24 px-6 border-t border-border">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-caption text-orange mb-4">FAQ</p>
            <h2 className="text-headline">Questions frequentes</h2>
          </div>

          <div className="space-y-4">
            {faqItems.map((faq, idx) => (
              <div
                key={idx}
                className={`rounded-2xl border transition-all duration-300 ${
                  openFAQ === idx
                    ? "bg-bg-card border-orange/50"
                    : "bg-bg-card/50 border-border hover:border-border-light"
                }`}
              >
                <button
                  onClick={() => setOpenFAQ(openFAQ === idx ? null : idx)}
                  className="w-full flex items-center justify-between p-6 text-left"
                >
                  <span className="font-heading text-lg font-medium text-text pr-4">
                    {faq.question}
                  </span>
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    className={`text-orange flex-shrink-0 transition-transform duration-300 ${
                      openFAQ === idx ? "rotate-180" : ""
                    }`}
                  >
                    <path
                      d="M6 9L12 15L18 9"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
                <div
                  className={`overflow-hidden transition-all duration-300 ${
                    openFAQ === idx ? "max-h-96" : "max-h-0"
                  }`}
                >
                  <p className="px-6 pb-6 text-text-secondary leading-relaxed">
                    {faq.answer}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-6 border-t border-border relative overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] bg-orange/10 rounded-full blur-[120px] pointer-events-none" />

        <div className="relative max-w-2xl mx-auto text-center">
          <h2 className="text-headline mb-6">
            Pret a <span className="text-gradient">simplifier</span> vos retours ?
          </h2>
          <p className="text-body-lg text-text-secondary mb-10">
            Rejoignez les freelances qui gagnent du temps sur chaque projet.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/signup" className="btn btn-primary px-12 py-5 text-lg font-semibold">
              Creer mon compte gratuit
            </Link>
            <a
              href="mailto:hello@moqup.io"
              className="btn btn-secondary px-8 py-5"
            >
              Contacter les ventes
            </a>
          </div>
          <p className="text-sm text-text-muted mt-6">
            Pas de carte bancaire requise pour commencer
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-10 px-6 border-t border-border">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-orange flex items-center justify-center shadow-[0_2px_10px_rgba(255,102,0,0.3)]">
              <span className="text-black font-bold text-sm font-display">M</span>
            </div>
            <span className="font-medium font-display tracking-tight">moqup</span>
          </div>
          <div className="flex items-center gap-6 text-sm text-text-muted">
            <Link href="/terms" className="hover:text-orange transition-colors">
              CGU
            </Link>
            <Link href="/privacy" className="hover:text-orange transition-colors">
              Confidentialite
            </Link>
            <a href="mailto:support@moqup.io" className="hover:text-orange transition-colors">
              Support
            </a>
          </div>
          <p className="text-text-muted text-sm">
            © 2025 Moqup. Fait avec <span className="text-orange">amour</span> pour les creatifs.
          </p>
        </div>
      </footer>
    </div>
  );
}
