// Tests for the site's pure helpers and honesty/policy invariants.
// Run with: npm test  (node --test tests/)
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const script = require(path.join(root, 'script.js'));
const { AdConfig, adNetworkReady } = require(path.join(root, 'ads-config.js'));
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const scriptSource = fs.readFileSync(path.join(root, 'script.js'), 'utf8');
const adsSource = fs.readFileSync(path.join(root, 'ads-config.js'), 'utf8');

test('both browser scripts load under Node without a DOM', () => {
    assert.equal(typeof script.validateEmail, 'function');
    assert.equal(typeof adNetworkReady, 'function');
});

test('validateEmail accepts real addresses and rejects junk', () => {
    assert.equal(script.validateEmail('reader@example.com'), true);
    assert.equal(script.validateEmail('not-an-email'), false);
    assert.equal(script.validateEmail('a@b'), false);
    assert.equal(script.validateEmail(''), false);
    assert.equal(script.validateEmail(undefined), false);
});

test('calculator math: visitors x conversion x commission', () => {
    const result = script.calculateAffiliateIncome(10000, 2, 25);
    assert.equal(result.monthly, 5000);
    assert.equal(result.yearly, 60000);
});

test('calculator rejects impossible inputs instead of printing fantasy numbers', () => {
    assert.match(script.calculateAffiliateIncome(10000, 150, 25).error, /between 0 and 100/);
    assert.match(script.calculateAffiliateIncome(0, 2, 25).error, /visitors/);
    assert.match(script.calculateAffiliateIncome(-5, 2, 25).error, /visitors/);
    assert.match(script.calculateAffiliateIncome(10000, 2, 0).error, /commission/);
    assert.match(script.calculateAffiliateIncome(NaN, 2, 25).error, /number in every field/);
});

test('placeholder config keeps checkout and newsletter honestly off', () => {
    assert.equal(script.isPlaceholder('pk_test_XXXXXXXXXXXXXXXXXXXXXXXX'), true);
    assert.equal(script.isPlaceholder('price_starter_monthly'), true);
    assert.equal(script.isPlaceholder(''), true);
    assert.equal(script.isPlaceholder('pk_live_abc123'), false);
    assert.equal(script.checkoutConfigured('starter'), false);
    assert.equal(script.newsletterConfigured(), false);
});

test('ad networks with placeholder IDs never load', () => {
    assert.equal(adNetworkReady(AdConfig.mediaNet), false);
    assert.equal(adNetworkReady(AdConfig.propellerAds), false);
    assert.equal(adNetworkReady(AdConfig.adsense), true);
});

test('ads are never auto-refreshed and never eval-ed', () => {
    assert.equal(AdConfig.settings.refreshRate, undefined);
    assert.doesNotMatch(adsSource, /setInterval\([^)]*refresh/i);
    assert.doesNotMatch(adsSource, /\beval\s*\(/);
    assert.doesNotMatch(scriptSource, /\beval\s*\(/);
});

test('every affiliate link is labelled sponsored and opener-safe', () => {
    const links = html.match(/<a [^>]*class="affiliate-link"[^>]*>/g) || [];
    assert.ok(links.length >= 6, `expected affiliate links, found ${links.length}`);
    for (const link of links) {
        assert.match(link, /rel="sponsored noopener noreferrer"/, link);
    }
});

test('page carries affiliate and earnings disclosures', () => {
    assert.match(html, /Affiliate disclosure/);
    assert.match(html, /Earnings disclaimer/);
    assert.match(html, /illustrative examples/);
});

test('no fake-success paths remain', () => {
    assert.doesNotMatch(scriptSource, /income-starter-kit\.pdf/);
    assert.doesNotMatch(scriptSource, /Earn us a commission/);
    assert.doesNotMatch(scriptSource, /emailSubscribers|loadEmailSubscriberCount/);
    assert.match(html, /id="checkout-note"/);
});

test('calculator and email inputs have labels', () => {
    for (const id of ['visitors', 'conversion', 'commission', 'email']) {
        assert.match(html, new RegExp(`<label[^>]*for="${id}"`), id);
    }
    assert.match(html, /id="income-result" class="result" aria-live="polite"/);
});
