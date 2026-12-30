// Videos, your photo, and the links Matt sets in config.js.
// Config values only go in as text or as checked https links, never as HTML.
(function () {
  "use strict";
  var cfg = window.SITE || {};
  var root = document.documentElement;

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function httpsUrl(value) {
    try {
      var url = new URL(String(value).trim());
      return url.protocol === "https:" && !url.username && !url.password ? url : null;
    } catch (e) { return null; }
  }

  function outsideLink(url, text) {
    var a = el("a", "", text);
    a.href = url.href;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    return a;
  }

  // Takes a YouTube link (watch, youtu.be, shorts, embed) or a bare 11-character ID.
  function youtubeId(value) {
    var id = /^[\w-]{11}$/;
    var text = typeof value === "string" ? value.trim() : "";
    if (id.test(text)) return text;
    var url = httpsUrl(text);
    if (!url || url.port) return null;
    var parts = url.pathname.split("/").filter(Boolean);
    var found = null;
    if (url.hostname === "youtu.be") {
      if (parts.length === 1) found = parts[0];
    } else if (/^(www\.|m\.)?youtube\.com$/.test(url.hostname) || url.hostname === "www.youtube-nocookie.com") {
      if (parts.length === 1 && parts[0] === "watch") found = url.searchParams.get("v");
      else if (parts.length === 2 && (parts[0] === "shorts" || parts[0] === "embed")) found = parts[1];
    }
    return found && id.test(found) ? found : null;
  }

  function videoFigure(video) {
    var title = String(video.title || "Video");
    var fig = el("figure", "video");
    var frame = el("div", "video-frame");
    var cap = el("figcaption");
    fig.append(frame, cap);

    if (!video.url) {
      if (!cfg.showPlaceholders) return null;
      frame.classList.add("video-soon");
      frame.append(el("p", "", "Video coming"));
      cap.append(el("p", "", title));
      return fig;
    }

    var id = youtubeId(video.url);
    if (!id) return null;

    if (/^img\/[\w-]+\.(jpg|png|webp)$/.test(video.poster || "")) {
      var img = el("img");
      img.src = "../" + video.poster;
      img.alt = "";
      img.loading = "lazy";
      frame.append(img);
    }
    var button = el("button");
    button.type = "button";
    button.setAttribute("aria-label", "Play video: " + title);
    button.append(el("span", "", "Play video"));
    button.addEventListener("click", function () {
      var player = el("iframe");
      player.title = title;
      player.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      player.referrerPolicy = "strict-origin-when-cross-origin";
      player.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0";
      frame.replaceChildren(player);
      player.focus();
    });
    frame.append(button);
    if (video.caption) cap.append(el("p", "", String(video.caption)));
    cap.append(outsideLink(new URL("https://www.youtube.com/watch?v=" + id), "Watch on YouTube"));
    return fig;
  }

  document.querySelectorAll("[data-videos]").forEach(function (box) {
    var list = Array.isArray(cfg.videos) ? cfg.videos : [];
    list.forEach(function (video) {
      var fig = video && videoFigure(video);
      if (fig) box.append(fig);
    });
    if (!box.querySelector("figure")) box.hidden = true;
  });

  document.querySelectorAll("[data-landing-page]").forEach(function (box) {
    var url = cfg.landingPage ? httpsUrl(cfg.landingPage) : null;
    if (url) box.replaceChildren(outsideLink(url, "Visit the Guardian Cover website"));
    else if (cfg.showPlaceholders) box.replaceChildren(el("span", "todo", "Landing page link goes here"));
    else box.hidden = true;
  });

  document.querySelectorAll("[data-hometown]").forEach(function (box) {
    var town = typeof cfg.hometown === "string" ? cfg.hometown.trim() : "";
    var value = box.querySelector("[data-hometown-value]") || box;
    if (town) value.textContent = value === box ? "I'm originally from " + town + "." : town;
    else if (cfg.showPlaceholders) value.replaceChildren(el("span", "todo", "Hometown goes here"));
    else box.hidden = true;
  });

  // Your photo on the home page. Hidden until there is one.
  document.querySelectorAll("[data-photo]").forEach(function (box) {
    if (/^img\/[\w-]+\.(jpg|png|webp)$/.test(cfg.photo || "")) {
      var me = el("img");
      me.src = cfg.photo;
      me.alt = "Matthew Quan";
      box.replaceChildren(me);
    } else box.hidden = true;
  });

  // Projects fade upward as they come into view.
  var items = document.querySelectorAll(".list li");
  var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (items.length && !still && "IntersectionObserver" in window) {
    root.classList.add("fades");
    var watcher = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("in");
        watcher.unobserve(entry.target);
      });
    }, { threshold: 0.12 });
    items.forEach(function (item) { watcher.observe(item); });
  }

  // Project tabs: show one page at a time, like slides.
  // Without this script every section simply shows one after another.
  var tabs = Array.prototype.slice.call(document.querySelectorAll(".tabs a"));
  var pager = document.querySelector("[data-pager]");
  if (tabs.length && pager) {
    var bar = document.querySelector(".bar");
    var ids = tabs.map(function (tab) { return tab.getAttribute("href").slice(1); });
    var prev = el("a", "btn");
    var next = el("a", "btn");
    pager.prepend(prev, next);
    root.classList.add("paged");

    var step = function (link, index, word) {
      link.hidden = !tabs[index];
      if (tabs[index]) {
        link.href = "#" + ids[index];
        link.textContent = word + ": " + tabs[index].textContent;
      }
    };
    var show = function (move) {
      var at = Math.max(0, ids.indexOf(location.hash.slice(1)));
      ids.forEach(function (id, i) { document.getElementById(id).hidden = i !== at; });
      tabs.forEach(function (tab, i) {
        if (i === at) tab.setAttribute("aria-current", "page");
        else tab.removeAttribute("aria-current");
      });
      tabs[at].parentNode.scrollLeft = tabs[at].offsetLeft - 40;
      step(prev, at - 1, "Previous");
      step(next, at + 1, "Next");
      if (move) {
        // Measure from the line above the bar, because the bar itself is sticky.
        var above = bar.previousElementSibling;
        var top = above.getBoundingClientRect().bottom + window.scrollY + parseFloat(getComputedStyle(above).marginBottom);
        window.scrollTo({ top: Math.min(window.scrollY, Math.floor(top)), behavior: "instant" });
      }
    };
    var go = function (event) {
      event.preventDefault();
      history.pushState(null, "", this.getAttribute("href"));
      show(true);
    };
    tabs.concat(prev, next).forEach(function (link) { link.addEventListener("click", go); });
    window.addEventListener("popstate", function () { show(true); });
    window.addEventListener("hashchange", function () { show(true); });
    document.addEventListener("keydown", function (event) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.key === "ArrowRight" && !next.hidden) next.click();
      if (event.key === "ArrowLeft" && !prev.hidden) prev.click();
    });
    show(false);
  }
})();
