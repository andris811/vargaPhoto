import galleryData from "./gallery-data.js";

// Initialize gallery
function initGallery() {
  const gallery = document.getElementById("gallery");
  if (!gallery) return;

  gallery.innerHTML = "";

  const sortedGalleryData = [...galleryData].sort((a, b) => {
    const numA = parseInt(a.src.match(/(\d+)/)?.[0]) || 0;
    const numB = parseInt(b.src.match(/(\d+)/)?.[0]) || 0;
    return numA - numB;
  });

  sortedGalleryData.forEach((item) => {
    const galleryItem = document.createElement("div");
    galleryItem.className = `gallery-item ${item.category}`;
    galleryItem.dataset.category = item.category;

    const caption = item.location ? `${item.title} — ${item.location}` : item.title;

    galleryItem.innerHTML = `
      <a href="${item.src}" data-lightbox="gallery-${item.category}" data-title="${caption}" data-category="${item.category}">
        <img src="${item.thumb}"
             srcset="${item.thumbSrcset}"
             sizes="(max-width: 480px) 100vw, (max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
             alt="${item.alt}"
             loading="lazy"
             decoding="async">
        <div class="overlay"><span>${item.title}</span></div>
      </a>
    `;

    gallery.appendChild(galleryItem);
  });

  const filterButtons = document.querySelectorAll(".filter-btn");

  filterButtons.forEach((btn) => {
    btn.setAttribute("aria-pressed", btn.classList.contains("active") ? "true" : "false");
    btn.addEventListener("click", () => {
      const filter = btn.dataset.filter;

      if (btn.classList.contains("active")) return;

      gallery.classList.add("hidden");

      setTimeout(() => {
        filterButtons.forEach((b) => {
          b.classList.remove("active");
          b.setAttribute("aria-pressed", "false");
        });
        btn.classList.add("active");
        btn.setAttribute("aria-pressed", "true");

        document.querySelectorAll(".gallery-item").forEach((item) => {
          item.style.display = item.dataset.category === filter ? "block" : "none";
        });

        gallery.classList.remove("hidden");
      }, 300);
    });
  });

  if (window.lightbox) {
    lightbox.option({
      resizeDuration: 200,
      wrapAround: true,
      albumLabel: "",
      alwaysShowNavOnTouchDevices: true,
    });
  }

  const firstButton = filterButtons[0];
  if (firstButton) {
    firstButton.classList.add("active");
    firstButton.setAttribute("aria-pressed", "true");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  initGallery();

  const galleryEl = document.getElementById("gallery");
  let currentAlt = "";
  if (galleryEl) {
    galleryEl.addEventListener("click", (event) => {
      const link = event.target.closest("a[data-lightbox]");
      if (!link) return;
      const img = link.querySelector("img");
      currentAlt = (img && img.alt) || link.dataset.title || "";
    });
  }

  const lightboxEl = document.getElementById("lightbox");
  if (lightboxEl) {
    new MutationObserver(() => {
      const img = lightboxEl.querySelector(".lb-image");
      if (img && currentAlt && img.getAttribute("alt") !== currentAlt) {
        img.setAttribute("alt", currentAlt);
      }
    }).observe(lightboxEl, { childList: true, subtree: true });
  }

  if (window.lightbox) {
    const originalEnd = lightbox.end;

    lightbox.end = function (...args) {
      document.body.style.overflow = '';
      originalEnd.apply(this, args);
    };
  }

  window.addEventListener("resize", () => {
    if (window.lightbox && window.lightbox.$image) {
      const $img = window.lightbox.$image;
      if ($img.length > 0 && $img[0].complete) {
        const naturalWidth = $img[0].naturalWidth;
        const naturalHeight = $img[0].naturalHeight;
        const maxWidth = window.innerWidth * 0.9;
        const maxHeight = window.innerHeight * 0.85;
        const ratio = Math.min(maxWidth / naturalWidth, maxHeight / naturalHeight, 1);
        const newWidth = Math.round(naturalWidth * ratio);
        const newHeight = Math.round(naturalHeight * ratio);
        $img.css({ width: newWidth, height: newHeight });
        if (window.lightbox.$outerContainer) {
          window.lightbox.$outerContainer.css({ width: newWidth, height: newHeight });
        }
        if (window.lightbox.$container) {
          window.lightbox.$container.css({ width: newWidth, height: newHeight });
        }
      }
    }
  });
});
