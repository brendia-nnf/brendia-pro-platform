"use client";

import { useState } from "react";
import Image from "next/image";
import { Button, Input } from "@/components/ui";
import { Link } from "@/i18n/routing";
import { useTranslations } from "next-intl";
import { Mail, MailCheck } from "lucide-react";
import { LanguageSwitcher } from "@/components/layout";

export default function ForgotPasswordPage() {
  const t = useTranslations("auth.forgotPassword");

  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSent, setIsSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      if (response.ok) {
        setIsSent(true);
      } else if (response.status === 429) {
        setError(t("errors.rateLimited"));
      } else {
        setError(t("errors.generic"));
      }
    } catch {
      setError(t("errors.generic"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Left side - Image */}
      <div className="relative w-full h-[35vh] lg:h-screen lg:w-1/2 xl:w-[55%]">
        <Image
          src="/images/nina-99.jpg"
          alt="Brendia Pro®"
          fill
          className="object-cover object-center"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent lg:bg-gradient-to-r lg:from-transparent lg:to-black/10" />
        <div className="absolute top-6 left-6 lg:hidden">
          <Image
            src="/images/logo-white.png"
            alt="Brendia Pro®"
            width={120}
            height={40}
            className="h-8 w-auto"
          />
        </div>
      </div>

      {/* Right side - Form */}
      <div className="flex-1 flex flex-col bg-cream lg:w-1/2 xl:w-[45%]">
        <div className="flex items-center justify-between px-6 pt-6 lg:px-12 lg:pt-10">
          <Link href="/" className="hidden lg:block">
            <Image
              src="/images/logo.png"
              alt="Brendia Pro®"
              width={140}
              height={47}
              className="h-10 w-auto"
            />
          </Link>
          <div className="lg:hidden" />
          <LanguageSwitcher />
        </div>

        <div className="flex-1 flex items-center justify-center px-6 py-12 lg:px-12 xl:px-20">
          {isSent ? (
            <div className="w-full max-w-md text-center">
              <MailCheck className="h-16 w-16 text-secondary mx-auto mb-6" />
              <h1 className="text-3xl font-heading font-semibold text-primary mb-3">
                {t("sentTitle")}
              </h1>
              <p className="text-primary/60 text-lg mb-8">
                {t("sentMessage", { email })}
              </p>
              <Link
                href="/prijava"
                className="text-secondary hover:text-secondary/80 font-medium transition-colors"
              >
                {t("backToLogin")}
              </Link>
            </div>
          ) : (
            <div className="w-full max-w-md">
              <div className="text-center mb-10">
                <h1 className="text-3xl lg:text-4xl font-heading font-semibold text-primary mb-3">
                  {t("title")}
                </h1>
                <p className="text-primary/60 text-lg">{t("subtitle")}</p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                <Input
                  label={t("emailLabel")}
                  type="email"
                  placeholder={t("emailPlaceholder")}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  leftIcon={<Mail className="h-5 w-5" />}
                  required
                  autoComplete="email"
                />

                {error && (
                  <div className="p-4 bg-red-50 border border-red-100 rounded-lg">
                    <p className="text-sm text-red-600">{error}</p>
                  </div>
                )}

                <Button
                  type="submit"
                  className="w-full h-14 text-base"
                  size="lg"
                  isLoading={isSubmitting}
                >
                  {t("submitButton")}
                </Button>
              </form>

              <p className="mt-8 text-center text-primary/60">
                <Link
                  href="/prijava"
                  className="text-secondary hover:text-secondary/80 font-medium transition-colors"
                >
                  {t("backToLogin")}
                </Link>
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
