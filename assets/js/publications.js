document.addEventListener("DOMContentLoaded", function () {
  var bibLinks = document.querySelectorAll(".pub-bibtex");

  if (bibLinks.length && typeof HTMLDialogElement !== "undefined") {
    var dialog = document.createElement("dialog");
    dialog.className = "pub-citation";
    dialog.setAttribute("aria-labelledby", "pub-citation-heading");
    dialog.innerHTML = '<div class="pub-citation__header"><h2 id="pub-citation-heading">BibTeX</h2><button type="button" class="pub-citation__close" aria-label="Close citation">×</button></div><p class="pub-citation__title"></p><pre tabindex="0"></pre><div class="pub-citation__actions"><button type="button" class="pub-citation__copy">Copy</button><a download>Download .bib</a><span role="status"></span></div>';
    document.body.appendChild(dialog);

    var citationTitle = dialog.querySelector(".pub-citation__title");
    var citationText = dialog.querySelector("pre");
    var copyButton = dialog.querySelector(".pub-citation__copy");
    var downloadLink = dialog.querySelector("a");
    var status = dialog.querySelector('[role="status"]');
    var requestId = 0;

    dialog.querySelector(".pub-citation__close").addEventListener("click", function () {
      dialog.close();
    });

    dialog.addEventListener("click", function (event) {
      var bounds = dialog.getBoundingClientRect();
      if (event.target === dialog && (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom)) {
        dialog.close();
      }
    });

    bibLinks.forEach(function (link) {
      link.addEventListener("click", function (event) {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        var currentRequest = ++requestId;
        citationTitle.textContent = link.closest(".pub-card").querySelector(".pub-card__title").textContent;
        citationText.textContent = "Loading citation…";
        copyButton.disabled = true;
        status.textContent = "";
        downloadLink.href = link.href;
        downloadLink.download = link.download;
        dialog.showModal();

        fetch(link.href).then(function (response) {
          if (!response.ok) throw new Error("Citation unavailable");
          return response.text();
        }).then(function (text) {
          if (currentRequest !== requestId) return;
          citationText.textContent = text;
          copyButton.disabled = false;
        }).catch(function () {
          if (currentRequest !== requestId) return;
          citationText.textContent = "Unable to load this citation. Please try the download link.";
        });
      });
    });

    copyButton.addEventListener("click", async function () {
      try {
        await navigator.clipboard.writeText(citationText.textContent);
        status.textContent = "Copied!";
      } catch (error) {
        var range = document.createRange();
        range.selectNodeContents(citationText);
        var selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        status.textContent = "Press Ctrl+C or ⌘C to copy the selected citation.";
      }
    });
  }

  var input = document.getElementById("pub-search-input");
  var list = document.getElementById("pub-list") || document.querySelector(".pub-list");
  var emptyState = document.getElementById("pub-empty");
  var count = document.getElementById("pub-count");
  var filterButtons = Array.prototype.slice.call(document.querySelectorAll(".pub-filter[data-filter]"));

  if (!list) return;

  var cards = Array.prototype.slice.call(list.querySelectorAll(".pub-card"));
  if (!cards.length) return;

  var activeFilter = "all";
  var toggle = document.querySelector(".pub-toggle");
  var previewSize = 3;
  var expanded = false;

  function normalize(text) {
    return text.toLowerCase().replace(/\s+/g, " ").trim();
  }

  function updateFilterCounts() {
    if (!filterButtons.length) return;
    var counts = { all: cards.length };

    cards.forEach(function (card) {
      var category = normalize(card.getAttribute("data-category") || "");
      if (category) {
        counts[category] = (counts[category] || 0) + 1;
      }
    });

    filterButtons.forEach(function (button) {
      var filter = normalize(button.getAttribute("data-filter") || "all");
      var badge = button.querySelector(".pub-filter__count");
      if (badge) {
        badge.textContent = String(counts[filter] || 0);
      }
    });
  }

  function filterPublications() {
    var query = input ? normalize(input.value) : "";
    var visibleCards = [];

    cards.forEach(function (card) {
      var category = normalize(card.getAttribute("data-category") || "");
      var matchesCategory = activeFilter === "all" || category === activeFilter;
      var matchesQuery = !query || normalize(card.textContent).indexOf(query) !== -1;
      var matches = matchesCategory && matchesQuery;

      card.hidden = !matches;
      card.classList.remove("pub-card--last");

      if (matches) {
        visibleCards.push(card);
      }
    });

    if (toggle) {
      toggle.hidden = visibleCards.length <= previewSize;
      toggle.setAttribute("aria-expanded", String(expanded));
      toggle.textContent = expanded ? "Show fewer" : "Show all " + visibleCards.length + " publications";
      if (!expanded) {
        visibleCards.slice(previewSize).forEach(function (card) { card.hidden = true; });
      }
    }

    if (visibleCards.length) {
      visibleCards[visibleCards.length - 1].classList.add("pub-card--last");
    }

    if (emptyState) {
      emptyState.hidden = visibleCards.length !== 0;
    }

    if (count) {
      count.textContent = visibleCards.length + (visibleCards.length === 1 ? " entry" : " entries");
    }
  }

  if (toggle) {
    toggle.addEventListener("click", function () {
      expanded = !expanded;
      filterPublications();
      if (expanded) {
        // Keep keyboard navigation at the first newly revealed paper.
        var next = list.querySelectorAll(".pub-card:not([hidden])")[previewSize];
        next.setAttribute("tabindex", "-1");
        next.focus({ preventScroll: true });
        next.scrollIntoView({ block: "nearest" });
      } else {
        toggle.scrollIntoView({ block: "nearest" });
      }
    });
  }

  function selectFilter(filter) {
    activeFilter = filter;
    filterButtons.forEach(function (button) {
      var selected = normalize(button.getAttribute("data-filter") || "all") === filter;
      button.classList.toggle("is-active", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
    filterPublications();
  }

  if (filterButtons.length) {
    updateFilterCounts();

    filterButtons.forEach(function (button) {
      button.addEventListener("click", function () {
        var nextFilter = normalize(button.getAttribute("data-filter") || "all");
        if (nextFilter === activeFilter) return;

        selectFilter(nextFilter);
        list.scrollTop = 0;
      });
    });
  }

  if (input) {
    input.addEventListener("input", filterPublications);
  }

  filterPublications();

  // A news link may point to a paper outside the current filter or preview.
  function revealPaper(card) {
    if (!card.hidden) return;
    if (activeFilter !== "all" && activeFilter !== card.dataset.category) {
      selectFilter("all");
    }
    if (card.hidden) {
      expanded = true;
      filterPublications();
    }
  }

  document.querySelectorAll('.news-feed a[href^="#pub-"]').forEach(function (link) {
    var card = document.getElementById(link.hash.slice(1));
    if (!cards.includes(card)) return;
    var title = card.querySelector(".pub-card__title").textContent;
    link.title = title;
    link.setAttribute("aria-label", "View " + link.textContent + ": " + title);
    card.tabIndex = -1;
    link.addEventListener("click", function (event) {
      // Use native fragment navigation instead of the theme's smooth-scroll handler.
      event.stopPropagation();
      if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
        revealPaper(card);
      }
    }, true);
  });

  function followFragment() {
    var card = document.getElementById(location.hash.slice(1));
    if (cards.includes(card) && card.hidden) {
      revealPaper(card);
      card.scrollIntoView({ block: "start" });
    }
  }
  window.addEventListener("hashchange", followFragment);
  followFragment();
});
