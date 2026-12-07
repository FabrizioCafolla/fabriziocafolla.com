// Blocks marked data-reveal fade in as they first enter the viewport. Once all have appeared the
// page is remembered for the session and shows without the effect.
const root = document.documentElement;
const blocks = [...document.querySelectorAll("[data-reveal]")];

// Blocks of a layout or view that is not rendered never enter the viewport: they are not waited for.
const pending = (block: Element) =>
  !block.classList.contains("in") && block.getClientRects().length > 0;

if (root.classList.contains("reveal")) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("in");
      observer.unobserve(entry.target);
      if (!blocks.some(pending)) sessionStorage.setItem(`seen:${location.pathname}`, "1");
    }
  });
  blocks.forEach((block) => observer.observe(block));
}
