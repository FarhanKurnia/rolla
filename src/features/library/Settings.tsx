import { Link } from "react-router";
import { useInstall } from "../../platform/install";
import { useEffect, useState } from "react";
import { offlineStatus } from "../../platform/offline";
import { version } from "../../../package.json";
import { recoverable, recoveryCopy } from "../../application/export";
import type { Roll } from "../../domain/roll";
import { download } from "../../platform/copies";
import { usage, label, lowStorage } from "../../application/library";
import type { Rolls } from "../../application/rolls";
import s from "./Library.module.css";
export function bytes(n?: number) {
  if (n === undefined) return "Unknown";
  return n < 1048576
    ? Math.ceil(n / 1024) + " KiB"
    : (n / 1048576).toFixed(1) + " MiB";
}
function Recovery({
  service,
  roll,
  n,
}: {
  service: Rolls;
  roll: Roll;
  n: number;
}) {
  const [copy, set] = useState<File>();
  const [status, report] = useState("");
  async function prepare() {
    report("Preparing…");
    try {
      set(await recoveryCopy(service, roll.id, n));
      report("");
    } catch {
      report("Source missing or unreadable. Retry development if possible.");
    }
  }
  return (
    <section>
      <button
        disabled={status === "Preparing…"}
        onClick={() => (copy ? download(copy) : void prepare())}
      >
        {copy ? "Save recovery JPEG" : "Prepare recovery"} · {label(roll)} /
        Frame {n}
      </button>
      {status && <p role="status">{status}</p>}
    </section>
  );
}
export function Settings({
  service,
  close,
}: {
  service: Rolls;
  close: () => void;
}) {
  const mode = useInstall();
  const [recovery, list] = useState<Roll[]>([]);
  const [offline, setOffline] = useState("Checking offline files…");
  const [permission, setPermission] = useState("Not reported");
  const [data, show] = useState<Awaited<ReturnType<typeof usage>>>();
  const [failed, fail] = useState(false);
  const [revision, refresh] = useState(0);
  useEffect(() => {
    let live = true;
    setOffline("Checking offline files…");
    void offlineStatus().then((status) => {
      if (live) setOffline(status);
    });
    async function load() {
      try {
        const status = await navigator.permissions.query({ name: "camera" });
        if (live) setPermission(status.state);
      } catch {
        /* Permission queries are optional. */
      }
    }
    void load();
    service.db.rolls
      .toArray()
      .then((items) => {
        if (live) list(items.filter(recoverable));
      })
      .catch(() => {
        if (live) fail(true);
      });
    usage(service)
      .then((result) => {
        if (live) show(result);
      })
      .catch(() => {
        if (live) fail(true);
      });
    return () => {
      live = false;
    };
  }, [service, revision]);
  return (
    <main className={s.page}>
      <header>
        <button onClick={close}>← Back</button>
        <strong>Rolla.</strong>
      </header>
      <h1>Settings</h1>
      <h2>Storage</h2>
      {failed ? (
        <p role="alert">Storage details unavailable.</p>
      ) : !data ? (
        <p role="status">Checking storage…</p>
      ) : (
        <>
          <dl>
            <dt>Originals</dt>
            <dd>{bytes(data.originals)}</dd>
            <dt>Developed photos</dt>
            <dd>{bytes(data.developed)}</dd>
            <dt>Thumbnails</dt>
            <dd>{bytes(data.thumbnails)}</dd>
            <dt>Site usage</dt>
            <dd>{bytes(data.used)}</dd>
            <dt>Estimated free</dt>
            <dd>{bytes(data.free)}</dd>
          </dl>
          {lowStorage(data.free, data.quota) && (
            <p role="alert">
              Low storage. Export important photos and free up space. Do not
              clear site data.
            </p>
          )}
          {data.pending > 0 && (
            <p role="alert">
              File cleanup pending. Reopen Rolla with storage access to finish.
            </p>
          )}
          <p>
            Browser estimates may change. To free space, open a developed roll
            and choose Manage originals.
          </p>
        </>
      )}
      {!!recovery.length && (
        <>
          <h2>Failed frame recovery</h2>
          <p>
            Only frames that failed again after retry are listed. Recovery JPEGs
            are re-encoded without film effects, watermark or source metadata,
            including location. Originals stay here.
          </p>
          {recovery.map((roll) =>
            roll.job?.failed?.map((n) => (
              <Recovery key={roll.id + n} service={service} roll={roll} n={n} />
            )),
          )}
        </>
      )}
      <h2>Launch mode</h2>
      <p>
        {mode === "standalone"
          ? "Standalone · Running as an app"
          : mode === "installed"
            ? "Browser · Open the installed Rolla icon"
            : "Browser · Running in a tab"}
      </p>
      {mode !== "standalone" && <Link to="/install">Install Rolla</Link>}
      <h2>Offline access</h2>
      <p role="status">{offline}</p>
      <h2>Camera permission</h2>
      <p>Browser status · {permission}</p>
      <p>
        Open site settings in your browser, allow camera access for Rolla, then
        return to the viewfinder.
      </p>
      <button
        onClick={() => {
          fail(false);
          refresh((n) => n + 1);
        }}
      >
        Refresh status
      </button>
      <h2>Privacy &amp; about</h2>
      <p>
        Photos stay in this browser on this device. There is no cloud backup.
        Clearing site data, private browsing or storage pressure can erase
        rolls.
      </p>
      <p>
        On iPhone, open earlier rolls where you shot them. Safari and the Home
        Screen app can have separate libraries. Save exported copies outside
        Rolla. No location access is requested. Sharing sends copies to the
        destination you choose.
      </p>
      <p>
        Independent film simulation. No affiliation with or endorsement by
        camera or film manufacturers.
      </p>
      <small>Rolla · v{version}</small>
    </main>
  );
}
