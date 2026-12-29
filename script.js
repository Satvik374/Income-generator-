// Income Generator Hub - JavaScript Functionality
//
// Configuration: replace the placeholders below with real values to enable
// each feature. Until then the site says so honestly instead of pretending
// a checkout or newsletter signup succeeded.
const SITE_CONFIG = {
    // Stripe publishable key (pk_live_... or pk_test_...) and the Price IDs
    // created in the Stripe dashboard for each plan.
    stripePublishableKey: 'pk_test_XXXXXXXXXXXXXXXXXXXXXXXX',
    stripePriceIds: {
        starter: 'price_starter_monthly',
        pro: 'price_pro_monthly',
        elite: 'price_elite_monthly'
    },
    // Endpoint that accepts POST { email } as JSON and returns 2xx on
    // success (your newsletter provider or a small serverless function).
    // Leave empty while no newsletter backend exists.
    newsletterEndpoint: ''
};

// A value still counts as unconfigured when it is empty or still contains
// the template placeholders shipped with this site.
function isPlaceholder(value) {
    return !value ||
        typeof value !== 'string' ||
        value.includes('XXXX') ||
        value === 'GA_MEASUREMENT_ID' ||
        /^price_(starter|pro|elite)_monthly$/.test(value);
}

function checkoutConfigured(plan) {
    return !isPlaceholder(SITE_CONFIG.stripePublishableKey) &&
        !isPlaceholder(SITE_CONFIG.stripePriceIds[plan]);
}

function newsletterConfigured() {
    return !isPlaceholder(SITE_CONFIG.newsletterEndpoint);
}

// Pure affiliate-income estimate, shared by the calculator UI and tests.
// Returns { monthly, yearly } or { error } with a visitor-facing reason.
function calculateAffiliateIncome(visitors, conversionRate, avgCommission) {
    if (![visitors, conversionRate, avgCommission].every(Number.isFinite)) {
        return { error: 'Please enter a number in every field.' };
    }
    if (visitors <= 0) {
        return { error: 'Monthly visitors must be more than zero.' };
    }
    if (conversionRate <= 0 || conversionRate > 100) {
        return { error: 'Conversion rate must be between 0 and 100 percent.' };
    }
    if (avgCommission <= 0) {
        return { error: 'Average commission must be more than zero.' };
    }
    const monthly = visitors * (conversionRate / 100) * avgCommission;
    return { monthly, yearly: monthly * 12 };
}

function formatCurrency(amount) {
    return amount.toLocaleString('en-US', {
        style: 'currency',
        currency: 'USD',
        maximumFractionDigits: 2
    });
}

function validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return typeof email === 'string' && emailRegex.test(email);
}

// Everything below needs a browser; guarding it keeps this file loadable
// (and testable) under Node.
if (typeof document !== 'undefined') {
    initSite();
}

function initSite() {
    let stripe = null;

    document.addEventListener('DOMContentLoaded', function () {
        initThemeToggle();
        initializeStripe();
        setupEventListeners();
        animateStats();
        updateFooterYear();
        updateCheckoutNote();
        trackPageView();
    });

    // Theme Toggle Functionality
    function initThemeToggle() {
        const themeToggle = document.getElementById('theme-toggle');
        if (!themeToggle) return;
        const html = document.documentElement;

        const savedTheme = localStorage.getItem('theme') || 'light';
        html.setAttribute('data-theme', savedTheme);
        updateThemeIcon(savedTheme);

        themeToggle.addEventListener('click', () => {
            const newTheme = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
            html.setAttribute('data-theme', newTheme);
            localStorage.setItem('theme', newTheme);
            updateThemeIcon(newTheme);
        });
    }

    function updateThemeIcon(theme) {
        const lightIcon = document.querySelector('.theme-btn .light-icon');
        const darkIcon = document.querySelector('.theme-btn .dark-icon');
        if (!lightIcon || !darkIcon) return;
        lightIcon.style.display = theme === 'dark' ? 'none' : 'block';
        darkIcon.style.display = theme === 'dark' ? 'block' : 'none';
    }

    function initializeStripe() {
        if (checkoutConfigured('starter') && typeof Stripe !== 'undefined') {
            stripe = Stripe(SITE_CONFIG.stripePublishableKey);
        }
    }

    // If checkout is not configured yet, say so next to the pricing cards
    // instead of letting visitors discover it via a broken payment page.
    function updateCheckoutNote() {
        const note = document.getElementById('checkout-note');
        if (note && checkoutConfigured('starter')) {
            note.remove();
        }
    }

    function updateFooterYear() {
        const year = document.getElementById('footer-year');
        if (year) year.textContent = String(new Date().getFullYear());
    }

    function trackPageView() {
        if (typeof gtag !== 'undefined') {
            gtag('event', 'page_view', {
                page_title: document.title,
                page_location: window.location.href
            });
        }
    }

    function setupEventListeners() {
        const emailForm = document.getElementById('email-form');
        if (emailForm) {
            emailForm.addEventListener('submit', handleEmailSignup);
        }

        document.querySelectorAll('.affiliate-link').forEach(link => {
            link.addEventListener('click', trackAffiliateClick);
        });

        const navToggle = document.querySelector('.nav-toggle');
        const navMenu = document.querySelector('.nav-menu');
        if (navToggle && navMenu) {
            navToggle.addEventListener('click', () => {
                const open = navMenu.classList.toggle('active');
                navToggle.setAttribute('aria-expanded', String(open));
            });
        }

        document.querySelectorAll('.nav-menu a[href^="#"]').forEach(link => {
            link.addEventListener('click', handleSmoothScroll);
        });

        window.addEventListener('scroll', trackScrollDepth, { passive: true });
    }

    // Handle email signup (lead generation)
    async function handleEmailSignup(e) {
        e.preventDefault();

        const emailInput = document.getElementById('email');
        const email = emailInput.value.trim();
        const submitButton = e.target.querySelector('button[type="submit"]');

        if (!validateEmail(email)) {
            showNotification('Please enter a valid email address.', 'error');
            return;
        }

        if (!newsletterConfigured()) {
            showNotification(
                'The newsletter is not set up yet, so we cannot take signups right now. ' +
                'Your email was not stored or sent anywhere.',
                'info'
            );
            return;
        }

        submitButton.classList.add('loading');
        submitButton.disabled = true;

        try {
            const response = await fetch(SITE_CONFIG.newsletterEndpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email })
            });
            if (!response.ok) {
                throw new Error('Subscription failed');
            }
            trackEmailSignup();
            showNotification('Thanks for subscribing — please check your inbox to confirm.', 'success');
            emailInput.value = '';
        } catch (error) {
            console.error('Email signup error:', error);
            showNotification('Signup failed. Please try again later.', 'error');
        } finally {
            submitButton.classList.remove('loading');
            submitButton.disabled = false;
        }
    }

    // Record that a signup happened, without keeping the address itself in
    // the browser. Capped so storage cannot grow without bound.
    function trackEmailSignup() {
        if (typeof gtag !== 'undefined') {
            gtag('event', 'lead_generation', {
                event_category: 'Email',
                event_label: 'Newsletter Signup',
                value: 1
            });
        }
        recordLocalEvent('conversions', { type: 'email_signup', timestamp: new Date().toISOString() });
    }

    function trackAffiliateClick(e) {
        const link = e.currentTarget;
        const product = link.dataset.product || 'partner site';

        if (typeof gtag !== 'undefined') {
            gtag('event', 'affiliate_click', {
                event_category: 'Affiliate',
                event_label: product,
                transport_type: 'beacon'
            });
        }
        recordLocalEvent('affiliateClicks', {
            product,
            timestamp: new Date().toISOString()
        });
        showNotification(`Opening ${product} in a new tab.`, 'info');
    }

    function recordLocalEvent(key, event) {
        try {
            const events = JSON.parse(localStorage.getItem(key) || '[]');
            events.push(event);
            localStorage.setItem(key, JSON.stringify(events.slice(-100)));
        } catch (error) {
            // Storage may be unavailable (private mode); analytics are optional.
        }
    }

    // Handle premium subscription (Stripe integration)
    async function subscribe(plan) {
        if (!checkoutConfigured(plan) || !stripe) {
            showNotification(
                'Premium checkout is not set up yet, so no payment was taken. ' +
                'Please check back once payments are live.',
                'info'
            );
            return;
        }

        try {
            if (typeof gtag !== 'undefined') {
                gtag('event', 'subscription_attempt', {
                    event_category: 'Subscription',
                    event_label: plan,
                    value: getPlanValue(plan)
                });
            }

            const { error } = await stripe.redirectToCheckout({
                lineItems: [{ price: SITE_CONFIG.stripePriceIds[plan], quantity: 1 }],
                mode: 'subscription',
                successUrl: `${window.location.origin}/success?plan=${plan}`,
                cancelUrl: `${window.location.origin}/cancel`
            });

            if (error) {
                console.error('Stripe error:', error);
                showNotification('Payment could not be started. Please try again.', 'error');
            }
        } catch (error) {
            console.error('Subscription error:', error);
            showNotification('Something went wrong. Please try again.', 'error');
        }
    }

    function getPlanValue(plan) {
        const values = { starter: 29, pro: 79, elite: 199 };
        return values[plan] || 0;
    }

    // Affiliate income calculator UI
    function calculateIncome() {
        const visitors = parseFloat(document.getElementById('visitors').value);
        const conversionRate = parseFloat(document.getElementById('conversion').value);
        const avgCommission = parseFloat(document.getElementById('commission').value);
        const resultDiv = document.getElementById('income-result');

        const result = calculateAffiliateIncome(visitors, conversionRate, avgCommission);
        resultDiv.textContent = '';

        if (result.error) {
            showNotification(result.error, 'error');
            resultDiv.textContent = result.error;
            return;
        }

        const heading = document.createElement('h4');
        heading.textContent = 'Estimated potential income (not a guarantee):';
        const monthly = document.createElement('p');
        monthly.textContent = `Monthly: ${formatCurrency(result.monthly)}`;
        const yearly = document.createElement('p');
        yearly.textContent = `Yearly: ${formatCurrency(result.yearly)}`;
        resultDiv.append(heading, monthly, yearly);

        if (typeof gtag !== 'undefined') {
            gtag('event', 'calculator_use', {
                event_category: 'Tools',
                event_label: 'Income Calculator',
                value: Math.round(result.monthly)
            });
        }
    }

    // Track scroll depth milestones for engagement metrics
    let maxScrollDepth = 0;
    const reportedMilestones = new Set();
    function trackScrollDepth() {
        const scrollable = document.body.scrollHeight - window.innerHeight;
        if (scrollable <= 0) return;
        const scrollDepth = Math.round((window.scrollY / scrollable) * 100);
        if (scrollDepth <= maxScrollDepth) return;
        maxScrollDepth = scrollDepth;

        [25, 50, 75, 90].forEach(milestone => {
            if (scrollDepth >= milestone && !reportedMilestones.has(milestone)) {
                reportedMilestones.add(milestone);
                if (typeof gtag !== 'undefined') {
                    gtag('event', 'scroll_depth', {
                        event_category: 'Engagement',
                        event_label: `${milestone}%`,
                        value: milestone
                    });
                }
            }
        });
    }

    // Animate statistics on page load (skipped for reduced-motion users)
    function animateStats() {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        document.querySelectorAll('.stat-card h3').forEach(stat => {
            const finalValue = stat.textContent;
            const numericValue = parseInt(finalValue.replace(/[^0-9]/g, ''), 10);
            if (isNaN(numericValue)) return;

            let currentValue = 0;
            const increment = numericValue / 50;
            const timer = setInterval(() => {
                currentValue += increment;
                if (currentValue >= numericValue) {
                    stat.textContent = finalValue;
                    clearInterval(timer);
                } else {
                    const formatted = Math.floor(currentValue).toLocaleString();
                    stat.textContent = finalValue.replace(/[0-9,]+/, formatted);
                }
            }, 30);
        });
    }

    function handleSmoothScroll(e) {
        const targetId = e.currentTarget.getAttribute('href');
        const targetSection = targetId && document.querySelector(targetId);
        if (!targetSection) return; // Let the browser handle missing anchors.
        e.preventDefault();
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({
            top: targetSection.offsetTop - 80, // Account for fixed header
            behavior: reduceMotion ? 'auto' : 'smooth'
        });
    }

    // Show notifications to users. Built with textContent so a message can
    // never inject markup into the page.
    function showNotification(message, type = 'info') {
        const existingNotification = document.querySelector('.notification');
        if (existingNotification) {
            existingNotification.remove();
        }

        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.setAttribute('role', 'status');

        const text = document.createElement('span');
        text.textContent = message;
        const close = document.createElement('button');
        close.type = 'button';
        close.setAttribute('aria-label', 'Dismiss notification');
        close.textContent = '×';
        close.addEventListener('click', () => notification.remove());
        notification.append(text, close);

        notification.style.cssText = `
            position: fixed;
            top: 100px;
            right: 20px;
            background: ${type === 'success' ? '#28a745' : type === 'error' ? '#dc3545' : '#007bff'};
            color: white;
            padding: 15px 20px;
            border-radius: 5px;
            box-shadow: 0 5px 15px rgba(0,0,0,0.2);
            z-index: 10000;
            display: flex;
            align-items: center;
            gap: 10px;
            max-width: 400px;
            animation: slideIn 0.3s ease-out;
        `;

        if (!document.getElementById('notification-styles')) {
            const style = document.createElement('style');
            style.id = 'notification-styles';
            style.textContent = `
                @keyframes slideIn {
                    from { transform: translateX(100%); opacity: 0; }
                    to { transform: translateX(0); opacity: 1; }
                }
                .notification button {
                    background: none;
                    border: none;
                    color: white;
                    font-size: 18px;
                    cursor: pointer;
                    padding: 0;
                    width: 20px;
                    height: 20px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }
            `;
            document.head.appendChild(style);
        }

        document.body.appendChild(notification);
        setTimeout(() => notification.remove(), 5000);
    }

    // Buttons in index.html call these by name.
    window.subscribe = subscribe;
    window.calculateIncome = calculateIncome;
}

// Export pure helpers for testing
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        SITE_CONFIG,
        isPlaceholder,
        checkoutConfigured,
        newsletterConfigured,
        calculateAffiliateIncome,
        formatCurrency,
        validateEmail
    };
}
