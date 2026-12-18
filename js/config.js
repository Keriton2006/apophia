/* ==========================================================================
   config.js : the one place to edit contact details, social links,
   verified statistics and the contact form endpoint.
   Leave a value empty and the site shows a clearly marked placeholder.
   ========================================================================== */
window.SITE_CONFIG = {
  // Campaign email address, for example "name@example.com"
  email: "",
  // Campaign phone or WhatsApp number, for example "+256 700 000 000"
  phone: "",
  // Verified social media profile URLs. Empty entries show as placeholders.
  socials: [
    { name: "Instagram", url: "" },
    { name: "X", url: "" },
    { name: "Facebook", url: "" },
    { name: "TikTok", url: "" },
    { name: "LinkedIn", url: "" }
  ],
  // Verified figures only. Each entry animates when scrolled into view.
  // Example: { value: 1200, suffix: "+", label: "Students reached" }
  // While this list is empty, the statistics band stays hidden.
  stats: [],
  // Contact form backend. Paste a form service URL (for example a Formspree
  // endpoint) that accepts a JSON POST. Empty means validation only, nothing is sent.
  formEndpoint: ""
};
