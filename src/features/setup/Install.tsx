import { useState } from "react";
import { Link } from "react-router";
import { appleMobile, promptInstall, useInstall } from "../../platform/install";
import s from "../library/Library.module.css";

function AppleSteps() {
  return (
    <>
      <h2>iPhone &amp; iPad</h2>
      <ol className="ml-5 list-decimal space-y-3 marker:text-amber-film">
        <li>
          Open this page in <strong>Safari</strong> and tap{" "}
          <strong>Share</strong>.
        </li>
        <li>
          Choose <strong>Add to Home Screen</strong>. If it’s missing, check
          Edit Actions.
        </li>
        <li>
          Turn on <strong>Open as Web App</strong> if shown. If there’s no
          switch, continue with <strong>Add</strong>.
        </li>
        <li>
          Launch the new <strong>Rolla</strong> icon. In Archive &amp; settings
          → Settings, check for <strong>Standalone</strong>.
        </li>
      </ol>
      <p>
        Safari and the Home Screen app can have separate libraries. Export
        important photos in Safari before switching. Keep your site data.
      </p>
    </>
  );
}
function AndroidSteps() {
  return (
    <>
      <h2>Android</h2>
      <p>
        Open this page in Chrome. In the ⋮ menu, choose{" "}
        <strong>Add to Home screen → Install</strong> or{" "}
        <strong>Install app</strong>. A shortcut may still open in Chrome.
      </p>
    </>
  );
}
export function Install() {
  const mode = useInstall();
  const [notice, report] = useState("");
  const app = mode === "standalone";
  const apple = appleMobile();
  async function install() {
    report("");
    try {
      const result = await promptInstall();
      if (result)
        report(
          result === "accepted"
            ? "Request accepted. Once installed, open the Rolla icon."
            : "Installation cancelled. You can still use Rolla in your browser.",
        );
    } catch {
      report("Couldn’t open the install dialog. Try the browser menu below.");
    }
  }
  return (
    <main className={s.page}>
      <header>
        <strong>Rolla.</strong>
        <span className="text-sm text-amber-film">
          {app ? "Standalone" : "Browser"}
        </span>
      </header>
      <img
        className="mt-6 rounded-2xl border border-white/15"
        src="/pwa/rolla-180.png"
        width={76}
        height={76}
        alt=""
      />
      <h1>
        {app
          ? "Rolla is running standalone"
          : mode === "installed"
            ? "Rolla installed"
            : "Install Rolla"}
      </h1>
      {app ? (
        <p>
          Open Rolla from your Home Screen to shoot without browser controls.
        </p>
      ) : mode === "installed" ? (
        <p>
          Open the Rolla icon on your Home Screen to switch from this browser
          tab.
        </p>
      ) : (
        <>
          <p>
            Launch straight from your Home Screen without browser controls. You
            can also keep using this site.
          </p>
          {mode === "available" && (
            <button className={s.primary} onClick={() => void install()}>
              Install Rolla
            </button>
          )}
          {notice && <p role="status">{notice}</p>}
          {apple ? <AppleSteps /> : <AndroidSteps />}
          <details className="mt-4 border-y border-white/15 py-3">
            <summary className="cursor-pointer font-semibold text-amber-film">
              {apple ? "Android instructions" : "iPhone & iPad instructions"}
            </summary>
            {apple ? <AndroidSteps /> : <AppleSteps />}
          </details>
        </>
      )}
      <p>
        Open the app online first. Check Settings for “Ready offline” before
        disconnecting.
      </p>
      <Link to="/">{app ? "Open Rolla" : "Continue in browser"}</Link>
    </main>
  );
}
