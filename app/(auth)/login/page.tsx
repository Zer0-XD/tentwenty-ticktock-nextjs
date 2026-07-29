"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Clock, ArrowRight, Zap } from "lucide-react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const DEMO_EMAIL = "demo@ticktock.com";
  const DEMO_PASSWORD = "password123";

  const handleFillDemo = () => {
    setEmail(DEMO_EMAIL);
    setPassword(DEMO_PASSWORD);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    setLoading(false);

    if (result?.error) {
      setError("Invalid email or password");
    } else {
      window.location.href = "/timesheets";
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2">
      <div className="flex items-center justify-center px-6 py-12 bg-[var(--color-background)]">
        <div className="w-full max-w-full mx-4 lg:mx-[72px]">
          <h1 className="text-2xl font-bold text-[var(--color-foreground)] mb-2">
            Welcome back
          </h1>
          <p className="text-sm text-[var(--color-muted-foreground)] mb-8">
            Sign in to track your time and manage your timesheets.
          </p>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <Input
              id="email"
              type="email"
              label="Email"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
            <Input
              id="password"
              type="password"
              label="Password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />

            {error && (
              <div className="rounded-md border border-[var(--color-error)]/20 bg-[var(--color-error)]/10 px-3 py-2 text-sm text-[var(--color-error)]">
                {error}
              </div>
            )}

            <div className="flex gap-2">
              <input type="checkbox" id="remember" className="h-4 w-4 rounded" />
              <label htmlFor="remember" className="text-sm text-[var(--color-foreground)]">
                Remember me
              </label>
            </div>

            <Button type="submit" size="lg" disabled={loading} className="w-full cursor-pointer">
              {loading ? "Signing in..." : "Sign in"}
            </Button>
          </form>

          {/*  Auto-fill Form Button */}
          <div className="flex justify-center my-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleFillDemo}
              className="shrink-0 gap-1.5 text-xs font-medium cursor-pointer shadow-2xs hover:bg-[var(--color-primary)] border-black/20 hover:text-white transition-colors"
            >
              <Zap className="h-3.5 w-3.5" />
              I am lazy to type creds so fill the form for me
            </Button>
          </div>
        </div>
      </div>

      <div className="hidden lg:flex px-[72px] relative bg-[var(--color-primary)] flex-col justify-center overflow-hidden">
        <h2 className="text-[40px] font-bold text-white mb-4">
          ticktock
        </h2>
        <p className="text-white">
          Introducing ticktock, our cutting-edge timesheet web application designed to revolutionize how you manage employee work hours. With ticktock, you can effortlessly track and monitor employee attendance and productivity from anywhere, anytime, using any internet-connected device.
        </p>
      </div>
    </div>
  );
}