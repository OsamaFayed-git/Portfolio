document.addEventListener('DOMContentLoaded', () => {
    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finePointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
    const motionToggle = document.getElementById('motion-toggle');
    const motionLabel = motionToggle ? motionToggle.querySelector('.motion-label') : null;
    const MOTION_KEY = 'portfolio-motion-preference';
    let motionOverride = null;

    try {
        const stored = localStorage.getItem(MOTION_KEY);
        if (stored === 'full' || stored === 'reduce') motionOverride = stored;
    } catch (err) {
        motionOverride = null;
    }

    function isMotionEnabled() {
        if (motionOverride === 'full') return true;
        if (motionOverride === 'reduce') return false;
        return !reducedMotionQuery.matches;
    }

    function syncMotionUI() {
        const enabled = isMotionEnabled();
        if (enabled && reducedMotionQuery.matches) {
            document.documentElement.setAttribute('data-motion', 'full');
        } else if (!enabled) {
            document.documentElement.setAttribute('data-motion', 'reduce');
        } else {
            document.documentElement.removeAttribute('data-motion');
        }

        if (motionToggle) {
            const shouldShowToggle = reducedMotionQuery.matches || motionOverride !== null;
            motionToggle.hidden = !shouldShowToggle;
            motionToggle.setAttribute('aria-pressed', String(enabled));
            if (motionLabel) {
                motionLabel.textContent = enabled ? 'Effects: On' : 'Enable effects';
            }
        }
    }

    syncMotionUI();

    // 1. Navbar Scroll Effect, XP Progress Bar & Hero Parallax
    const navbar = document.getElementById('navbar');
    const xpBarFill = navbar.querySelector('.xp-bar-fill');
    const hero = document.getElementById('hero');
    const heroContent = hero ? hero.querySelector('.hero-content') : null;
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.nav-link');
    let scrollTicking = false;
    let lastScrollY = window.scrollY;
    let scrollVelocity = 0;

    function updateScrollUI() {
        const scrollTop = window.scrollY;
        scrollVelocity = scrollTop - lastScrollY;
        lastScrollY = scrollTop;

        navbar.classList.toggle('scrolled', scrollTop > 50);

        if (xpBarFill) {
            const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
            const progress = maxScroll > 0 ? Math.min(1, Math.max(0, scrollTop / maxScroll)) : 0;
            xpBarFill.style.setProperty('--xp', progress.toFixed(4));
        }

        if (hero && heroContent && isMotionEnabled()) {
            const h = hero.offsetHeight || window.innerHeight;
            const ratio = Math.min(1, Math.max(0, scrollTop / h));
            heroContent.style.setProperty('--parallax-y', `${(ratio * 64).toFixed(1)}px`);
            heroContent.style.setProperty('--hero-opacity', `${(1 - ratio * 0.85).toFixed(3)}`);
        } else if (heroContent) {
            heroContent.style.removeProperty('--parallax-y');
            heroContent.style.removeProperty('--hero-opacity');
        }

        let current = '';
        sections.forEach(section => {
            const sectionTop = section.offsetTop - 100;
            if (scrollTop > sectionTop && scrollTop <= sectionTop + section.offsetHeight) {
                current = section.getAttribute('id');
            }
        });
        navLinks.forEach(link => {
            link.classList.toggle('active', link.getAttribute('href') === `#${current}`);
        });

        scrollTicking = false;
    }

    function requestScrollUI() {
        if (!scrollTicking) {
            scrollTicking = true;
            requestAnimationFrame(updateScrollUI);
        }
    }

    window.addEventListener('scroll', requestScrollUI, { passive: true });
    window.addEventListener('resize', requestScrollUI, { passive: true });
    updateScrollUI();

    // 2. Mobile Menu Toggle
    const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
    const mobileMenuOverlay = document.querySelector('.mobile-menu-overlay');
    const mobileNavLinks = document.querySelectorAll('.mobile-nav-link');
    let isMenuOpen = false;

    function toggleMenu() {
        isMenuOpen = !isMenuOpen;
        mobileMenuOverlay.classList.toggle('open', isMenuOpen);
        mobileMenuOverlay.setAttribute('aria-hidden', String(!isMenuOpen));
        mobileMenuBtn.setAttribute('aria-expanded', String(isMenuOpen));
        mobileMenuBtn.setAttribute('aria-label', isMenuOpen ? 'Close menu' : 'Open menu');
        mobileMenuBtn.innerHTML = isMenuOpen
            ? '<i data-lucide="x" aria-hidden="true"></i>'
            : '<i data-lucide="menu" aria-hidden="true"></i>';
        lucide.createIcons();
        document.body.style.overflow = isMenuOpen ? 'hidden' : '';
    }

    mobileMenuBtn.addEventListener('click', toggleMenu);
    mobileNavLinks.forEach(link => {
        link.addEventListener('click', () => { if (isMenuOpen) toggleMenu(); });
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && isMenuOpen) {
            toggleMenu();
            mobileMenuBtn.focus();
        }
    });

    // 3. Staggered Section Reveals (Fade Up)
    const revealGroups = document.querySelectorAll('section[id] .section-container');
    const elementsToAnimate = [];

    revealGroups.forEach(group => {
        const items = group.querySelectorAll(
            '.section-title, .section-description, .philosophy-card, .skills-panel, .project-card, .social-card'
        );
        items.forEach((el, index) => {
            el.classList.add('fade-up');
            if (isMotionEnabled()) {
                el.style.setProperty('--reveal-delay', `${Math.min(index * 65, 260)}ms`);
            }
            elementsToAnimate.push(el);
        });
    });

    if (!isMotionEnabled()) {
        elementsToAnimate.forEach(el => el.classList.add('visible'));
    } else {
        const revealObserver = new IntersectionObserver((entries, obs) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                    obs.unobserve(entry.target);
                }
            });
        }, { threshold: 0.1 });
        elementsToAnimate.forEach(el => revealObserver.observe(el));
    }

    // 4. Hero Title Letter-by-Letter Ignition + Heat Shimmer
    const heroTitle = document.querySelector('.hero-title');
    const heroTitleText = heroTitle ? heroTitle.textContent : '';
    let shimmerTimer = null;

    function playHeroIgnition() {
        if (!heroTitle) return;
        clearTimeout(shimmerTimer);
        heroTitle.classList.remove('is-igniting', 'is-shimmering');

        if (!isMotionEnabled()) {
            heroTitle.textContent = heroTitleText;
            return;
        }

        heroTitle.textContent = '';
        let idx = 0;
        Array.from(heroTitleText).forEach(ch => {
            const span = document.createElement('span');
            span.className = ch === ' ' ? 'ignite-char is-space' : 'ignite-char';
            span.setAttribute('aria-hidden', 'true');
            span.style.setProperty('--i', String(idx));
            span.textContent = ch === ' ' ? '\u00A0' : ch;
            heroTitle.appendChild(span);
            idx++;
        });
        void heroTitle.offsetWidth;
        heroTitle.classList.add('is-igniting');

        const ignitionTotalMs = idx * 55 + 760;
        shimmerTimer = setTimeout(() => {
            if (isMotionEnabled()) {
                heroTitle.classList.remove('is-igniting');
                heroTitle.classList.add('is-shimmering');
            }
        }, ignitionTotalMs);
    }

    playHeroIgnition();

    // 5. Copy Email on Click
    const emailCard = document.getElementById('email-card');
    if (emailCard) {
        emailCard.addEventListener('click', (e) => {
            e.preventDefault();
            const email = emailCard.getAttribute('href').replace('mailto:', '');
            const textSpan = document.getElementById('email-text');
            const iconEl = emailCard.querySelector('svg, i');
            const originalText = textSpan.textContent;

            const showCopied = () => {
                textSpan.textContent = 'Copied to clipboard!';
                if (iconEl) iconEl.outerHTML = '<i data-lucide="check" aria-hidden="true"></i>';
                lucide.createIcons();
                setTimeout(() => {
                    textSpan.textContent = originalText;
                    const checkIcon = emailCard.querySelector('svg, i');
                    if (checkIcon) checkIcon.outerHTML = '<i data-lucide="mail" aria-hidden="true"></i>';
                    lucide.createIcons();
                }, 1800);
            };

            if (navigator.clipboard && window.isSecureContext) {
                navigator.clipboard.writeText(email).then(showCopied).catch(() => fallbackCopy(email, showCopied));
            } else {
                fallbackCopy(email, showCopied);
            }
        });
    }

    function fallbackCopy(text, onSuccess) {
        const textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.style.position = 'fixed';
        textArea.style.opacity = '0';
        document.body.appendChild(textArea);
        textArea.select();
        try {
            document.execCommand('copy');
            onSuccess();
        } catch (err) {
            console.error('Copy failed', err);
        }
        document.body.removeChild(textArea);
    }

    // 6. Lightbox Gallery (with focus trap, sentinels, and focus restore)
    const lightbox = document.getElementById('lightbox');
    const lightboxStage = lightbox.querySelector('.lightbox-stage');
    const lightboxCounter = lightbox.querySelector('.lightbox-counter');
    const lightboxDots = lightbox.querySelector('.lightbox-dots');
    const lightboxPrev = lightbox.querySelector('.lightbox-prev');
    const lightboxNext = lightbox.querySelector('.lightbox-next');
    const lightboxClose = lightbox.querySelector('.lightbox-close');
    const lightboxBackdrop = lightbox.querySelector('.lightbox-backdrop');
    const lightboxSentinelStart = lightbox.querySelector('[data-sentinel="start"]');
    const lightboxSentinelEnd = lightbox.querySelector('[data-sentinel="end"]');

    let galleryItems = [];
    let currentSlide = 0;
    let lastFocusedElement = null;

    function getLightboxFocusableElements() {
        return Array.from(
            lightbox.querySelectorAll(
                'button:not([disabled]), [href], iframe, video[controls], [tabindex]:not([tabindex="-1"]):not(.lightbox-sentinel)'
            )
        ).filter(el => el.offsetParent !== null);
    }

    function openLightbox(mediaEl) {
        const galleryData = mediaEl.getAttribute('data-gallery');
        if (!galleryData) return;

        try {
            galleryItems = JSON.parse(galleryData);
        } catch (e) {
            console.error('Invalid gallery data', e);
            return;
        }

        if (galleryItems.length === 0) return;

        lastFocusedElement = document.activeElement instanceof HTMLElement ? document.activeElement : mediaEl;
        currentSlide = 0;
        renderSlide();
        renderDots();
        updateCounter();
        updateNavButtons();

        lightbox.classList.add('open');
        lightbox.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
        requestAnimationFrame(() => lightboxClose.focus());
    }

    function closeLightbox() {
        lightbox.classList.remove('open');
        lightbox.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';

        const video = lightboxStage.querySelector('video');
        if (video) video.pause();

        galleryItems = [];
        lightboxStage.innerHTML = '';

        if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
            lastFocusedElement.focus();
        }
        lastFocusedElement = null;
    }

    function renderSlide() {
        const oldVideo = lightboxStage.querySelector('video');
        if (oldVideo) oldVideo.pause();

        const item = galleryItems[currentSlide];
        lightboxStage.innerHTML = '';

        if (item.type === 'youtube') {
            let videoId = '';

            if (item.src.includes('youtu.be/')) {
                videoId = item.src.split('youtu.be/')[1].split('?')[0];
            } else if (item.src.includes('youtube.com/embed/')) {
                videoId = item.src.split('youtube.com/embed/')[1].split('?')[0];
            } else if (item.src.includes('v=')) {
                videoId = item.src.split('v=')[1].split('&')[0];
            } else {
                videoId = item.src;
            }

            const iframe = document.createElement('iframe');
            iframe.referrerPolicy = 'strict-origin-when-cross-origin';
            iframe.src = `https://www.youtube.com/embed/${videoId}?rel=0`;
            iframe.title = item.alt || 'YouTube Video Player';
            iframe.frameBorder = '0';
            iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
            iframe.allowFullscreen = true;
            lightboxStage.appendChild(iframe);
        } else if (item.type === 'video') {
            const video = document.createElement('video');
            video.src = item.src;
            video.controls = true;
            video.autoplay = true;
            video.playsInline = true;
            if (item.alt) video.title = item.alt;
            lightboxStage.appendChild(video);
        } else {
            const img = document.createElement('img');
            img.src = item.src;
            img.alt = item.alt || '';
            lightboxStage.appendChild(img);
        }
    }

    function renderDots() {
        lightboxDots.innerHTML = '';
        if (galleryItems.length <= 1) return;

        galleryItems.forEach((_, i) => {
            const dot = document.createElement('button');
            dot.type = 'button';
            dot.className = 'lightbox-dot' + (i === currentSlide ? ' active' : '');
            dot.setAttribute('aria-label', `Go to slide ${i + 1}`);
            dot.addEventListener('click', () => {
                currentSlide = i;
                renderSlide();
                updateDots();
                updateCounter();
                updateNavButtons();
            });
            lightboxDots.appendChild(dot);
        });
    }

    function updateDots() {
        const dots = lightboxDots.querySelectorAll('.lightbox-dot');
        dots.forEach((dot, i) => {
            dot.classList.toggle('active', i === currentSlide);
        });
    }

    function updateCounter() {
        if (galleryItems.length <= 1) {
            lightboxCounter.textContent = '';
            return;
        }
        lightboxCounter.textContent = `${currentSlide + 1} / ${galleryItems.length}`;
    }

    function updateNavButtons() {
        const activeEl = document.activeElement;
        lightboxPrev.disabled = currentSlide === 0;
        lightboxNext.disabled = currentSlide === galleryItems.length - 1;

        if (activeEl === lightboxPrev && lightboxPrev.disabled) {
            (!lightboxNext.disabled ? lightboxNext : lightboxClose).focus();
        } else if (activeEl === lightboxNext && lightboxNext.disabled) {
            (!lightboxPrev.disabled ? lightboxPrev : lightboxClose).focus();
        }
    }

    function goToSlide(direction) {
        const next = currentSlide + direction;
        if (next < 0 || next >= galleryItems.length) return;
        currentSlide = next;
        renderSlide();
        updateDots();
        updateCounter();
        updateNavButtons();
    }

    document.querySelectorAll('.project-media.has-gallery').forEach(media => {
        media.addEventListener('click', () => openLightbox(media));
        media.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                openLightbox(media);
            }
        });
    });

    lightboxClose.addEventListener('click', closeLightbox);
    lightboxBackdrop.addEventListener('click', closeLightbox);
    lightboxPrev.addEventListener('click', () => goToSlide(-1));
    lightboxNext.addEventListener('click', () => goToSlide(1));

    if (lightboxSentinelStart) {
        lightboxSentinelStart.addEventListener('focus', () => {
            if (!lightbox.classList.contains('open')) return;
            const focusable = getLightboxFocusableElements();
            if (focusable.length > 0) focusable[focusable.length - 1].focus();
        });
    }
    if (lightboxSentinelEnd) {
        lightboxSentinelEnd.addEventListener('focus', () => {
            if (!lightbox.classList.contains('open')) return;
            const focusable = getLightboxFocusableElements();
            if (focusable.length > 0) focusable[0].focus();
        });
    }

    document.addEventListener('keydown', (e) => {
        if (!lightbox.classList.contains('open')) return;
        if (e.key === 'Escape') {
            closeLightbox();
            return;
        }
        if (e.key === 'ArrowLeft') {
            goToSlide(-1);
            return;
        }
        if (e.key === 'ArrowRight') {
            goToSlide(1);
            return;
        }
        if (e.key === 'Tab') {
            const focusable = getLightboxFocusableElements();
            if (focusable.length === 0) return;
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            const active = document.activeElement;

            if (e.shiftKey) {
                if (active === first || !lightbox.contains(active)) {
                    e.preventDefault();
                    last.focus();
                }
            } else if (active === last || !lightbox.contains(active)) {
                e.preventDefault();
                first.focus();
            }
        }
    });

    // 7. Forge Cards: 3D Tilt & Flame-Lit Cursor Border (desktop fine pointer)
    const forgeCards = document.querySelectorAll('.philosophy-card, .skills-panel, .project-card, .social-card');

    forgeCards.forEach(card => {
        const maxTilt = (card.classList.contains('project-card') || card.classList.contains('skills-panel')) ? 2.5 : 4.5;
        let tiltRaf = null;
        let lastEvent = null;

        function applyTilt() {
            tiltRaf = null;
            if (!lastEvent || !finePointerQuery.matches || !isMotionEnabled()) return;
            if (!card.classList.contains('visible')) return;

            const rect = card.getBoundingClientRect();
            const px = Math.min(1, Math.max(0, (lastEvent.clientX - rect.left) / rect.width));
            const py = Math.min(1, Math.max(0, (lastEvent.clientY - rect.top) / rect.height));
            const ry = (px - 0.5) * 2 * maxTilt;
            const rx = (0.5 - py) * 2 * maxTilt;

            card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
            card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
            card.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
            card.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
            card.classList.add('is-tilting');
        }

        function resetTilt() {
            if (tiltRaf !== null) {
                cancelAnimationFrame(tiltRaf);
                tiltRaf = null;
            }
            lastEvent = null;
            card.classList.remove('is-tilting');
            card.style.removeProperty('--rx');
            card.style.removeProperty('--ry');
        }

        card.addEventListener('pointermove', (e) => {
            if (!finePointerQuery.matches || !isMotionEnabled()) return;
            lastEvent = e;
            if (tiltRaf === null) {
                tiltRaf = requestAnimationFrame(applyTilt);
            }
        });

        card.addEventListener('pointerleave', resetTilt);
    });

    // 8. Full-Page Forge Background Canvas (Layered Embers, Ash, Smoke, Sparks, Cursor Trail, Firestorm)
    const forgeCanvas = document.getElementById('forge-canvas');
    const emberCursor = document.getElementById('ember-cursor');
    const firestormToast = document.getElementById('firestorm-toast');

    let spawnSparks = () => {};
    let triggerFirestorm = () => {};

    if (forgeCanvas && forgeCanvas.getContext) {
        const ctx = forgeCanvas.getContext('2d');

        // Pre-render soft radial sprites once for fast 60 fps stamping
        function makeGlowSprite(size, inner, mid) {
            const c = document.createElement('canvas');
            c.width = size;
            c.height = size;
            const gctx = c.getContext('2d');
            const half = size / 2;
            const grad = gctx.createRadialGradient(half, half, 0, half, half, half);
            grad.addColorStop(0, inner);
            grad.addColorStop(0.35, mid);
            grad.addColorStop(1, 'rgba(255, 106, 26, 0)');
            gctx.fillStyle = grad;
            gctx.fillRect(0, 0, size, size);
            return c;
        }

        const spriteOrange = makeGlowSprite(64, 'rgba(255, 150, 70, 1)', 'rgba(255, 106, 26, 0.42)');
        const spriteAmber = makeGlowSprite(64, 'rgba(255, 240, 190, 1)', 'rgba(255, 194, 51, 0.44)');
        const spriteHot = makeGlowSprite(48, 'rgba(255, 245, 224, 1)', 'rgba(255, 194, 51, 0.55)');
        const spriteSmoke = makeGlowSprite(256, 'rgba(54, 28, 18, 0.22)', 'rgba(30, 16, 11, 0.12)');

        let width = 0;
        let height = 0;
        let isMobile = false;
        let embers = [];
        let ash = [];
        let smoke = [];
        let sparks = [];
        let trail = [];
        let rafId = null;
        let lastTime = 0;
        let isTabVisible = !document.hidden;
        let firestormRemaining = 0;
        let firestormTimer = null;
        const pointer = { x: -200, y: -200, active: false };
        const REPEL_RADIUS = 135;

        const MAX_SPARKS_NORMAL = 140;
        const MAX_SPARKS_STORM = 260;

        const LAYERS = [
            { speedMin: 12, speedMax: 22, sizeMin: 5, sizeMax: 9, alphaMin: 0.25, alphaMax: 0.42, parallax: 0.08 },
            { speedMin: 24, speedMax: 42, sizeMin: 9, sizeMax: 15, alphaMin: 0.42, alphaMax: 0.68, parallax: 0.2 },
            { speedMin: 42, speedMax: 68, sizeMin: 15, sizeMax: 24, alphaMin: 0.62, alphaMax: 0.9, parallax: 0.36 }
        ];

        function createEmber(randomY, forcedLayer) {
            const r = Math.random();
            const layerIdx = forcedLayer !== undefined ? forcedLayer : (r < 0.45 ? 0 : r < 0.8 ? 1 : 2);
            const cfg = LAYERS[layerIdx];
            return {
                layer: layerIdx,
                x: Math.random() * width,
                y: randomY ? Math.random() * height : height + 20 + Math.random() * 60,
                size: cfg.sizeMin + Math.random() * (cfg.sizeMax - cfg.sizeMin),
                speedY: cfg.speedMin + Math.random() * (cfg.speedMax - cfg.speedMin),
                swayAmp: 10 + Math.random() * 20,
                swaySpeed: 0.5 + Math.random() * 0.9,
                flickerSpeed: 3 + Math.random() * 5,
                phase: Math.random() * Math.PI * 2,
                baseAlpha: cfg.alphaMin + Math.random() * (cfg.alphaMax - cfg.alphaMin),
                sprite: Math.random() < 0.38 ? spriteAmber : spriteOrange,
                parallax: cfg.parallax
            };
        }

        function createAsh(randomY) {
            return {
                x: Math.random() * width,
                y: randomY ? Math.random() * height : height + 10 + Math.random() * 40,
                w: 2 + Math.random() * 3.2,
                h: 1 + Math.random() * 1.8,
                speedY: 8 + Math.random() * 16,
                driftX: -8 + Math.random() * 18,
                angle: Math.random() * Math.PI * 2,
                spin: (Math.random() - 0.5) * 1.6,
                alpha: 0.14 + Math.random() * 0.2
            };
        }

        function createSmoke(randomY) {
            return {
                x: Math.random() * width,
                y: randomY ? Math.random() * height : height + 160,
                size: (isMobile ? 240 : 380) + Math.random() * 260,
                speedY: 6 + Math.random() * 9,
                driftX: (Math.random() - 0.5) * 14,
                alpha: 0.26 + Math.random() * 0.22
            };
        }

        function resizeCanvas() {
            width = Math.max(1, window.innerWidth);
            height = Math.max(1, window.innerHeight);
            isMobile = width <= 768 || !finePointerQuery.matches;
            const dpr = Math.min(window.devicePixelRatio || 1, 2);

            forgeCanvas.width = Math.round(width * dpr);
            forgeCanvas.height = Math.round(height * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            const emberCount = isMobile ? 24 : 58;
            const ashCount = isMobile ? 10 : 24;
            const smokeCount = isMobile ? 3 : 6;

            embers = Array.from({ length: emberCount }, () => createEmber(true));
            ash = Array.from({ length: ashCount }, () => createAsh(true));
            smoke = Array.from({ length: smokeCount }, () => createSmoke(true));

            if (!isMotionEnabled()) {
                drawFrame(0, false);
            }
        }

        spawnSparks = (x, y, count = 16, power = 1) => {
            if (!isMotionEnabled()) return;
            const cap = firestormRemaining > 0 ? MAX_SPARKS_STORM : MAX_SPARKS_NORMAL;
            const actualCount = isMobile ? Math.max(6, Math.round(count * 0.6)) : count;
            for (let i = 0; i < actualCount; i++) {
                const angle = Math.random() * Math.PI * 2;
                const speed = (70 + Math.random() * 190) * power;
                sparks.push({
                    x,
                    y,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed - 65 * power,
                    size: 5 + Math.random() * 9,
                    life: 1,
                    decay: 1.2 + Math.random() * 1.1,
                    sprite: i % 3 === 0 ? spriteHot : (i % 2 === 0 ? spriteAmber : spriteOrange)
                });
            }
            if (sparks.length > cap) {
                sparks.splice(0, sparks.length - cap);
            }
        };

        function showToast(msg, durationMs) {
            if (!firestormToast) return;
            firestormToast.textContent = msg;
            firestormToast.setAttribute('aria-hidden', 'false');
            firestormToast.classList.add('is-visible');
            clearTimeout(firestormTimer);
            firestormTimer = setTimeout(() => {
                firestormToast.classList.remove('is-visible');
                firestormToast.setAttribute('aria-hidden', 'true');
            }, durationMs);
        }

        triggerFirestorm = () => {
            if (!isMotionEnabled()) {
                showToast('Konami unlocked — click Enable effects', 3000);
                return;
            }
            firestormRemaining = 6.0;
            document.body.classList.add('is-firestorm');
            showToast('Forge Overdrive — Firestorm!', 3200);
            updateLoopState();
        };

        function drawFrame(dt, animate) {
            ctx.clearRect(0, 0, width, height);

            const isStorm = firestormRemaining > 0;
            if (animate && isStorm) {
                firestormRemaining = Math.max(0, firestormRemaining - dt);
                // Surge upward sparks during firestorm
                if (Math.random() < (isMobile ? 0.55 : 0.92)) {
                    const bx = Math.random() * width;
                    spawnSparks(bx, height + 6, isMobile ? 4 : 8, 1.35);
                }
                if (firestormRemaining === 0) {
                    document.body.classList.remove('is-firestorm');
                }
            }

            const scrollShift = animate ? scrollVelocity : 0;
            scrollVelocity *= 0.85;

            // 1. Drifting smoke plumes (normal blending)
            for (let i = 0; i < smoke.length; i++) {
                const s = smoke[i];
                if (animate) {
                    s.y -= s.speedY * (isStorm ? 2.1 : 1) * dt;
                    s.x += s.driftX * dt;
                    if (s.y < -s.size * 0.6) {
                        smoke[i] = createSmoke(false);
                        continue;
                    }
                    if (s.x < -s.size * 0.6) s.x = width + s.size * 0.4;
                    else if (s.x > width + s.size * 0.6) s.x = -s.size * 0.4;
                }
                ctx.globalAlpha = s.alpha;
                ctx.drawImage(spriteSmoke, s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);
            }

            // 2. Ash flakes (subtle drifting charcoal specks)
            ctx.fillStyle = 'rgba(184, 166, 156, 1)';
            for (let i = 0; i < ash.length; i++) {
                const a = ash[i];
                if (animate) {
                    a.y -= (a.speedY * (isStorm ? 2.8 : 1) * dt) + scrollShift * 0.12;
                    a.x += a.driftX * dt;
                    a.angle += a.spin * dt;
                    if (pointer.active && finePointerQuery.matches) {
                        const dx = a.x - pointer.x;
                        const dy = a.y - pointer.y;
                        const distSq = dx * dx + dy * dy;
                        if (distSq > 1 && distSq < REPEL_RADIUS * REPEL_RADIUS) {
                            const dist = Math.sqrt(distSq);
                            const push = (1 - dist / REPEL_RADIUS) * 70 * dt;
                            a.x += (dx / dist) * push;
                            a.y += (dy / dist) * push;
                        }
                    }
                    if (a.y < -20 || a.x < -30 || a.x > width + 30) {
                        ash[i] = createAsh(false);
                        continue;
                    }
                }
                ctx.save();
                ctx.globalAlpha = a.alpha;
                ctx.translate(a.x, a.y);
                ctx.rotate(a.angle);
                ctx.fillRect(-a.w / 2, -a.h / 2, a.w, a.h);
                ctx.restore();
            }

            // 3. Layered embers + sparks + fiery cursor trail (additive glow)
            ctx.globalCompositeOperation = 'lighter';

            for (let i = 0; i < embers.length; i++) {
                const e = embers[i];
                if (animate) {
                    e.phase += e.swaySpeed * dt;
                    e.y -= (e.speedY * (isStorm ? 2.9 : 1) * dt) + scrollShift * e.parallax;
                    e.x += Math.sin(e.phase) * e.swayAmp * dt;

                    if (pointer.active && finePointerQuery.matches) {
                        const dx = e.x - pointer.x;
                        const dy = e.y - pointer.y;
                        const distSq = dx * dx + dy * dy;
                        if (distSq > 1 && distSq < REPEL_RADIUS * REPEL_RADIUS) {
                            const dist = Math.sqrt(distSq);
                            const push = (1 - dist / REPEL_RADIUS) * (isStorm ? 140 : 95) * dt;
                            e.x += (dx / dist) * push;
                            e.y += (dy / dist) * push;
                        }
                    }

                    if (e.y < -40) {
                        embers[i] = createEmber(false, e.layer);
                        continue;
                    } else if (e.y > height + 90) {
                        e.y = -20;
                    }
                    if (e.x < -40) e.x = width + 30;
                    else if (e.x > width + 40) e.x = -30;
                }

                const flicker = animate ? (0.78 + 0.22 * Math.sin(e.phase * e.flickerSpeed)) : 1;
                const edgeFade = Math.min(1, Math.max(0.05, (e.y + 30) / (height * 0.22), (height - e.y + 60) / 100));
                const alpha = Math.min(1, e.baseAlpha * flicker * edgeFade * (isStorm ? 1.25 : 1));
                const drawSize = e.size * (isStorm ? 1.25 : 1);

                ctx.globalAlpha = alpha;
                ctx.drawImage(e.sprite, e.x - drawSize / 2, e.y - drawSize / 2, drawSize, drawSize);
            }

            if (animate) {
                // Click & button burst sparks
                for (let i = sparks.length - 1; i >= 0; i--) {
                    const sp = sparks[i];
                    sp.x += sp.vx * dt;
                    sp.y += sp.vy * dt;
                    sp.vx *= Math.pow(0.28, dt);
                    sp.vy += 150 * dt;
                    sp.life -= sp.decay * dt;
                    if (sp.life <= 0) {
                        sparks.splice(i, 1);
                        continue;
                    }
                    const s = sp.size * (0.45 + sp.life * 0.75);
                    ctx.globalAlpha = sp.life;
                    ctx.drawImage(sp.sprite, sp.x - s / 2, sp.y - s / 2, s, s);
                }

                // Custom cursor fiery trail (desktop fine pointer only)
                if (finePointerQuery.matches) {
                    for (let i = trail.length - 1; i >= 0; i--) {
                        const t = trail[i];
                        t.y -= 18 * dt;
                        t.life -= dt * 3.1;
                        if (t.life <= 0) {
                            trail.splice(i, 1);
                            continue;
                        }
                        const s = t.size * t.life;
                        ctx.globalAlpha = t.life * 0.7;
                        ctx.drawImage(t.sprite, t.x - s / 2, t.y - s / 2, s, s);
                    }
                }
            }

            ctx.globalCompositeOperation = 'source-over';
            ctx.globalAlpha = 1;
        }

        function tick(now) {
            const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0.016;
            lastTime = now;
            drawFrame(dt, true);
            rafId = requestAnimationFrame(tick);
        }

        function updateLoopState() {
            const shouldRun = isTabVisible && isMotionEnabled();
            if (shouldRun && rafId === null) {
                lastTime = 0;
                rafId = requestAnimationFrame(tick);
            } else if (!shouldRun && rafId !== null) {
                cancelAnimationFrame(rafId);
                rafId = null;
            }
            if (!isMotionEnabled()) {
                sparks = [];
                trail = [];
                document.body.classList.remove('has-forge-cursor', 'is-firestorm');
                if (width > 0 && height > 0) drawFrame(0, false);
            } else if (finePointerQuery.matches) {
                document.body.classList.add('has-forge-cursor');
            }
        }

        // Custom ember cursor tracking & hover/text/video detection
        const CLICKABLE_SEL = 'a, button, [role="button"], .project-media.has-gallery, .chip';
        const NATIVE_CURSOR_SEL = 'p, h1, h2, h3, h4, h5, h6, input, textarea, select, video, iframe';

        window.addEventListener('pointermove', (e) => {
            if (!finePointerQuery.matches || !isMotionEnabled()) return;
            pointer.x = e.clientX;
            pointer.y = e.clientY;
            pointer.active = true;

            if (emberCursor) {
                emberCursor.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0) translate(-50%, -50%)`;
                const target = e.target instanceof Element ? e.target : null;
                const isClickable = Boolean(target && target.closest(CLICKABLE_SEL));
                const isNative = Boolean(target && !isClickable && target.closest(NATIVE_CURSOR_SEL));
                emberCursor.classList.toggle('is-visible', true);
                emberCursor.classList.toggle('is-pointer', isClickable);
                emberCursor.classList.toggle('is-hidden', isNative);
            }

            // Fiery trail specks
            trail.push({
                x: e.clientX + (Math.random() - 0.5) * 4,
                y: e.clientY + (Math.random() - 0.5) * 4,
                size: 10 + Math.random() * 8,
                life: 1,
                sprite: Math.random() < 0.45 ? spriteAmber : spriteOrange
            });
            if (trail.length > 26) trail.shift();
        }, { passive: true });

        document.addEventListener('pointerleave', () => {
            pointer.active = false;
            if (emberCursor) emberCursor.classList.remove('is-visible');
        });

        // Throw sparks on click anywhere (extra punchy on buttons)
        document.addEventListener('pointerdown', (e) => {
            if (!isMotionEnabled()) return;
            const target = e.target instanceof Element ? e.target : null;
            const isBtn = Boolean(target && target.closest('.btn'));
            spawnSparks(e.clientX, e.clientY, isBtn ? 24 : 14, isBtn ? 1.25 : 0.9);
        }, { passive: true });

        // Also spark buttons on keyboard activation (Enter / Space)
        document.querySelectorAll('.btn').forEach(btn => {
            btn.addEventListener('keydown', (e) => {
                if ((e.key === 'Enter' || e.key === ' ') && isMotionEnabled()) {
                    const rect = btn.getBoundingClientRect();
                    spawnSparks(rect.left + rect.width / 2, rect.top + rect.height / 2, 18, 1.1);
                }
            });
        });

        if (motionToggle) {
            motionToggle.addEventListener('click', () => {
                motionOverride = isMotionEnabled() ? 'reduce' : 'full';
                try {
                    localStorage.setItem(MOTION_KEY, motionOverride);
                } catch (err) {
                    // Ignore storage errors
                }
                syncMotionUI();
                updateScrollUI();
                playHeroIgnition();
                updateLoopState();
                if (isMotionEnabled()) {
                    elementsToAnimate.forEach(el => el.classList.add('visible'));
                }
            });
        }

        document.addEventListener('visibilitychange', () => {
            isTabVisible = !document.hidden;
            updateLoopState();
        });

        let resizeTimer;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(resizeCanvas, 120);
        });

        if (reducedMotionQuery.addEventListener) {
            reducedMotionQuery.addEventListener('change', () => {
                syncMotionUI();
                playHeroIgnition();
                updateLoopState();
            });
        }

        resizeCanvas();
        updateLoopState();
    }

    // 9. Konami Code Easter Egg (↑ ↑ ↓ ↓ ← → ← → B A) -> Firestorm
    const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
    let konamiIndex = 0;

    document.addEventListener('keydown', (e) => {
        const activeTag = document.activeElement ? document.activeElement.tagName : '';
        if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;

        const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
        if (key === KONAMI[konamiIndex]) {
            konamiIndex++;
            if (konamiIndex === KONAMI.length) {
                konamiIndex = 0;
                triggerFirestorm();
            }
        } else {
            konamiIndex = key === KONAMI[0] ? 1 : 0;
        }
    });
});
