// Blocks marked data-reveal fade in as they first enter the viewport. Once all have appeared the
// page is remembered for the session and shows without the effect.
const root = document.documentElement;
const blocks = [...document.querySelectorAll("[data-reveal]")];

if (root.classList.contains("reveal")) {
  let left = blocks.length;
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("in");
      observer.unobserve(entry.target);
      if (--left === 0) sessionStorage.setItem(`seen:${location.pathname}`, "1");
    }
  });
  blocks.forEach((block) => observer.observe(block));
}
