import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import assert from "node:assert/strict";

const html = readFileSync(new URL("../public/404.html", import.meta.url), "utf8");

describe("Custom 404 page", () => {
  it("exists and is valid HTML", () => {
    assert.ok(html.length > 0, "404.html should not be empty");
    assert.ok(html.includes("<!doctype html>"), "should have doctype");
  });

  it("is an Arabic RTL page", () => {
    assert.match(html, /lang="ar"/, "should have lang=ar");
    assert.match(html, /dir="rtl"/, "should have dir=rtl");
    assert.ok(html.includes('<meta charset="UTF-8"'), "should declare UTF-8 charset");
  });

  it("has required meta tags", () => {
    assert.ok(html.includes('name="viewport"'), "should have viewport meta");
    assert.ok(html.includes('name="robots" content="noindex, nofollow"'), "should have noindex robots tag");
    assert.ok(html.includes('name="theme-color"'), "should have theme-color meta");
  });

  it("has correct page title", () => {
    assert.match(html, /<title>.*404.*<\/title>/, "title should contain 404");
    assert.match(html, /<title>.*BENO STORE.*<\/title>/, "title should contain BENO STORE");
  });

  it("references the BENO STORE brand", () => {
    assert.ok(html.includes("BENO"), "should contain BENO text");
    assert.ok(html.includes("STORE"), "should contain STORE text");
    assert.ok(html.includes("Beno Store"), "should contain Beno Store brand name");
  });

  it("displays the 404 error code", () => {
    assert.ok(html.includes("404"), "should display 404 error code");
  });

  it("has an Arabic error message", () => {
    assert.ok(html.includes("الصفحة غير موجودة"), "should show Arabic 'page not found' message");
  });

  it("has a link back to the homepage", () => {
    assert.match(html, /href="\/"/, "should have a link to /");
  });

  it("references FontAwesome icons", () => {
    assert.ok(html.includes("fontawesome"), "should reference FontAwesome");
  });

  it("includes Google Analytics gtag.js placeholder", () => {
    assert.ok(
      html.includes("googletagmanager.com/gtag/js?id=%REACT_APP_GTAG_ID%"),
      "should have gtag.js src with %REACT_APP_GTAG_ID% placeholder"
    );
    assert.ok(
      html.includes("gtag('config', '%REACT_APP_GTAG_ID%')") || html.includes('gtag("config", "%REACT_APP_GTAG_ID%")'),
      "should configure gtag with %REACT_APP_GTAG_ID% placeholder"
    );
  });

  it("has semantic HTML structure", () => {
    assert.ok(html.includes("<main"), "should have a main element");
    assert.ok(html.includes("<h1"), "should have an h1 heading");
    assert.ok(html.includes("<footer"), "should have a footer");
  });

  it("has a favicon reference", () => {
    assert.ok(html.includes('rel="icon"'), "should reference a favicon");
  });

  it("has inline styles (self-contained)", () => {
    assert.ok(html.includes("<style>"), "should include inline styles");
    assert.ok(html.includes("--color-primary"), "should use CSS custom properties");
  });

  it("has a back-to-home button and a back button", () => {
    assert.ok(html.includes("العودة للرئيسية"), "should have 'back to home' text");
    assert.ok(html.includes("history.back()") || html.includes("الرجوع"), "should have a back button");
  });

  it("footer contains copyright with year", () => {
    assert.ok(html.includes("BENO STORE"), "footer should mention brand");
    assert.ok(html.includes("جميع الحقوق محفوظة"), "footer should have copyright in Arabic");
  });
});
