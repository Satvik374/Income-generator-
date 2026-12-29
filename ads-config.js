// Advertisement Configuration and Management
// Replace placeholder values with your actual ad network credentials.
//
// Policy note: ads are loaded once, when the page loads. This file
// deliberately does NOT auto-refresh ad units or re-request ads on a
// timer — refreshing AdSense units to inflate impressions is invalid
// traffic and can get the account suspended.

const AdConfig = {
    // Google AdSense Configuration
    adsense: {
        publisherId: 'ca-pub-9578468690172928', // Your AdSense publisher ID
        adSlots: {
            header: '3538438029',     // Your INCOME ad slot ID
            midContent: '3538438029', // Your INCOME ad slot ID
            footer: '3538438029',     // Your INCOME ad slot ID
            sidebar: '3538438029'     // Your INCOME ad slot ID
        },
        autoAds: true // Enable auto ads for automatic optimization
    },

    // Media.net Configuration (AdSense Alternative)
    mediaNet: {
        customerId: 'XXXXXXXX', // Replace with your Media.net customer ID
        enabled: false // Set to true (with a real ID) to enable Media.net ads
    },

    // PropellerAds Configuration (AdSense Alternative)
    propellerAds: {
        zoneId: 'XXXXXXX', // Replace with your PropellerAds zone ID
        enabled: false // Set to true (with a real ID) to enable PropellerAds
    },

    // Ad Settings
    settings: {
        enableAdBlock: true,     // Show a dismissible note to users with ad blockers
        maxAdsPerPage: 5,        // Maximum number of ads per page
        mobileOptimized: true    // Optimize ads for mobile devices
    }
};

// A network only loads when it is enabled AND its ID is no longer the
// template placeholder.
function adNetworkReady(network) {
    const id = network.customerId || network.zoneId || network.publisherId || '';
    return Boolean(id) && !id.includes('XXXX');
}

// Everything below needs a browser; guarding it keeps this file loadable
// (and testable) under Node.
if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', function () {
        initializeAds();
        optimizeForMobile();
        setTimeout(optimizeRevenue, 10000);
    });
}

function initializeAds() {
    if (adNetworkReady(AdConfig.adsense)) {
        initializeAdSense();
    }
    if (AdConfig.mediaNet.enabled && adNetworkReady(AdConfig.mediaNet)) {
        initializeMediaNet();
    }
    if (AdConfig.propellerAds.enabled && adNetworkReady(AdConfig.propellerAds)) {
        initializePropellerAds();
    }
    setupAdABTest();
    if (AdConfig.settings.enableAdBlock) {
        detectAdBlocker();
    }
}

function initializeAdSense() {
    if (AdConfig.adsense.autoAds) {
        (window.adsbygoogle = window.adsbygoogle || []).push({
            google_ad_client: AdConfig.adsense.publisherId,
            enable_page_level_ads: true
        });
    }
    trackAdPerformance('adsense');
}

function initializeMediaNet() {
    const script = document.createElement('script');
    script.type = 'text/javascript';
    script.async = true;
    script.src = `https://contextual.media.net/dmedianet.js?cid=${encodeURIComponent(AdConfig.mediaNet.customerId)}`;
    document.head.appendChild(script);
    trackAdPerformance('medianet');
}

function initializePropellerAds() {
    window.propellerAdsConfig = {
        zoneId: AdConfig.propellerAds.zoneId
    };
    trackAdPerformance('propellerads');
}

// A/B test which placement variant a returning visitor sees. This only
// toggles a CSS class; it never re-requests or refreshes an ad unit.
function setupAdABTest() {
    let testGroup = localStorage.getItem('adTestGroup');
    if (testGroup !== 'A' && testGroup !== 'B') {
        testGroup = Math.random() < 0.5 ? 'A' : 'B';
        localStorage.setItem('adTestGroup', testGroup);
    }
    if (testGroup === 'B') {
        document.body.classList.add('ad-test-group-b');
    }
}

// Build one labelled ad unit with DOM APIs and request it exactly once.
// (A <script> inserted via innerHTML never runs, which is why the old
// floating/dynamic ads silently never loaded.)
function createAdUnit(slot, format) {
    const wrapper = document.createElement('div');
    wrapper.className = 'ad-container dynamic-ad';

    const ins = document.createElement('ins');
    ins.className = 'adsbygoogle';
    ins.style.display = 'block';
    ins.dataset.adClient = AdConfig.adsense.publisherId;
    ins.dataset.adSlot = slot;
    ins.dataset.adFormat = format || 'auto';
    wrapper.appendChild(ins);
    return wrapper;
}

function requestAd() {
    try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch (error) {
        console.log('Ad request error:', error);
    }
}

function adCount() {
    return document.querySelectorAll('.adsbygoogle').length;
}

// Detect ad blockers and show a dismissible banner (not a blocking wall:
// visitors can always keep reading).
function detectAdBlocker() {
    const testAd = document.createElement('div');
    testAd.className = 'adsbox';
    testAd.style.position = 'absolute';
    testAd.style.left = '-9999px';
    testAd.textContent = ' ';
    document.body.appendChild(testAd);

    setTimeout(() => {
        const blocked = testAd.offsetHeight === 0;
        testAd.remove();
        if (blocked) {
            showAdBlockerMessage();
        }
    }, 100);
}

function showAdBlockerMessage() {
    if (document.querySelector('.adblock-message')) return;

    const message = document.createElement('div');
    message.className = 'adblock-message';
    message.setAttribute('role', 'note');

    const text = document.createElement('p');
    text.textContent =
        'This free site is supported by ads. If you find it useful, ' +
        'please consider whitelisting it in your ad blocker.';
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = 'Continue';
    close.addEventListener('click', () => message.remove());
    message.append(text, close);

    message.style.cssText = `
        position: fixed;
        bottom: 0;
        left: 0;
        right: 0;
        background: rgba(0,0,0,0.9);
        color: white;
        z-index: 10000;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 16px;
        padding: 12px 20px;
        font-size: 0.95rem;
    `;

    document.body.appendChild(message);
}

// Track which ad networks loaded, without storing user-agent fingerprints.
function trackAdPerformance(network) {
    try {
        const adPerformance = JSON.parse(localStorage.getItem('adPerformance') || '[]');
        adPerformance.push({ network, timestamp: new Date().toISOString() });
        localStorage.setItem('adPerformance', JSON.stringify(adPerformance.slice(-100)));
    } catch (error) {
        // Storage may be unavailable; analytics are optional.
    }

    if (typeof gtag !== 'undefined') {
        gtag('event', 'ad_network_load', {
            event_category: 'Advertising',
            event_label: network,
            transport_type: 'beacon'
        });
    }
}

// Mobile ad optimization: fewer units on small screens.
function optimizeForMobile() {
    if (window.innerWidth >= 768) return;
    document.querySelectorAll('.ad-container').forEach((ad, index) => {
        if (index > 2) { // Only show first 3 ads on mobile
            ad.style.display = 'none';
        }
    });
    document.querySelectorAll('.adsbygoogle').forEach(ad => {
        ad.style.maxWidth = '100%';
        ad.style.height = 'auto';
    });
}

// Offer one extra, clearly labelled ad placement to engaged readers.
// Still a single request per unit — no refresh timers.
function optimizeRevenue() {
    const timeOnSite = performance.now();
    const scrollable = document.body.scrollHeight - window.innerHeight;
    const scrollDepth = scrollable > 0
        ? Math.round((window.scrollY / scrollable) * 100)
        : 0;

    if (timeOnSite > 60000 && scrollDepth > 50 &&
        adCount() < AdConfig.settings.maxAdsPerPage) {
        addDynamicAd();
    }
    if (scrollDepth > 75) {
        showFloatingAd();
    }
}

function showFloatingAd() {
    if (document.querySelector('.floating-ad')) return;
    if (adCount() >= AdConfig.settings.maxAdsPerPage) return;

    const floatingAd = createAdUnit(AdConfig.adsense.adSlots.sidebar, 'rectangle');
    floatingAd.classList.add('floating-ad');

    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'close-floating-ad';
    close.setAttribute('aria-label', 'Close advertisement');
    close.textContent = '×';
    close.addEventListener('click', () => floatingAd.remove());
    floatingAd.prepend(close);

    floatingAd.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        z-index: 1000;
        background: white;
        border-radius: 8px;
        box-shadow: 0 5px 15px rgba(0,0,0,0.3);
        max-width: 300px;
    `;

    document.body.appendChild(floatingAd);
    requestAd();
}

function addDynamicAd() {
    const content = document.querySelector('.methods-section .container');
    if (!content) return;
    content.appendChild(createAdUnit(AdConfig.adsense.adSlots.sidebar, 'auto'));
    requestAd();
}

// Export for tests and other scripts
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { AdConfig, adNetworkReady };
}
