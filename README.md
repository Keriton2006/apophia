# Apophia Guild President 2027/2028

Static website built with HTML5, CSS3 and vanilla JavaScript. No frameworks, no build step.
Open `index.html` in a browser, or upload the whole folder to any web host.

## Pages
index, about, leadership, vision, why, gallery, campaign, contact (each is an `.html` file in this folder).
`why.html` is an extra page for "Why Apophia?", linked from the navigation button and the footer.

## Where to edit
| What | Where |
|---|---|
| Email, phone, social links, verified statistics, form endpoint | `js/config.js` |
| Placeholder text shown as `[ ... ]` in gold italics | search the HTML files for `class="ph"` |
| Highlight every placeholder while editing | open any page with `?edit` at the end of the address |
| Colours and spacing | the `:root` block at the top of `css/style.css` |

Statistics stay hidden until you add verified figures to `stats` in `js/config.js`.

## Contact form
The form validates in the browser. Messages are only delivered once `formEndpoint` in `js/config.js`
points to a service that accepts a JSON POST (for example a Formspree form). Until then the form tells visitors
that no backend is connected.

## Images
* `assets/images/apophia/` holds Apophia's supplied photographs, each as `-md` (900px) and `-lg` (1800px) versions.
* `assets/images/branding/vu-badge.png` and `assets/icons/` hold the badge used in the header, loader and favicon.
  It is a crop of the official emblem as it appears on the university podium in one of the supplied photographs.
  To use the original artwork, download it from https://vu.ac.ug/ and replace `vu-badge.png` (square, 520px or larger),
  `assets/icons/favicon.png` (64px) and `assets/icons/apple-touch-icon.png` (180px). No code changes are needed.
* `assets/images/victoria-university/` is reserved for official campus photographs.
  Add them with the university's permission and reference them in the HTML.
* The graduation photo credited to NTV Uganda has been cropped to remove the broadcaster's logos.
  Confirm permission to publish it, or remove it from `gallery.html` (search for `ntv-graduation`).

## Fonts
Cormorant Garamond and Hanken Grotesk load from Google Fonts. If the fonts cannot load, the site falls back to
Georgia and the system sans serif. To self host, download the fonts into `assets/fonts/` and replace the font link.

## Accessibility and performance
Skip link, semantic landmarks, keyboard accessible menu, gallery viewer and cards, visible focus rings,
`prefers-reduced-motion` support (the eyes stay still and all reveals show instantly), lazy loaded images with
reserved dimensions, and animations limited to transform and opacity.
