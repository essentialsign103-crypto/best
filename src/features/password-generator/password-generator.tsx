"use client";

import { useEffect, useRef, useState } from "react";
import { Clipboard, Eye, EyeOff, RefreshCw, ShieldCheck, Trash2 } from "lucide-react";
import {
  CHARACTER_SETS,
  generateSecurePassword,
  type CharacterSet,
  type CharacterSetOptions,
} from "./generate-password";

const characterOptions: ReadonlyArray<{ key: CharacterSet; label: string; detail: string }> = [
  { key: "uppercase", label: "Uppercase letters", detail: "A–Z" },
  { key: "lowercase", label: "Lowercase letters", detail: "a–z" },
  { key: "numbers", label: "Numbers", detail: "0–9" },
  { key: "symbols", label: "Symbols", detail: "Punctuation" },
];

const defaultOptions: CharacterSetOptions = {
  uppercase: true,
  lowercase: true,
  numbers: true,
  symbols: true,
};

export function PasswordGenerator() {
  const [length, setLength] = useState("24");
  const [include, setInclude] = useState<CharacterSetOptions>(defaultOptions);
  const [password, setPassword] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [feedback, setFeedback] = useState("");
  const outputRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => {
    if (outputRef.current) outputRef.current.value = "";
  }, []);

  const selectedCount = characterOptions.filter(({ key }) => include[key]).length;

  function generate() {
    try {
      const nextPassword = generateSecurePassword({ length: Number(length), include });
      setPassword(nextPassword);
      setRevealed(false);
      setFeedback("Generated locally in this browser. It has not been saved or sent by this page.");
    } catch (error) {
      setPassword("");
      setRevealed(false);
      setFeedback(error instanceof Error ? error.message : "Unable to generate a password.");
    }
  }

  async function copyPassword() {
    if (!password) return;

    try {
      await navigator.clipboard.writeText(password);
      setFeedback("Copied to your clipboard by your request. Clear the clipboard yourself when finished.");
    } catch {
      setFeedback("Clipboard access is unavailable. You can reveal and select the password manually.");
    }
  }

  function clearPassword() {
    setPassword("");
    setRevealed(false);
    setFeedback("Generated password cleared from the page.");
  }

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-white/[0.08] bg-[#10151b] p-5 sm:p-7">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-emerald-200/[0.14] bg-emerald-200/[0.05] text-emerald-200">
            <ShieldCheck aria-hidden="true" size={18} />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-slate-100">Password settings</h3>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              Choose a length and the character types to include. Select at least one type.
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <div>
            <label className="block text-sm font-medium text-slate-300" htmlFor="password-length">
              Length
            </label>
            <div className="mt-2 flex items-center gap-3">
              <input
                id="password-length"
                aria-describedby="password-length-help"
                className="h-11 w-28 rounded-xl border border-white/[0.1] bg-[#0b1016] px-3 text-sm text-white outline-none transition focus-visible:border-emerald-200/40 focus-visible:ring-2 focus-visible:ring-emerald-200/20"
                inputMode="numeric"
                max={64}
                min={8}
                onChange={(event) => setLength(event.target.value)}
                type="number"
                value={length}
              />
              <span className="text-xs text-slate-500">8–64 characters</span>
            </div>
            <p id="password-length-help" className="mt-2 text-xs leading-5 text-slate-600">
              Use a whole number in the supported range.
            </p>
          </div>

          <fieldset>
            <legend className="text-sm font-medium text-slate-300">Character types</legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {characterOptions.map(({ key, label, detail }) => (
                <label
                  key={key}
                  className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.015] px-3 transition hover:border-white/[0.13] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-emerald-200"
                >
                  <input
                    checked={include[key]}
                    className="size-4 accent-emerald-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-200"
                    onChange={(event) => setInclude((previous) => ({ ...previous, [key]: event.target.checked }))}
                    type="checkbox"
                  />
                  <span className="min-w-0 flex-1 text-sm text-slate-300">{label}</span>
                  <span className="text-[10px] text-slate-600">{detail}</span>
                </label>
              ))}
            </div>
            <p className="mt-2 text-xs text-slate-600">
              {selectedCount} of {Object.keys(CHARACTER_SETS).length} character types selected
            </p>
          </fieldset>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-white/[0.07] pt-5">
          <button
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-emerald-200/20 bg-emerald-200/[0.09] px-4 text-sm font-semibold text-emerald-50 transition hover:bg-emerald-200/[0.14] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-200"
            onClick={generate}
            type="button"
          >
            <RefreshCw aria-hidden="true" size={16} /> Generate password
          </button>
          <p className="text-xs text-slate-600">Generation uses this browser’s Web Crypto API.</p>
        </div>
      </section>

      <section aria-labelledby="generated-password-heading" className="rounded-2xl border border-white/[0.08] bg-[#10151b] p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 id="generated-password-heading" className="text-sm font-semibold text-slate-100">Generated password</h3>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              The value exists only in this page’s current browser memory until you clear or leave it.
            </p>
          </div>
          <span className="rounded-full border border-emerald-200/[0.12] bg-emerald-200/[0.04] px-2.5 py-1 text-[10px] font-medium uppercase tracking-wide text-emerald-100/75">
            Local only
          </span>
        </div>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <input
            ref={outputRef}
            aria-label="Generated password"
            aria-describedby="generator-feedback"
            autoCapitalize="none"
            autoComplete="new-password"
            autoCorrect="off"
            className="h-12 min-w-0 flex-1 rounded-xl border border-white/[0.1] bg-[#0b1016] px-4 font-mono text-sm tracking-wide text-slate-100 outline-none focus-visible:border-emerald-200/40 focus-visible:ring-2 focus-visible:ring-emerald-200/20"
            placeholder="Generate a password to see it here"
            readOnly
            spellCheck={false}
            type={revealed ? "text" : "password"}
            value={password}
          />
          <div className="flex gap-2">
            <button
              aria-label={revealed ? "Hide generated password" : "Show generated password"}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/[0.09] px-3 text-xs font-medium text-slate-300 transition hover:bg-white/[0.04] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-200"
              disabled={!password}
              onClick={() => setRevealed((visible) => !visible)}
              type="button"
            >
              {revealed ? <EyeOff aria-hidden="true" size={15} /> : <Eye aria-hidden="true" size={15} />}
              {revealed ? "Hide" : "Show"}
            </button>
            <button
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/[0.09] px-3 text-xs font-medium text-slate-300 transition hover:bg-white/[0.04] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-200"
              disabled={!password}
              onClick={copyPassword}
              type="button"
            >
              <Clipboard aria-hidden="true" size={15} /> Copy
            </button>
            <button
              aria-label="Clear generated password"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/[0.09] px-3 text-xs font-medium text-slate-400 transition hover:bg-white/[0.04] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-200"
              disabled={!password}
              onClick={clearPassword}
              type="button"
            >
              <Trash2 aria-hidden="true" size={15} /> Clear
            </button>
          </div>
        </div>
        <p id="generator-feedback" aria-live="polite" className="mt-3 min-h-5 text-xs text-slate-400" role="status">
          {feedback}
        </p>
        <p className="mt-2 border-t border-white/[0.06] pt-4 text-xs leading-5 text-slate-600">
          Longer random passwords are generally harder to guess. This guidance is not a password-health audit, does not check reuse, and does not assess an account or vault.
        </p>
      </section>
    </div>
  );
}
