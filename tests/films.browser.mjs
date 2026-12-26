import { writeFile } from "node:fs/promises";
import { randomInt } from "node:crypto";
import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright";

const server = await createServer({ server: { host: "127.0.0.1", port: 0 } });
let browser;
try {
  await server.listen();
  browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage();
  await page.goto(
    server.resolvedUrls.local[0] + "tests/rendering-fixtures/coffee.png",
  );
  const groups = await page.evaluate(async (compare) => {
    const { films } = await import("/src/profiles/registry.ts");
    const { renderFrame } = await import("/src/rendering/index.ts");
    const { render } = await import("/src/rendering/render.ts");
    const { framing } = await import("/src/platform/shooting.ts");
    const { newRoll } = await import("/src/domain/roll.ts");
    const url = (blob) =>
      new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    const groups = [];
    for (const [name, portrait] of [
      ["astronaut.png", true],
      ["coffee.png", false],
      ["rocket.jpg", false],
    ]) {
      const source = await (
        await fetch("/tests/rendering-fixtures/" + name)
      ).blob();
      const bitmap = await createImageBitmap(source);
      const { width, height } = bitmap;
      bitmap.close();
      const frame = {
        operation: "scene-" + name,
        original: "source",
        rollId: "sample",
        number: 1,
        status: "captured",
        width,
        height,
        crop: framing(width, height, portrait),
        orientation: portrait ? "portrait" : "landscape",
        simulation: {},
        device: { iso: 320 },
        capturedAt: 1,
      };
      const group = [];
      for (const [film, profile] of Object.entries(films)) {
        const roll = {
          ...newRoll("sample", 1, "kodak-m35", film, 0),
          saved: 1,
        };
        const input = { source, frame, roll };
        const a = await renderFrame(input);
        const b = await render(input, 6000000, false);
        const data = await url(a.image);
        if (
          data !== (await url(b.image)) ||
          a.provenance.engine !== "rolla-6" ||
          a.provenance.filmVersion !== profile.version ||
          a.provenance.film !== film ||
          a.provenance.iso !== profile.iso ||
          a.provenance.device.iso !== 320
        )
          throw Error("Mismatch: " + film);
        const other = await renderFrame({
          ...input,
          roll: { ...roll, camera: "fujica-m1" },
          frame: {
            ...frame,
            simulation: { camera: "fujica-m1", weather: "sun" },
          },
        });
        if (
          other.provenance.engine !== "rolla-6" ||
          other.provenance.acceleratedRows !== 0 ||
          other.provenance.film !== film ||
          (await url(other.image)) === data
        )
          throw Error("M1 profile mismatch " + film);
        const olympus = await renderFrame({
          ...input,
          roll: { ...roll, camera: "olympus-mju-ii" },
          frame: {
            ...frame,
            simulation: {
              camera: "olympus-mju-ii",
              dxISO: profile.iso,
              spotGain: 1,
            },
          },
        });
        if (
          olympus.provenance.engine !== "rolla-6" ||
          olympus.provenance.acceleratedRows !== 0 ||
          olympus.provenance.film !== film
        )
          throw Error("Olympus mismatch " + film);
        const before = compare
          ? await url(
              (
                await renderFrame({
                  ...input,
                  roll: { ...roll, filmVersion: profile.version - 1 },
                })
              ).image,
            )
          : undefined;
        group.push({ data, before, name: profile.name });
      }
      groups.push(group);
    }
    return groups;
  }, process.env.ROLLA_COMPARE === "1");
  for (const group of groups)
    assert.equal(new Set(group.map((s) => s.data)).size, 6);
  console.log(
    "Six distinct JPEGs per scene, matched worker and Canvas on three scenes",
  );
  if (process.env.ROLLA_COMPARE === "1") {
    const html = `<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Rolla · Bandingkan film</title>
    <style>
    *{box-sizing:border-box}body{background:#11110f;color:#faf2e5;font:16px/1.4 system-ui;margin:auto;max-width:1050px;padding:18px 14px 48px}b,button[aria-pressed=true]{color:#ffbc19}h1{font-size:clamp(28px,5vw,44px);letter-spacing:-.045em;margin:10px 0}p,footer{color:#ccc1b1;font-size:14px}nav,div{display:grid;gap:12px}nav{position:sticky;top:0;padding:10px 0;background:#11110ff5;grid-template-columns:repeat(3,1fr);gap:6px}button{cursor:pointer;font:600 14px system-ui;border-radius:12px;color:inherit;min-height:44px;border:1px solid #494138;background:#201e19}button[aria-pressed=true]{border-color:#ffbc19}button#version{grid-column:1/-1}div{grid-template-columns:repeat(2,minmax(0,1fr))}figure{margin:0}figcaption{margin:5px 0 15px;font-size:14px;font-weight:600}img{display:block;width:100%;border-radius:5px}footer{margin:18px 0}@media(min-width:700px){div{grid-template-columns:repeat(3,minmax(0,1fr))}}</style>
    <b>Rolla. / M35</b><h1>Enam karakter film</h1><p>Pilih adegan, lalu ganti versi untuk melihat perbedaannya pada foto yang sama. Ketuk foto untuk membuka ukuran penuh.</p>
    <nav><button aria-pressed="true">Potret</button><button aria-pressed="false">Cahaya hangat</button><button aria-pressed="false">Senja</button><button id="version">Versi baru · Lihat versi lama</button></nav>
    <div></div><footer>Simulasi artistik Rolla. Foto uji beresolusi rendah dari scikit-image 0.22.0 · NASA, Rachel Michetti, SpaceX. Tampilan grain di iPhone bisa berbeda.</footer>
    <script>
    const scenes=${JSON.stringify(groups)};let scene=0,old=false;
    const controls=[...document.querySelectorAll("nav button")];
    function paint(){
     controls.slice(0,3).forEach((button,i)=>button.setAttribute("aria-pressed",String(i===scene)));
     controls[3].textContent=old?"Versi lama · Lihat versi baru":"Versi baru · Lihat versi lama";
     document.querySelector("div").replaceChildren(...scenes[scene].map(film=>{
      const f=document.createElement("figure"),pic=new Image(),caption=document.createElement("figcaption"),link=document.createElement("a");
      pic.src=old?film.before:film.data;pic.alt=caption.textContent=film.name;
      link.href=URL.createObjectURL(new Blob([Uint8Array.from(atob(pic.src.split(",")[1]),c=>c.charCodeAt(0))],{type:"image/jpeg"}));
      link.append(pic);f.append(link,caption);return f;
     }));
    }
    controls.forEach((button,i)=>button.onclick=()=>{document.querySelectorAll("figure a").forEach(a=>URL.revokeObjectURL(a.href));if(i===3)old=!old;else scene=i;paint()});paint();
    </script></html>`;
    await writeFile("dist/film-comparison.html", html);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(
      new URL("../dist/film-comparison.html", import.meta.url).href,
    );
    for (const scene of ["Potret", "Cahaya hangat", "Senja"]) {
      await page.getByText(scene, { exact: true }).click();
      const images = () =>
        page.evaluate(async () => {
          await Promise.all(Array.from(document.images, (img) => img.decode()));
          return Array.from(document.images, (img) => img.src);
        });
      const current = await images();
      assert.equal(current.length, 6);
      if (process.env.ROLLA_SHOTS)
        await page.screenshot({
          path: process.env.ROLLA_SHOTS + "/prints-" + scene + ".png",
          fullPage: true,
        });
      await page.locator("#version").click();
      const past = await images();
      assert.ok(past.every((image, i) => image !== current[i]));
      await page.locator("#version").click();
    }
    console.log("Film comparison checked at phone width");
  }
  if (process.env.ROLLA_REVIEW === "1") {
    const order = [0, 1, 2, 3, 4, 5];
    for (let i = 5; i > 0; i--) {
      const j = randomInt(i + 1);
      [order[i], order[j]] = [order[j], order[i]];
    }
    const letters = "ABCDEF";
    const html = `<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Rolla · Uji film</title>
 <style>*{box-sizing:border-box}body{margin:auto;max-width:960px;background:#171715;color:#f5f2ea;font:16px/1.45 system-ui;padding:20px 12px 48px}strong,summary,a{color:#ffbf47}h1{font:600 32px/1.1 Georgia;margin:12px 0}p,footer{color:#cdc8bc}nav{display:flex;position:sticky;top:0;z-index:1;background:#171715;padding:12px 0;gap:6px}a{text-decoration:none;border:1px solid #76664b;padding:10px;flex:1;text-align:center;border-radius:6px}section{scroll-margin-top:76px;display:grid;grid-template-columns:repeat(2,1fr);gap:12px}h2{grid-column:1/-1;font-size:17px}figure{margin:0}img{width:100%;display:block}figcaption{padding:6px 0;font-weight:700}details{margin:30px 0;padding:18px;background:#292824}summary{cursor:pointer}footer{font-size:13px}@media(min-width:760px){section{grid-template-columns:repeat(3,1fr)}}</style>
 <strong>Rolla. &nbsp; / &nbsp; M35</strong><h1>Enam karakter film</h1><p>Huruf yang sama mewakili film yang sama di setiap adegan. Perbesar untuk melihat grain. Catat pilihanmu untuk warna kulit, area terang, dan detail bayangan sebelum membuka kunci.</p>
 <nav><a href="#s0">Potret</a><a href="#s1">Cahaya hangat</a><a href="#s2">Senja</a></nav>
 ${groups.map((group, i) => `<section id="s${i}"><h2>0${i + 1} &nbsp; / &nbsp; ${["Potret", "Cahaya hangat", "Senja"][i]}</h2>${order.map((index, j) => `<figure><img alt="Sampel ${letters[j]}" src="${group[index].data}"><figcaption>${letters[j]}</figcaption></figure>`).join("")}</section>`).join("")}
 <details><summary>Buka kunci nama film</summary>${order.map((index, j) => `<p>${letters[j]} · ${groups[0][index].name}</p>`).join("")}</details>
 <footer>Simulasi dari tiga foto contoh resolusi rendah. Hasil kamera iPhone dapat berbeda. Foto dari scikit-image 0.22.0 · NASA, Rachel Michetti, SpaceX.</footer></html>`;
    await writeFile("dist/film-review.html", html);
    console.log("Local review ready");
  }
} finally {
  await browser?.close();
  await server.close();
}
