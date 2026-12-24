document.addEventListener('DOMContentLoaded', () => {
    // 1. Navbar Scroll Effect & XP Progress Bar
    const navbar = document.getElementById('navbar');
    const xpBarFill = navbar.querySelector('.xp-bar-fill');
    let xpTicking = false;

    function updateScrollUI() {
        const scrollTop = window.scrollY;
        navbar.classList.toggle('scrolled', scrollTop > 50);

        if (xpBarFill) {
            const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
            const progress = maxScroll > 0 ? Math.min(1, Math.max(0, scrollTop / maxScroll)) : 0;
            xpBarFill.style.setProperty('--xp', progress.toFixed(4));
        }
        xpTicking = false;
    }

    function requestScrollUI() {
        if (!xpTicking) {
            xpTicking = true;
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

    // 3. Staggered Scroll Animations (Fade Up)
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const revealGroups = document.querySelectorAll('section[id] .section-container');
    const elementsToAnimate = [];

    revealGroups.forEach(group => {
        const items = group.querySelectorAll(
            '.section-title, .section-description, .philosophy-card, .skill-category, .project-card, .social-card'
        );
        items.forEach((el, index) => {
            el.classList.add('fade-up');
            if (!prefersReducedMotion) {
                el.style.setProperty('--reveal-delay', `${Math.min(index * 65, 260)}ms`);
            }
            elementsToAnimate.push(el);
        });
    });

    if (prefersReducedMotion) {
        elementsToAnimate.forEach(el => el.classList.add('visible'));
    } else {
        const observer = new IntersectionObserver((entries, obs) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                    obs.unobserve(entry.target);
                }
            });
        }, { threshold: 0.1 });
        elementsToAnimate.forEach(el => observer.observe(el));
    }

    // 4. Active Nav Link Highlighting
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.nav-link');
    window.addEventListener('scroll', () => {
        let current = '';
        sections.forEach(section => {
            const sectionTop = section.offsetTop - 100;
            if (window.scrollY > sectionTop && window.scrollY <= sectionTop + section.offsetHeight) {
                current = section.getAttribute('id');
            }
        });
        navLinks.forEach(link => {
            link.classList.toggle('active', link.getAttribute('href') === `#${current}`);
        });
    });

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
                if (iconEl) iconEl.outerHTML = '<i data-lucide="check"></i>';
                lucide.createIcons();
                setTimeout(() => {
                    textSpan.textContent = originalText;
                    const checkIcon = emailCard.querySelector('svg, i');
                    if (checkIcon) checkIcon.outerHTML = '<i data-lucide="mail"></i>';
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

    // 6. Lightbox Gallery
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

        // Pause any playing video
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
        // Pause any existing video before switching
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
            iframe.src = `https://www.youtube.com/embed/${videoId}?rel=0`;
            iframe.title = item.alt || 'YouTube Video Player';
            iframe.frameBorder = '0';
            iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
            iframe.referrerPolicy = 'strict-origin-when-cross-origin';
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

    // Wire up gallery click and keyboard activation on project media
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

    // Keyboard navigation and focus trap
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

    // 7. Hero Glitch Title Reveal & Interactive Particle Canvas
    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const heroTitle = document.querySelector('.hero-title');

    if (heroTitle && !reducedMotionQuery.matches) {
        heroTitle.classList.add('is-glitching');
        heroTitle.addEventListener('animationend', (e) => {
            if (e.target === heroTitle) {
                heroTitle.classList.remove('is-glitching');
            }
        });
    }

    const hero = document.getElementById('hero');
    const heroCanvas = document.getElementById('hero-canvas');

    if (hero && heroCanvas && heroCanvas.getContext) {
        const ctx = heroCanvas.getContext('2d');
        const coarsePointerQuery = window.matchMedia('(pointer: coarse)');
        let width = 0;
        let height = 0;
        let dpr = 1;
        let isMobile = false;
        let particles = [];
        let bursts = [];
        let rings = [];
        let rafId = null;
        let lastTime = 0;
        let isInView = true;
        let isTabVisible = !document.hidden;
        const pointer = { x: 0, y: 0, active: false };

        const MAX_BURSTS = 60;
        const LINK_DIST = 125;
        const MOUSE_RADIUS = 145;

        function createParticle() {
            const cyan = Math.random() < 0.72;
            const radius = Math.random() * 1.6 + 0.9;
            return {
                x: Math.random() * width,
                y: Math.random() * height,
                vx: (Math.random() - 0.5) * 24,
                vy: (Math.random() - 0.5) * 24,
                r: radius,
                baseAlpha: Math.random() * 0.45 + 0.2,
                color: cyan ? '0, 229, 255' : '215, 240, 255'
            };
        }

        function resizeCanvas() {
            const rect = hero.getBoundingClientRect();
            width = Math.max(1, Math.round(rect.width));
            height = Math.max(1, Math.round(rect.height));
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            isMobile = width <= 768 || coarsePointerQuery.matches;

            heroCanvas.width = Math.round(width * dpr);
            heroCanvas.height = Math.round(height * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            const targetCount = isMobile
                ? Math.min(28, Math.max(18, Math.round((width * height) / 14000)))
                : Math.min(72, Math.max(38, Math.round((width * height) / 19000)));

            particles = Array.from({ length: targetCount }, createParticle);

            if (reducedMotionQuery.matches) {
                drawFrame(0, false);
            }
        }

        function spawnBurst(x, y) {
            if (reducedMotionQuery.matches) return;
            const count = isMobile ? 8 : 14;
            for (let i = 0; i < count; i++) {
                const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
                const speed = 65 + Math.random() * 145;
                bursts.push({
                    x,
                    y,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed,
                    r: Math.random() * 1.8 + 1,
                    life: 1,
                    decay: 1.5 + Math.random() * 0.9,
                    color: i % 3 === 0 ? '230, 252, 255' : '0, 229, 255'
                });
            }
            if (bursts.length > MAX_BURSTS) {
                bursts.splice(0, bursts.length - MAX_BURSTS);
            }
            rings.push({ x, y, r: 6, maxR: isMobile ? 54 : 84, life: 1 });
            if (rings.length > 5) rings.shift();
        }

        function drawFrame(dt, animate) {
            ctx.clearRect(0, 0, width, height);

            // Subtle drifting ambient particles
            for (let i = 0; i < particles.length; i++) {
                const p = particles[i];
                if (animate) {
                    if (pointer.active && !isMobile) {
                        const dx = p.x - pointer.x;
                        const dy = p.y - pointer.y;
                        const distSq = dx * dx + dy * dy;
                        if (distSq > 1 && distSq < MOUSE_RADIUS * MOUSE_RADIUS) {
                            const dist = Math.sqrt(distSq);
                            const push = (1 - dist / MOUSE_RADIUS) * 85 * dt;
                            p.x += (dx / dist) * push;
                            p.y += (dy / dist) * push;
                        }
                    }

                    p.x += p.vx * dt;
                    p.y += p.vy * dt;

                    if (p.x < -12) p.x = width + 12;
                    else if (p.x > width + 12) p.x = -12;
                    if (p.y < -12) p.y = height + 12;
                    else if (p.y > height + 12) p.y = -12;
                }

                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(${p.color}, ${p.baseAlpha})`;
                ctx.fill();
            }

            // Constellation links (desktop only for 60 fps mobile simplicity)
            if (!isMobile) {
                ctx.lineWidth = 1;
                const linkDistSq = LINK_DIST * LINK_DIST;
                for (let i = 0; i < particles.length; i++) {
                    const a = particles[i];
                    for (let j = i + 1; j < particles.length; j++) {
                        const b = particles[j];
                        const dx = a.x - b.x;
                        const dy = a.y - b.y;
                        const distSq = dx * dx + dy * dy;
                        if (distSq < linkDistSq) {
                            const alpha = (1 - Math.sqrt(distSq) / LINK_DIST) * 0.14;
                            ctx.strokeStyle = `rgba(0, 229, 255, ${alpha.toFixed(3)})`;
                            ctx.beginPath();
                            ctx.moveTo(a.x, a.y);
                            ctx.lineTo(b.x, b.y);
                            ctx.stroke();
                        }
                    }

                    if (animate && pointer.active) {
                        const dx = a.x - pointer.x;
                        const dy = a.y - pointer.y;
                        const distSq = dx * dx + dy * dy;
                        if (distSq < MOUSE_RADIUS * MOUSE_RADIUS) {
                            const alpha = (1 - Math.sqrt(distSq) / MOUSE_RADIUS) * 0.34;
                            ctx.strokeStyle = `rgba(0, 229, 255, ${alpha.toFixed(3)})`;
                            ctx.beginPath();
                            ctx.moveTo(a.x, a.y);
                            ctx.lineTo(pointer.x, pointer.y);
                            ctx.stroke();
                        }
                    }
                }
            }

            if (!animate) return;

            // Click rings
            for (let i = rings.length - 1; i >= 0; i--) {
                const ring = rings[i];
                ring.r += (ring.maxR - ring.r) * Math.min(1, dt * 8);
                ring.life -= dt * 2.1;
                if (ring.life <= 0) {
                    rings.splice(i, 1);
                    continue;
                }
                ctx.beginPath();
                ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
                ctx.strokeStyle = `rgba(0, 229, 255, ${(ring.life * 0.45).toFixed(3)})`;
                ctx.lineWidth = 1.25;
                ctx.stroke();
            }

            // Click bursts
            for (let i = bursts.length - 1; i >= 0; i--) {
                const b = bursts[i];
                b.x += b.vx * dt;
                b.y += b.vy * dt;
                b.vx *= Math.pow(0.18, dt);
                b.vy *= Math.pow(0.18, dt);
                b.life -= b.decay * dt;
                if (b.life <= 0) {
                    bursts.splice(i, 1);
                    continue;
                }
                ctx.beginPath();
                ctx.arc(b.x, b.y, b.r * b.life + 0.4, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(${b.color}, ${(b.life * 0.85).toFixed(3)})`;
                ctx.fill();
            }
        }

        function tick(now) {
            const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0.016;
            lastTime = now;
            drawFrame(dt, true);
            rafId = requestAnimationFrame(tick);
        }

        function updateLoopState() {
            const shouldRun = isInView && isTabVisible && !reducedMotionQuery.matches;
            if (shouldRun && rafId === null) {
                lastTime = 0;
                rafId = requestAnimationFrame(tick);
            } else if (!shouldRun && rafId !== null) {
                cancelAnimationFrame(rafId);
                rafId = null;
            }
            if (reducedMotionQuery.matches) {
                bursts = [];
                rings = [];
                drawFrame(0, false);
            }
        }

        hero.addEventListener('pointermove', (e) => {
            if (isMobile || reducedMotionQuery.matches) return;
            const rect = hero.getBoundingClientRect();
            pointer.x = e.clientX - rect.left;
            pointer.y = e.clientY - rect.top;
            pointer.active = true;
        });

        hero.addEventListener('pointerleave', () => {
            pointer.active = false;
        });

        hero.addEventListener('pointerdown', (e) => {
            if (reducedMotionQuery.matches) return;
            const rect = hero.getBoundingClientRect();
            spawnBurst(e.clientX - rect.left, e.clientY - rect.top);
        });

        const heroObserver = new IntersectionObserver((entries) => {
            isInView = entries[0].isIntersecting;
            updateLoopState();
        }, { threshold: 0.01 });
        heroObserver.observe(hero);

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
                if (reducedMotionQuery.matches && heroTitle) {
                    heroTitle.classList.remove('is-glitching');
                }
                updateLoopState();
            });
        }

        resizeCanvas();
        updateLoopState();
    }

    // 8. HUD Cards: Subtle 3D Tilt & Cursor-Following Glow (desktop fine pointer only)
    const fineHoverQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
    const hudCards = document.querySelectorAll('.philosophy-card, .skill-category, .project-card, .social-card');

    hudCards.forEach(card => {
        const isLarge = card.classList.contains('project-card');
        const maxTilt = isLarge ? 3 : 5;
        let tiltRaf = null;
        let lastEvent = null;

        function applyTilt() {
            tiltRaf = null;
            if (!lastEvent || !fineHoverQuery.matches || reducedMotionQuery.matches) return;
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
            if (!fineHoverQuery.matches || reducedMotionQuery.matches) return;
            lastEvent = e;
            if (tiltRaf === null) {
                tiltRaf = requestAnimationFrame(applyTilt);
            }
        });

        card.addEventListener('pointerleave', resetTilt);
    });
});