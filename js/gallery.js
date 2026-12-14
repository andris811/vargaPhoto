import galleryData from "./gallery-data.js";

const CATEGORY_ORDER = ["nature", "landscape", "street", "portrait", "film", "architecture", "other"];

// Custom filter dropdown (styled listbox instead of native <select>)
function setupFilterDropdown(availableCategories, onFilter) {
  const root = document.getElementById("gallery-filter");
  if (!root) return;

  const trigger = root.querySelector(".gallery-filter-trigger");
  const valueEl = root.querySelector(".gallery-filter-value");
  const menu = root.querySelector(".gallery-filter-menu");
  if (!trigger || !valueEl || !menu) return;

  menu.querySelectorAll('[role="option"]').forEach((option) => {
    const value = option.dataset.value;
    if (value !== "all" && !availableCategories.has(value)) option.remove();
  });

  const options = [...menu.querySelectorAll('[role="option"]')];
  options.forEach((option, index) => {
    if (!option.id) option.id = `gallery-filter-option-${option.dataset.value || index}`;
  });

  let selectedValue = "all";
  let activeIndex = 0;

  const highlight = (index) => {
    if (!options.length) return;
    activeIndex = (index + options.length) % options.length;
    options.forEach((option, i) => option.classList.toggle("active", i === activeIndex));
    menu.setAttribute("aria-activedescendant", options[activeIndex].id);

    const optionEl = options[activeIndex];
    const menuRect = menu.getBoundingClientRect();
    const optionRect = optionEl.getBoundingClientRect();
    if (optionRect.top < menuRect.top) menu.scrollTop -= menuRect.top - optionRect.top;
    else if (optionRect.bottom > menuRect.bottom) menu.scrollTop += optionRect.bottom - menuRect.bottom;
  };

  const setSelected = (value) => {
    const option = options.find((item) => item.dataset.value === value) || options[0];
    if (!option) return;
    selectedValue = option.dataset.value;
    valueEl.textContent = option.textContent.trim();
    const translateKey = option.getAttribute("data-translate");
    if (translateKey) valueEl.setAttribute("data-translate", translateKey);
    options.forEach((item) =>
      item.setAttribute("aria-selected", item === option ? "true" : "false")
    );
  };

  const closeMenu = (focusTrigger = false) => {
    if (menu.hidden) return;
    menu.hidden = true;
    trigger.setAttribute("aria-expanded", "false");
    trigger.classList.remove("open");
    if (focusTrigger) trigger.focus();
  };

  const openMenu = () => {
    if (!menu.hidden) return;
    menu.hidden = false;
    trigger.setAttribute("aria-expanded", "true");
    trigger.classList.add("open");
    highlight(Math.max(0, options.findIndex((item) => item.dataset.value === selectedValue)));
    menu.focus();
  };

  const choose = (option) => {
    if (!option) return;
    setSelected(option.dataset.value);
    closeMenu(true);
    onFilter(option.dataset.value);
  };

  trigger.addEventListener("click", () => {
    if (menu.hidden) openMenu();
    else closeMenu();
  });

  trigger.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openMenu();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      openMenu();
      highlight(options.length - 1);
    }
  });

  menu.addEventListener("keydown", (event) => {
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        highlight(activeIndex + 1);
        break;
      case "ArrowUp":
        event.preventDefault();
        highlight(activeIndex - 1);
        break;
      case "Home":
        event.preventDefault();
        highlight(0);
        break;
      case "End":
        event.preventDefault();
        highlight(options.length - 1);
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        choose(options[activeIndex]);
        break;
      case "Escape":
        event.preventDefault();
        closeMenu(true);
        break;
      case "Tab":
        closeMenu();
        break;
      default:
        break;
    }
  });

  options.forEach((option, index) => {
    option.addEventListener("click", () => choose(option));
    option.addEventListener("mouseenter", () => highlight(index));
  });

  document.addEventListener("click", (event) => {
    if (!root.contains(event.target)) closeMenu();
  });

  setSelected("all");
}

// Initialize gallery
function initGallery() {
  const gallery = document.getElementById("gallery");
  if (!gallery) return;

  gallery.innerHTML = "";

  const GRID_MAX_COLUMNS = 4;
  const GRID_TARGET_HEIGHT = 150;
  let gridFrame = 0;

  const isGridView = () =>
    gallery.classList.contains("view-grid") &&
    window.matchMedia("(max-width: 768px)").matches;

  const ratioOf = (item) => {
    const stored = parseFloat(item.style.getPropertyValue("--ar"));
    if (Number.isFinite(stored) && stored > 0) return stored;
    const img = item.querySelector("img");
    if (img && img.naturalWidth && img.naturalHeight) {
      return img.naturalWidth / img.naturalHeight;
    }
    return 1.5;
  };

  const layoutGrid = () => {
    const items = [...gallery.querySelectorAll(".gallery-item")].filter(
      (item) => item.style.display !== "none"
    );
    if (!items.length) return;

    const styles = getComputedStyle(gallery);
    const gap = parseFloat(styles.columnGap) || 0;
    const available =
      gallery.clientWidth -
      (parseFloat(styles.paddingLeft) || 0) -
      (parseFloat(styles.paddingRight) || 0);

    let row = [];
    let ratioSum = 0;

    const finalizeRow = (stretch) => {
      if (!row.length) return;
      let height = GRID_TARGET_HEIGHT;
      if (stretch) {
        const usable = available - 1 - gap * (row.length - 1);
        height = usable / ratioSum;
      }
      const maxUsable = available - gap * (row.length - 1);
      if (height * ratioSum > maxUsable) height = maxUsable / ratioSum;
      height = Math.max(40, height);
      row.forEach((item) => {
        item.style.flex = "0 0 auto";
        item.style.width = `${ratioOf(item) * height}px`;
      });
      row = [];
      ratioSum = 0;
    };

    items.forEach((item) => {
      const ratio = ratioOf(item);
      row.push(item);
      ratioSum += ratio;
      const widthAtTarget = ratioSum * GRID_TARGET_HEIGHT + gap * (row.length - 1);
      if (widthAtTarget >= available || row.length === GRID_MAX_COLUMNS) {
        finalizeRow(true);
      }
    });
    finalizeRow(false);
  };

  const clearGridLayout = () => {
    gallery.querySelectorAll(".gallery-item").forEach((item) => {
      item.style.width = "";
      item.style.flex = "";
    });
  };

  const scheduleGridLayout = () => {
    if (!isGridView()) return;
    if (gridFrame) cancelAnimationFrame(gridFrame);
    gridFrame = requestAnimationFrame(() => {
      gridFrame = 0;
      layoutGrid();
    });
  };

  const categoryRank = (category) => {
    const index = CATEGORY_ORDER.indexOf(category);
    return index === -1 ? CATEGORY_ORDER.length : index;
  };

  const sortedGalleryData = [...galleryData].sort((a, b) => {
    const rankDiff = categoryRank(a.category) - categoryRank(b.category);
    if (rankDiff !== 0) return rankDiff;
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
             sizes="(max-width: 768px) 100vw, (max-width: 1200px) 33vw, 25vw"
             alt="${item.alt}"
             loading="lazy"
             decoding="async">
        <div class="overlay"><span>${item.title}</span></div>
      </a>
    `;

    const img = galleryItem.querySelector("img");
    const setRatio = () => {
      if (img.naturalWidth && img.naturalHeight) {
        galleryItem.style.setProperty(
          "--ar",
          (img.naturalWidth / img.naturalHeight).toFixed(4)
        );
        scheduleGridLayout();
      }
    };
    if (img.complete) setRatio();
    else img.addEventListener("load", setRatio, { once: true });

    gallery.appendChild(galleryItem);
  });

  const applyFilter = (filter) => {
    gallery.classList.add("hidden");

    setTimeout(() => {
      gallery.querySelectorAll(".gallery-item").forEach((item) => {
        item.style.display =
          filter === "all" || item.dataset.category === filter ? "block" : "none";
      });

      gallery.classList.remove("hidden");
      scheduleGridLayout();
    }, 300);
  };

  setupFilterDropdown(new Set(galleryData.map((item) => item.category)), applyFilter);

  const viewButtons = document.querySelectorAll(".view-btn");
  const setView = (view) => {
    gallery.classList.toggle("view-list", view === "list");
    gallery.classList.toggle("view-grid", view === "grid");

    viewButtons.forEach((btn) => {
      const isActive = btn.dataset.view === view;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-pressed", isActive ? "true" : "false");
    });

    if (view === "grid") {
      scheduleGridLayout();
    } else {
      clearGridLayout();
    }
  };

  viewButtons.forEach((btn) => {
    btn.addEventListener("click", () => setView(btn.dataset.view));
  });

  const refreshGrid = () => {
    if (isGridView()) scheduleGridLayout();
    else clearGridLayout();
  };

  window.addEventListener("resize", refreshGrid);

  setView("list");

  if (window.lightbox) {
    lightbox.option({
      resizeDuration: 200,
      wrapAround: true,
      albumLabel: "",
      alwaysShowNavOnTouchDevices: true,
    });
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
