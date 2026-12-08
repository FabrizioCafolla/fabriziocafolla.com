// Blocks marked data-reveal, and each block of a data-reveal-each, fade in as they first enter the
// viewport; an image further down fades in when it is decoded. An image of the first screen has
// no fade of its own: it would delay the largest paint of the page. Once all blocks have appeared the page is
// remembered for the session and shows without the effect.
const root = document.documentElement;
const blocks = [
  ...document.querySelectorAll("[data-reveal], [data-reveal-each] > :not(picture, :has(picture))"),
];

// Blocks of a layout or view that is not rendered never enter the viewport: they are not waited for.
const pending = (block: Element) =>
  !block.classList.contains("in") && block.getClientRects().length > 0;

if (root.classList.contains("reveal")) {
  for (const img of document.querySelectorAll<HTMLImageElement>("main picture img")) {
    const show = () => img.classList.add("decoded");
    if (img.getClientRects().length && img.getBoundingClientRect().top < innerHeight) {
      img.style.transition = "none";
      show();
      continue;
    }
    const decode = () => void img.decode().then(show, show);
    if (img.complete) decode();
    else {
      img.addEventListener("load", decode, { once: true });
      img.addEventListener("error", show, { once: true });
    }
  }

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
