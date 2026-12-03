/* Mockup-only state switch. Every state the PNG renderer asks for is a URL
 * parameter, so one self-contained file can produce every frame:
 *   ?screen=pet        Bella → Vaccinations (h1 = Bella, nav = Vaccinations)
 *   ?theme=dark        dark token set
 *   ?sidebar=rail      user-collapsed 72 px rail
 *   ?hover=appointments  paints the hover treatment on that nav item
 *
 * `data-nav-mode="promote"` (directions 01 and 03) means the h1 already carries
 * the current section's name on household routes, so that section is removed
 * from the nav instead of being printed twice in the same band. On a pet route
 * the h1 is the pet, so all five sections stay in the nav and Vaccinations is
 * marked. `data-nav-mode="inline"` keeps all five links in both scopes; the
 * scope band (04) uses it so no link ever shifts.
 *
 * The per-direction copy comes from body data attributes and data-title-mode:
 *   section (01/03) — the h1 is the current section on household routes
 *   scope   (04)    — the h1 is the household/pet, fixed while sections change
 *   none    (02)    — no visible title; the h1 stays in the DOM for semantics
 *
 * `?active=appointments|vaccinations` selects a household section. It drives
 * the active nav link, the h1 (where the direction has one), and the content
 * page; it is the state the active-state series renders.
 */
(function () {
  var query = new URLSearchParams(window.location.search);
  var screen = query.get('screen') === 'pet' ? 'pet' : 'home';
  var dark = query.get('theme') === 'dark';
  var rail = query.get('sidebar') === 'rail';
  var body = document.body;
  var promote = body.getAttribute('data-nav-mode') === 'promote';
  var titleMode = body.getAttribute('data-title-mode') || 'section';
  var requested = query.get('active');
  var active =
    screen === 'pet'
      ? 'vaccinations'
      : requested === 'appointments' || requested === 'vaccinations'
        ? requested
        : 'home';
  var sectionLabels = {
    home: 'Home',
    appointments: 'Appointments',
    vaccinations: 'Vaccinations',
  };

  document.documentElement.classList.toggle('dark', dark);
  body.dataset.screen = screen;
  if (rail) {
    document.querySelector('.app').classList.add('is-rail');
  }

  var copy =
    screen === 'pet'
      ? {
          title: 'Bella',
          overline: body.getAttribute('data-overline-pet') || 'Dog · Golden Retriever mix',
          meta: '5 y · 12.4 kg',
          active: 'vaccinations',
        }
      : {
          title:
            titleMode === 'scope'
              ? body.getAttribute('data-title-home') || 'Household'
              : sectionLabels[active] || 'Home',
          overline: body.getAttribute('data-overline-home') || 'Household · 6 pets',
          meta: 'Wednesday 2 December 2026',
          active: active,
        };

  var title = document.querySelector('.js-title');
  if (title) {
    title.textContent = copy.title;
  }
  var overline = document.querySelector('.js-overline');
  if (overline) {
    overline.textContent = copy.overline;
  }
  var meta = document.querySelector('.js-meta');
  if (meta) {
    meta.textContent = copy.meta;
  }

  var navLinks = document.querySelectorAll('[data-nav]');
  for (var i = 0; i < navLinks.length; i += 1) {
    var link = navLinks[i];
    var isActive = link.getAttribute('data-nav') === copy.active;
    var isTitle = promote && isActive && screen === 'home';
    link.hidden = isTitle;
    link.classList.toggle('is-active', isActive);
    if (isActive && !isTitle) {
      link.setAttribute('aria-current', 'page');
    } else {
      link.removeAttribute('aria-current');
    }
  }

  var petRows = document.querySelectorAll('.pet-row');
  for (var j = 0; j < petRows.length; j += 1) {
    var row = petRows[j];
    row.classList.toggle('is-active', screen === 'pet' && row.getAttribute('data-pet') === 'bella');
  }

  var page =
    screen === 'pet'
      ? 'pet'
      : active === 'appointments'
        ? 'appointments'
        : active === 'vaccinations'
          ? 'household-vaccinations'
          : 'home';
  var pages = document.querySelectorAll('[data-page]');
  for (var k = 0; k < pages.length; k += 1) {
    pages[k].hidden = pages[k].getAttribute('data-page') !== page;
  }

  var hover = query.get('hover');
  if (hover) {
    var hovered = document.querySelector('[data-nav="' + hover + '"]');
    if (hovered) {
      hovered.classList.add('is-hover');
    }
  }

  var toggles = document.querySelectorAll('.js-sidebar-toggle');
  for (var m = 0; m < toggles.length; m += 1) {
    var label = rail ? 'Expand sidebar' : 'Collapse sidebar';
    toggles[m].setAttribute('aria-label', label);
    toggles[m].setAttribute('title', label);
    toggles[m].setAttribute('aria-pressed', rail ? 'false' : 'true');
  }

  document.title =
    'PetLog — ' + (screen === 'pet' ? 'Bella · Vaccinations' : copy.title) + ' · nav concept';
})();
