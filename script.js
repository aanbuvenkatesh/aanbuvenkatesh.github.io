// Smooth scrolling for navigation links
document.addEventListener('DOMContentLoaded', function() {

    // Set experience years dynamically
    const start = new Date(2016, 0); // Jan is 0
    const now = new Date();
    let years = now.getFullYear() - start.getFullYear();
    let months = now.getMonth() - start.getMonth();
    if (months < 0) {
        years--;
        months += 12;
    }
    let exp = years + months / 12;
    let displayExp = (exp % 1 === 0) ? years : exp.toFixed(1);
    Array.from(document.getElementsByClassName('experience-years')).forEach(el => {
        el.textContent = displayExp;
    });
        
    // Mobile menu toggle
    const hamburger = document.getElementById('hamburger');
    const navMenu = document.getElementById('nav-menu');

    hamburger.addEventListener('click', function() {
        hamburger.classList.toggle('active');
        navMenu.classList.toggle('active');
    });

    // Close mobile menu when clicking on a link
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        link.addEventListener('click', function() {
            hamburger.classList.remove('active');
            navMenu.classList.remove('active');
        });
    });
    

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const clamp01 = value => Math.min(1, Math.max(0, value));

    // Everything that follows the scroll position, updated once per frame
    const navbar = document.getElementById('navbar');
    const heroFlex = document.getElementById('hero-flex');
    const timeline = document.getElementById('experience-grid');
    const timelineFill = document.getElementById('timeline-fill');
    const experienceCards = timeline.querySelectorAll('.experience-card');
    const allSections = document.querySelectorAll('section[id]');
    const indicator = document.getElementById('nav-indicator');
    let lastScrollTop = window.scrollY;
    let activeLink = null;
    let frameRequested = false;

    // Slide the shared underline to a link (indicator is 100px wide in CSS)
    function moveIndicator(link) {
        if (!link) return;
        indicator.style.transform = `translateX(${link.offsetLeft}px) scaleX(${link.offsetWidth / 100})`;
    }

    function setActiveLink(link) {
        if (link === activeLink) return;
        if (activeLink) activeLink.classList.remove('active');
        activeLink = link;
        activeLink.classList.add('active');
        moveIndicator(activeLink);
    }

    function updateOnScroll() {
        frameRequested = false;
        const scrollTop = window.scrollY;
        const viewHeight = window.innerHeight;
        const atEnd = scrollTop + viewHeight >= document.documentElement.scrollHeight - 2;

        // Read positions first, then write styles
        const timelineRect = timeline.getBoundingClientRect();
        let current = allSections[0];
        allSections.forEach(section => {
            if (section.offsetTop <= scrollTop + 100) current = section;
        });
        if (atEnd) current = allSections[allSections.length - 1];

        if (scrollTop !== lastScrollTop) {
            const goingDown = scrollTop > lastScrollTop;
            navbar.classList.toggle('tucked', goingDown && scrollTop > 100 && !navMenu.classList.contains('active'));
            lastScrollTop = scrollTop;
        }
        navbar.classList.toggle('scrolled', scrollTop > 50);
        setActiveLink(document.querySelector(`.nav-link[href="#${current.id}"]`));

        // The hero fades and settles back as it leaves
        if (!reduceMotion && scrollTop < viewHeight * 1.2) {
            const leaving = clamp01(scrollTop / (viewHeight * 0.8));
            heroFlex.style.opacity = 1 - leaving;
            heroFlex.style.transform = `translateY(${leaving * 40}px) scale(${1 - leaving * 0.05})`;
        }

        // The timeline fills down to a point 60% of the way down the window
        const reach = viewHeight * 0.6 - timelineRect.top;
        const trackTop = timelineFill.offsetTop;
        timelineFill.style.transform = `scaleY(${reduceMotion ? 1 : clamp01((reach - trackTop) / timelineFill.offsetHeight)})`;
        experienceCards.forEach(card => {
            card.classList.toggle('passed', reduceMotion || reach > card.offsetTop + 40);
        });
    }

    function requestUpdate() {
        if (frameRequested) return;
        frameRequested = true;
        requestAnimationFrame(updateOnScroll);
    }

    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', () => {
        requestUpdate();
        moveIndicator(activeLink);
    });
    updateOnScroll();
    if (document.fonts) document.fonts.ready.then(() => moveIndicator(activeLink));

    navLinks.forEach(link => {
        link.addEventListener('mouseenter', () => moveIndicator(link));
        link.addEventListener('focus', () => moveIndicator(link));
    });
    navMenu.addEventListener('mouseleave', () => moveIndicator(activeLink));
    navMenu.addEventListener('focusout', () => moveIndicator(activeLink));

    // Reveal titles and cards as they arrive, one after another within a batch
    if (!reduceMotion && 'IntersectionObserver' in window) {
        const revealObserver = new IntersectionObserver(entries => {
            entries.filter(entry => entry.isIntersecting).forEach((entry, index) => {
                entry.target.style.setProperty('--delay', `${Math.min(index, 5) * 0.07}s`);
                entry.target.classList.add('in');
                revealObserver.unobserve(entry.target);
            });
        }, { threshold: 0.05, rootMargin: '0px 0px -40px 0px' });

        document.querySelectorAll('.section-title, .about-text, .experience-card, .skill-category, .management-skills, ' +
            '.education-card, .certifications, .achievement-card, .publications, .contact-card').forEach(element => {
            element.classList.add('reveal');
            revealObserver.observe(element);
        });
    }

    // The profile card leans a few degrees towards the cursor
    const heroSection = document.getElementById('home');
    const profileCard = document.querySelector('.profile-id-card');
    if (!reduceMotion && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        const tilt = { x: 0, y: 0, targetX: 0, targetY: 0, running: false };

        const stepTilt = () => {
            tilt.x += (tilt.targetX - tilt.x) * 0.08;
            tilt.y += (tilt.targetY - tilt.y) * 0.08;
            profileCard.style.setProperty('--tilt-x', `${tilt.x.toFixed(3)}deg`);
            profileCard.style.setProperty('--tilt-y', `${tilt.y.toFixed(3)}deg`);
            tilt.running = Math.abs(tilt.targetX - tilt.x) + Math.abs(tilt.targetY - tilt.y) > 0.01;
            if (tilt.running) requestAnimationFrame(stepTilt);
        };
        const aimTilt = (x, y) => {
            tilt.targetX = x;
            tilt.targetY = y;
            if (!tilt.running) {
                tilt.running = true;
                requestAnimationFrame(stepTilt);
            }
        };

        heroSection.addEventListener('pointermove', event => {
            aimTilt((0.5 - event.clientY / window.innerHeight) * 7, (event.clientX / window.innerWidth - 0.5) * 9);
        });
        heroSection.addEventListener('pointerleave', () => aimTilt(0, 0));
    }

    // Smooth scrolling for anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            
            if (target) {
                const headerOffset = 80;
                const elementPosition = target.offsetTop;
                const offsetPosition = elementPosition - headerOffset;

                window.scrollTo({
                    top: offsetPosition,
                    behavior: reduceMotion ? 'auto' : 'smooth'
                });
            }
        });
    });

    // Print functionality
    function printResume() {
        window.print();
    }

    // Add print button functionality if needed
    const printButtons = document.querySelectorAll('[data-print]');
    printButtons.forEach(button => {
        button.addEventListener('click', printResume);
    });

    // Lazy loading for better performance
    const lazyElements = document.querySelectorAll('[data-lazy]');
    const lazyObserver = new IntersectionObserver(function(entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const element = entry.target;
                // Add lazy loading logic here if needed
                lazyObserver.unobserve(element);
            }
        });
    });

    lazyElements.forEach(element => {
        lazyObserver.observe(element);
    });

    // Dark mode functionality
    const themeToggle = document.getElementById('theme-toggle');
    const themeIcon = document.getElementById('theme-icon');

    function updateThemeIcon(isDark) {
        if (isDark) {
            themeIcon.className = 'fas fa-sun';
        } else {
            themeIcon.className = 'fas fa-moon';
        }
    }

    function toggleDarkMode() {
        document.body.classList.toggle('dark-mode');
        const isDark = document.body.classList.contains('dark-mode');
        localStorage.setItem('darkMode', isDark.toString());
        updateThemeIcon(isDark);
    }

    // Check browser preference and saved preference
    function initializeTheme() {
        const savedTheme = localStorage.getItem('darkMode');
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        
        let shouldUseDark = false;
        if (savedTheme !== null) {
            shouldUseDark = savedTheme === 'true';
        } else {
            shouldUseDark = prefersDark;
        }
        
        // Clear any existing classes first
        document.body.classList.remove('dark-mode');
        
        if (shouldUseDark) {
            document.body.classList.add('dark-mode');
        }
        updateThemeIcon(shouldUseDark);
    }

    // Initialize theme on page load
    initializeTheme();

    // A few faint stars that come and go around the hero text
    function createTemporaryStar() {
        let x, y;
        do {
            x = Math.random() * 90 + 5;
            y = Math.random() * 90 + 5;
        } while (x > 20 && x < 80 && y > 30 && y < 70); // Keep clear of the centre

        const star = document.createElement('div');
        star.className = 'temporary-star';
        star.style.left = `${x}%`;
        star.style.top = `${y}%`;
        star.style.setProperty('--life', `${5 + Math.random() * 4}s`);
        star.addEventListener('animationend', () => star.remove());
        heroSection.appendChild(star);
    }

    if (!reduceMotion) {
        for (let i = 0; i < 5; i++) setTimeout(createTemporaryStar, i * 400);
        setInterval(() => {
            const heroVisible = window.scrollY < window.innerHeight && !document.hidden;
            if (heroVisible && heroSection.querySelectorAll('.temporary-star').length < 8) createTemporaryStar();
        }, 1200);
    }

    // Theme toggle event listener
    themeToggle.addEventListener('click', toggleDarkMode);

    // Listen for system theme changes
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function(e) {
        if (localStorage.getItem('darkMode') === null) {
            document.body.classList.remove('dark-mode');
            if (e.matches) {
                document.body.classList.add('dark-mode');
            }
            updateThemeIcon(e.matches);
        }
    });

    // Easter egg: Konami code
    let konamiCode = [];
    const konami = [38, 38, 40, 40, 37, 39, 37, 39, 66, 65]; // Up, Up, Down, Down, Left, Right, Left, Right, B, A

    document.addEventListener('keydown', function(e) {
        konamiCode.push(e.keyCode);
        konamiCode = konamiCode.slice(-10);
        
        if (konamiCode.join(',') === konami.join(',')) {
            // Easter egg activation
            document.body.style.animation = 'rainbow 2s infinite';
            setTimeout(() => {
                document.body.style.animation = '';
            }, 5000);
        }
    });

    // Add rainbow animation for easter egg
    const style = document.createElement('style');
    style.textContent = `
        @keyframes rainbow {
            0% { filter: hue-rotate(0deg); }
            100% { filter: hue-rotate(360deg); }
        }
    `;
    document.head.appendChild(style);

    // Achievements Pagination
    const achievementsGrid = document.getElementById('achievements-grid');
    const dotsContainer = document.getElementById('achievements-pagination-dots');
    if (achievementsGrid && dotsContainer) {
        const allCards = Array.from(achievementsGrid.querySelectorAll('.achievement-card'));
        let pageSize = 3;
        let pageCount = 1;
        let currentPage = 0;
        let autoAdvanceTimer = null;
        let pagesHeld = false;

        // Create dots
        function renderDots() {
            dotsContainer.innerHTML = '';
            for (let i = 0; i < pageCount; i++) {
                const dot = document.createElement('button');
                dot.className = 'achievements-pagination-dot' + (i === currentPage ? ' active' : '');
                dot.setAttribute('aria-label', `Go to page ${i+1}`);
                dot.addEventListener('click', () => goToPage(i));
                dotsContainer.appendChild(dot);
            }
        }

        // Show cards for current page
        function renderPage(page) {
            achievementsGrid.classList.replace('paging-in', 'paging-out');
            setTimeout(() => {
                showPage(page);
                achievementsGrid.classList.replace('paging-out', 'paging-in');
            }, 350);
        }

        function showPage(page) {
            achievementsGrid.innerHTML = '';
            const start = page * pageSize;
            const end = start + pageSize;
            allCards.slice(start, end).forEach(card => achievementsGrid.appendChild(card));
            renderDots();
        }

        // One row of three on desktop, two rows of two on tablets, three stacked on phones
        // (card and gap widths match .achievements-grid in styles.css).
        function layoutPages() {
            const columns = Math.max(1, Math.floor((achievementsGrid.clientWidth + 32) / (350 + 32)));
            const firstCard = currentPage * pageSize;
            pageSize = columns === 2 ? 4 : 3;
            pageCount = Math.ceil(allCards.length / pageSize);
            currentPage = Math.floor(firstCard / pageSize);

            // Hold the grid at its tallest page so turning pages never moves what is below it
            achievementsGrid.style.minHeight = '';
            let tallest = 0;
            if (columns > 1) {
                for (let page = 0; page < pageCount; page++) {
                    showPage(page);
                    tallest = Math.max(tallest, achievementsGrid.offsetHeight);
                }
                achievementsGrid.style.minHeight = `${tallest}px`;
            }
            pagesHeld = columns > 1;
            showPage(currentPage);
        }

        function goToPage(page) {
            if (page === currentPage) return;
            currentPage = page;
            renderPage(currentPage);
            resetAutoAdvance();
        }

        function nextPage() {
            currentPage = (currentPage + 1) % pageCount;
            renderPage(currentPage);
            resetAutoAdvance();
        }

        function resetAutoAdvance() {
            if (autoAdvanceTimer) clearTimeout(autoAdvanceTimer);
            if (!reduceMotion) autoAdvanceTimer = setTimeout(advanceIfWatching, 5000);
        }

        // Only turn the page by itself when that shifts nothing, the grid is on screen
        // and nobody is pointing at it
        function advanceIfWatching() {
            const rect = achievementsGrid.getBoundingClientRect();
            const visible = Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0);
            if (pagesHeld && visible > rect.height * 0.6 && !achievementsGrid.matches(':hover')) nextPage();
            else resetAutoAdvance();
        }

        // Initial render
        achievementsGrid.classList.add('paging-in');
        layoutPages();
        if (document.fonts) document.fonts.ready.then(layoutPages);
        let heldWidth = window.innerWidth;
        window.addEventListener('resize', debounce(() => {
            if (window.innerWidth === heldWidth) return;
            heldWidth = window.innerWidth;
            layoutPages();
        }, 200));
        resetAutoAdvance();
    }
});

// Additional utility functions
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Optimized scroll handler
const optimizedScrollHandler = debounce(function() {
    // Additional scroll-based functionality can be added here
}, 16); // ~60fps

window.addEventListener('scroll', optimizedScrollHandler);

// Browser compatibility checks
function checkBrowserSupport() {
    const features = {
        intersectionObserver: 'IntersectionObserver' in window,
        scrollBehavior: 'scrollBehavior' in document.documentElement.style,
        cssGrid: CSS.supports('display', 'grid'),
        flexbox: CSS.supports('display', 'flex')
    };

    // Fallbacks for older browsers
    if (!features.intersectionObserver) {
        // Fallback for intersection observer
        console.warn('IntersectionObserver not supported, using fallback');
    }

    if (!features.scrollBehavior) {
        // Fallback for smooth scrolling
        console.warn('Smooth scrolling not supported, using fallback');
    }

    return features;
}

// Initialize browser compatibility checks
checkBrowserSupport();

// Performance monitoring
function measurePerformance() {
    if ('performance' in window) {
        window.addEventListener('load', function() {
            setTimeout(function() {
                const perfData = performance.getEntriesByType('navigation')[0];
                console.log('Page load time:', perfData.loadEventEnd - perfData.fetchStart, 'ms');
            }, 0);
        });
    }
}

measurePerformance();
