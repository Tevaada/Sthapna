"use client";

import WelcomeMessage from "@/components/home/WelcomeMessage";
import Button from "@/components/ui/Button";

export default function Home() {
  function handleGetStarted() {
    alert("Welcome to Sthapna!");
  }

  function handleLearnMore() {
    alert("Sthapna helps students collaborate on projects.");
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50">
      <WelcomeMessage />

      <div className="mt-6 flex gap-4">
        <Button
          label="Get Started"
          onClick={handleGetStarted}
        />

        <Button
          label="Learn More"
          onClick={handleLearnMore}
        />
      </div>
    </main>
  );
}