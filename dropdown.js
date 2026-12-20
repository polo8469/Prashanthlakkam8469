(function () {
    'use strict';

    const controller = new AbortController();
    const closeTimers = new WeakMap();
    const openedAt = new WeakMap();

    function resolveMenu(trigger) {
        const name = trigger.dataset.dropdownTrigger;
        if (trigger.getAttribute('aria-controls')) {
            return document.getElementById(trigger.getAttribute('aria-controls'));
        }
        return name ? document.querySelector(`[data-dropdown-menu="${CSS.escape(name)}"]`) : null;
    }

    function closeMenu(menu, immediate) {
        if (!menu) return;
        const timer = closeTimers.get(menu);
        if (timer) window.clearTimeout(timer);

        menu.classList.remove('dropdown-open');
        menu.classList.add('dropdown-closing');

        const trigger = document.querySelector(`[aria-controls="${menu.id}"]`);
        if (trigger) trigger.setAttribute('aria-expanded', 'false');

        const finish = () => {
            menu.hidden = true;
            menu.classList.remove('dropdown-closing');
            closeTimers.delete(menu);
        };

        if (immediate) finish();
        else closeTimers.set(menu, window.setTimeout(finish, 180));
    }

    function openMenu(menu, trigger) {
        menu.hidden = false;
        menu.classList.remove('dropdown-closing');
        void menu.offsetHeight;
        menu.classList.add('dropdown-open');
        openedAt.set(menu, Date.now());
        trigger.setAttribute('aria-expanded', 'true');
    }

    function closeAll(immediate, source) {
        document.querySelectorAll('[data-dropdown-menu].dropdown-open, [data-dropdown-menu]:not([hidden])').forEach(menu => {
            if (source === 'scroll' && Date.now() - (openedAt.get(menu) || 0) < 250) return;
            closeMenu(menu, immediate);
        });
    }

    function init() {
        const triggers = document.querySelectorAll('[data-dropdown-trigger]');

        triggers.forEach(trigger => {
            const menu = resolveMenu(trigger);
            if (!menu) return;

            trigger.addEventListener('click', event => {
                event.preventDefault();
                event.stopPropagation();
                const isOpen = !menu.hidden && menu.classList.contains('dropdown-open');
                if (isOpen) {
                    closeMenu(menu);
                    return;
                }
                closeAll(true);
                openMenu(menu, trigger);
            }, { signal: controller.signal });

            menu.addEventListener('pointerdown', event => event.stopPropagation(), { signal: controller.signal });
            menu.addEventListener('click', event => {
                if (event.target.closest('a, button, [role="menuitem"]')) {
                    closeMenu(menu);
                }
            }, { signal: controller.signal });
        });

        document.addEventListener('pointerdown', event => {
            if (event.target.closest('[data-dropdown-trigger], [data-dropdown-menu]')) return;
            closeAll();
        }, { signal: controller.signal });

        document.addEventListener('keydown', event => {
            if (event.key === 'Escape') closeAll(true);
        }, { signal: controller.signal });

        window.addEventListener('scroll', () => closeAll(false, 'scroll'), { passive: true, signal: controller.signal });
        window.addEventListener('resize', () => {
            if (window.innerWidth >= 768) closeAll(true);
        }, { passive: true, signal: controller.signal });

        window.addEventListener('pagehide', () => controller.abort(), { once: true, signal: controller.signal });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init, { once: true });
    } else {
        init();
    }
})();
