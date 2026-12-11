"use client";

import { Suspense, useState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { getSupabaseClient } from "@/lib/supabase/client";
import { Button, Input } from "@/components/ui";
import { Link } from "@/i18n/routing";
import { useTranslations } from "next-intl";
import { Lock, Eye, EyeOff, CheckCircle2 } from "lucide-react";
import { LanguageSwitcher } from "@/components/layout";

function ResetPasswordForm() {
  const t = useTranslations("auth.resetPassword");
  const searchParams = useSearchParams();
  const tokenHash = searchParams.get("token_hash");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDone, setIsDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (password.length < 8 || !/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(password)) {
      setError(t("errors.tooShort"));
      return;
    }
    if (password !== confirmPassword) {
      setError(t("errors.mismatch"));
      return;
    }

    setIsSubmitting(true);
    try {
      const supabase = getSupabaseClient();

      const {
        data: { session },
      } = await supabase.auth.getSession();

      // Without an existing session the token from the email link is required
      if (!session) {
        if (!tokenHash) {
          setError(t("errors.invalidLink"));
          return;
        }
        const { error: verifyError } = await supabase.auth.verifyOtp({
          type: "recovery",
          token_hash: tokenHash,
        });
        if (verifyError) {
          setError(t("errors.expiredLink"));
          return;
        }
      }

      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });
      if (updateError) {
        setError(updateError.message);
        return;
      }

      setIsDone(true);
    } catch {
      setError(t("errors.generic"));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isDone) {
    return (
      <div className="w-full max-w-md text-center">
        <CheckCircle2 className="h-16 w-16 text-secondary mx-auto mb-6" />
        <h1 className="text-3xl font-heading font-semibold text-primary mb-3">
          {t("successTitle")}
        </h1>
        <p className="text-primary/60 text-lg mb-8">{t("successMessage")}</p>
        <Link href="/prijava">
          <Button className="w-full h-14 text-base" size="lg">
            {t("goToLogin")}
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md">
      <div className="text-center mb-10">
        <h1 className="text-3xl lg:text-4xl font-heading font-semibold text-primary mb-3">
          {t("title")}
        </h1>
        <p className="text-primary/60 text-lg">{t("subtitle")}</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="space-y-5">
          <Input
            label={t("passwordLabel")}
            type={showPassword ? "text" : "password"}
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            leftIcon={<Lock className="h-5 w-5" />}
            rightIcon={
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="hover:text-secondary transition-colors"
                tabIndex={-1}
              >
                {showPassword ? (
                  <EyeOff className="h-5 w-5" />
                ) : (
                  <Eye className="h-5 w-5" />
                )}
              </button>
            }
            required
            autoComplete="new-password"
          />

          <Input
            label={t("confirmPasswordLabel")}
            type={showPassword ? "text" : "password"}
            placeholder="••••••••"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            leftIcon={<Lock className="h-5 w-5" />}
            required
            autoComplete="new-password"
          />
        </div>

        <p className="text-sm text-primary/50">{t("passwordHint")}</p>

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
    </div>
  );
}

export default function ResetPasswordPage() {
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
          <Suspense fallback={null}>
            <ResetPasswordForm />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
