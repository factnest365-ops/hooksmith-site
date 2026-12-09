#!/usr/bin/env node
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const home = resolve(process.argv[2] ?? fileURLToPath(new URL("../index.html", import.meta.url)));
const root = dirname(home);
const pages = new Map([
  ["/", readFileSync(home, "utf8")],
  ["/company", readFileSync(join(root, "company.html"), "utf8")],
  ["/careers", readFileSync(join(root, "careers.html"), "utf8")],
]);
const vercel = JSON.parse(readFileSync(join(root, "vercel.json"), "utf8"));
assert.equal(vercel.cleanUrls, true, "Company and Careers need extensionless routes");
assert.equal(vercel.trailingSlash, false, "Use the canonical paths");

for (const [route, html] of pages) {
  assert.match(html, /^<!doctype html>\s*<html lang="en">/i, route);
  assert.match(html, /<title>[^<]+<\/title>/, route);
  assert.match(html, /<meta name="description" content="[^"]+">/, route);
  assert.match(html, /<meta name="viewport" content="width=device-width, initial-scale=1">/, route);
  assert.ok(html.includes(`rel="canonical" href="https://www.gethooksmith.com${route}"`), route);
  assert.equal([...html.matchAll(/<h1\b/g)].length, 1, route);
  assert.match(html, /href="#main">Skip to content<\/a>/, route);
  assert.match(html, /<main id="main">/, route);
  assert.match(html, /href="\/company"/, route);
  assert.match(html, /href="\/careers"/, route);
  assert.doesNotMatch(html, /\b(?:Cairo|Egypt|Father|contracting party|restoration|water|fire)\b/i, route);
  assert.doesNotMatch(html, /\$\s*\d|two.second|free month|tel:|<form\b/i, route);

  for (const [, link] of html.matchAll(/\b(?:href|src)="(\/[^"]*|#[^"]+)"/g)) {
    const [path, fragment] = link.split("#");
    if (path.startsWith("/assets/")) {
      assert.ok(existsSync(join(root, path)), `${route} → ${link}`);
      continue;
    }

    const target = pages.get(path || route);
    assert.ok(target, `${route} → ${link}`);
    if (fragment) assert.ok(target.includes(`id="${fragment}"`), `${route} → ${link}`);
  }
}

const homepage = pages.get("/");
const schema = JSON.parse(homepage.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
assert.equal(schema.areaServed, "Worldwide", "Hooksmith serves clients worldwide");
assert.match(pages.get("/company"), /India-based web design studio serving clients worldwide/);
for (const route of ["/company", "/careers"]) {
  assert.match(pages.get(route), /local service businesses/);
  assert.doesNotMatch(pages.get(route), /growth (?:partner|systems)/i);
}
assert.doesNotMatch(homepage, /\/assets\/web(?:1|2|4|8|9|10|11)\.(?:mp4|jpg)/, "Do not serve the still clip or template previews with baked-in proof claims");
assert.equal(existsSync(join(root, "assets/web9.mp4")), false, "Remove the unused single-frame video");
for (const asset of ["web1.mp4", "web1.jpg", "web2.mp4", "web2.jpg", "web4.mp4", "web4.jpg", "web8.mp4", "web8.jpg", "web9.jpg", "web10.mp4", "web10.jpg", "web11.mp4", "web11.jpg"]) {
  assert.equal(existsSync(join(root, "assets", asset)), false, `Remove unused ${asset}`);
}
const marquee = homepage.match(/<section class="mq"[\s\S]*?<\/section>/)[0];
const clips = [...marquee.matchAll(/src="(\/assets\/web\d+\.mp4)"/g)].map(([, src]) => src);
assert.equal(clips.length, 9, "Use three audited clips repeated only for the continuous loop");
assert.equal(new Set(clips).size, 3);
for (const clip of new Set(clips)) assert.equal(clips.filter(src => src === clip).length, 3);
assert.ok(!clips.includes("/assets/web6.mp4"), "Work 03 keeps its exclusive template");
assert.match(homepage, /<h1[^>]*aria-label="Hooksmith">/);
assert.ok(homepage.includes("/assets/ring.webp") && readFileSync(join(root, "assets/site.css"), "utf8").includes("wall.webp"), "MK hero media");
for (const service of ["Business Websites", "Landing Pages", "Website Redesigns", "Mobile-First Design", "Tap-to-Call and WhatsApp Buttons", "Search-Ready Setup"]) {
  assert.ok(homepage.includes(`<h3>${service}</h3>`), service);
}
assert.doesNotMatch(homepage, /OpenBot|rebuilt in Rust|Reviews and referrals|\bGEO\b/i, "Homepage stays web-design only");
assert.equal(new Set([...homepage.matchAll(/href="mailto:([^?"]+)/g)].map(([, email]) => email)).size, 1, "One contact email");
assert.ok(homepage.includes("mailto:gethooksmith@gmail.com"), "Contact email");
assert.doesNotMatch(homepage, /id="(?:company|careers)"/, "Use standalone Company and Careers pages");
assert.match(pages.get("/careers"), /No open positions/);
assert.doesNotMatch(pages.get("/careers"), /apply now|mailto:/i);
assert.match(readFileSync(join(root, "assets/site.css"), "utf8"), /thermal-field\.png/);
assert.ok(existsSync(join(root, "assets/thermal-field.png")));

console.log("Site contract passed for /, /company and /careers.");
