/* ======================================================================
   ALPINE ASCENTS - MAIN JAVASCRIPT
   ====================================================================== */
/* Requires (loaded in the HTML before this file): jQuery. Reads #alpine-motion-config from the HTML. */

/* ======================================================================
   JS 1: VISITOR COUNTER (front-end visit counter, navbar badge)
   ====================================================================== */
/* Front-end visit counter: one count per browser tab session.
   A shared/global visitor total requires a backend or analytics service. */
(function initLocalVisitCounter(){
  const counter = document.getElementById("visitorCount");
  if (!counter) return;

  try {
    const sessionKey = "alpineVisitCountedThisSession";
    let visits = Number.parseInt(localStorage.getItem("alpineVisits") || "0", 10);
    if (!Number.isSafeInteger(visits) || visits < 0) visits = 0;

    if (sessionStorage.getItem(sessionKey) !== "yes") {
      visits += 1;
      localStorage.setItem("alpineVisits", String(visits));
      sessionStorage.setItem(sessionKey, "yes");
    }
    counter.textContent = "Your visits: " + visits;
  } catch (error) {
    counter.textContent = "Visits unavailable";
    counter.title = "Your browser has blocked local storage. A global visitor count needs a backend.";
  }
})();

/* Live date and clock */
function updateTicker(){
  const now = new Date();
  const date = now.toLocaleDateString(undefined, {
    weekday:"short", year:"numeric", month:"short", day:"numeric"
  });
  const time = now.toLocaleTimeString(undefined, {
    hour:"2-digit", minute:"2-digit", second:"2-digit"
  });
  ["tickerDate","tickerDate2"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = date;
  });
  ["tickerTime","tickerTime2"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = time;
  });
}
updateTicker();
setInterval(updateTicker, 1000);

/* HTML5 Geolocation: ask only after the visitor activates the location control.
   Browser geolocation requires HTTPS (or localhost) and the visitor's permission. */
const locationControls = [
  document.getElementById("tickerLocation"),
  document.getElementById("tickerLocation2")
].filter(Boolean);

function setLocationStatus(message) {
  locationControls.forEach(el => {
    el.textContent = "LOCATION: " + message;
    el.setAttribute("aria-label", "Location status: " + message + ". Activate to try again.");
  });
}

let locationRequestInProgress = false;

function detectVisitorLocation() {
  if (locationRequestInProgress) return;

  if (!window.isSecureContext) {
    setLocationStatus("HTTPS REQUIRED");
    return;
  }
  if (!navigator.geolocation) {
    setLocationStatus("NOT SUPPORTED");
    return;
  }

  locationRequestInProgress = true;
  setLocationStatus("DETECTING...");

  navigator.geolocation.getCurrentPosition(async position => {
    const { latitude, longitude } = position.coords;
    try {
      const url = new URL("https://nominatim.openstreetmap.org/reverse");
      url.search = new URLSearchParams({
        format: "jsonv2",
        lat: latitude,
        lon: longitude,
        zoom: "10",
        addressdetails: "1"
      }).toString();

      const response = await fetch(url.toString(), {
        headers: { "Accept": "application/json" }
      });
      if (!response.ok) throw new Error("Reverse geocoding unavailable");

      const data = await response.json();
      const address = data.address || {};
      const area = address.city || address.town || address.village ||
                   address.municipality || address.county || address.state_district ||
                   address.state || "AREA FOUND";
      const country = address.country ? ", " + address.country : "";
      setLocationStatus(area + country);
    } catch (error) {
      setLocationStatus("COORDINATES FOUND");
    } finally {
      locationRequestInProgress = false;
    }
  }, error => {
    locationRequestInProgress = false;
    const messages = {
      1: "PERMISSION DENIED",
      2: "POSITION UNAVAILABLE",
      3: "REQUEST TIMED OUT"
    };
    setLocationStatus(messages[error.code] || "LOCATION UNAVAILABLE");
  }, {
    enableHighAccuracy: false,
    timeout: 30000,
    maximumAge: 600000
  });
}

locationControls.forEach(el => {
  el.style.cursor = "pointer";
  el.title = "Click or press Enter to detect your approximate location";
  el.addEventListener("click", detectVisitorLocation);
  el.addEventListener("keydown", event => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      detectVisitorLocation();
    }
  });
});

/* Responsive menu */
const toggle=document.getElementById("menuToggle"),nav=document.getElementById("navLinks"),links=document.querySelectorAll(".nav-link");
toggle.addEventListener("click",()=>{nav.classList.toggle("show");const open=nav.classList.contains("show");toggle.textContent=open?"✕":"☰";toggle.setAttribute("aria-expanded",open)});
links.forEach(link=>link.addEventListener("click",()=>{links.forEach(x=>x.classList.remove("active"));link.classList.add("active");nav.classList.remove("show");toggle.textContent="☰";toggle.setAttribute("aria-expanded","false")}));
const header=document.getElementById("header");window.addEventListener("scroll",()=>header.classList.toggle("scrolled",window.scrollY>60));

/* Active section tracking */
const sections=document.querySelectorAll("section[id]");window.addEventListener("scroll",()=>{let current="";sections.forEach(s=>{const top=s.offsetTop-160;if(window.scrollY>=top&&window.scrollY<top+s.offsetHeight)current=s.id});const activeTarget=current==="hazards"?"sheltering":current;links.forEach(l=>{l.classList.toggle("active",l.getAttribute("href")==="#"+activeTarget)})});

/* Fade reveal */
const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add("visible");observer.unobserve(entry.target)}}),{threshold:.12});
document.querySelectorAll(".reveal").forEach(el=>observer.observe(el));
/* Scroll progress indicator */
const progress=document.getElementById("scrollProgress");function updateProgress(){const max=document.documentElement.scrollHeight-window.innerHeight;progress.style.width=(max>0?(window.scrollY/max)*100:0)+"%";}window.addEventListener("scroll",updateProgress,{passive:true});window.addEventListener("resize",updateProgress);updateProgress();

/* ======================================================================
   JS 2: HERO VIDEO (keep climbing footage playing)
   ====================================================================== */
// Keep the real climbing footage playing as the full hero background.
(function(){
 const video=document.querySelector('.hero-climbing-video');
 if(!video)return;
 video.muted=true;
 const playVideo=()=>{if(video.paused){const attempt=video.play();if(attempt&&attempt.catch)attempt.catch(()=>{});}};
 video.addEventListener('canplay',playVideo,{once:true});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)playVideo();});
 playVideo();
})();

/* ======================================================================
   JS 3: CONTACT MODAL & FORM (jQuery)
   ====================================================================== */
/* jQuery-powered contact modal and form interactions */
$(document).ready(function () {
  const $modal = $("#contactModal");
  const $form = $("#contactForm");
  const $feedback = $("#contactFeedback");

  function openContactModal() {
    $("#navLinks").removeClass("show");
    $("#menuToggle").text("☰").attr("aria-expanded", "false");
    $modal.addClass("open").attr("aria-hidden", "false");
    $("body").css("overflow", "hidden");
    setTimeout(function () {
      $("#contactName").trigger("focus");
    }, 150);
  }

  function closeContactModal() {
    $modal.removeClass("open").attr("aria-hidden", "true");
    $("body").css("overflow", "");
  }

  $("#openContact").on("click", openContactModal);
  $("#closeContact").on("click", closeContactModal);

  $modal.on("click", function (event) {
    if (event.target === this) closeContactModal();
  });

  $(document).on("keydown", function (event) {
    if (event.key === "Escape" && $modal.hasClass("open")) {
      closeContactModal();
    }
  });

  /* ---- Save Reach Us messages as JSON inside the project folder ---- */
  let projectFolder = null;
  const thankYou = "Your next adventure starts with a hello. Thank you for reaching out — we’re glad you’re part of the Alpine Ascents community. Keep exploring! ⛰";

  function loadMessages() {
    try {
      const saved = JSON.parse(localStorage.getItem("alpineMessages"));
      return Array.isArray(saved) ? saved : [];
    } catch (error) {
      return [];
    }
  }

  async function saveToFolder(text) {
    /* Edge / Chrome: choose the project folder once, then it saves there directly */
    if (window.showDirectoryPicker) {
      if (!projectFolder) projectFolder = await window.showDirectoryPicker({ mode: "readwrite" });
      const handle = await projectFolder.getFileHandle("messages.json", { create: true });
      const writer = await handle.createWritable();
      await writer.write(text);
      await writer.close();
      return;
    }
    /* Other browsers cannot write to a folder, so the file is downloaded */
    const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    const link = $("<a>", { href: url, download: "messages.json" }).appendTo("body");
    link[0].click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function showFeedback(text) {
    $feedback.text(text).stop(true, true).fadeIn(300);
  }

  /* Pop-up that tells the user the message has been saved */
  let toastTimer;
  function showToast(text) {
    let $toast = $("#saveToast");
    if (!$toast.length) {
      $toast = $("<div>", { id: "saveToast", role: "status" }).css({
        position: "fixed", top: "24px", left: "50%", transform: "translateX(-50%)",
        width: "max-content", maxWidth: "90vw", zIndex: 100000, display: "none",
        background: "#10251f", color: "#fffaf0", border: "2px solid #d2a46b",
        borderRadius: "12px", padding: "14px 22px", fontSize: "14px", fontWeight: 700,
        textAlign: "center", boxShadow: "0 12px 30px rgba(0,0,0,.3)"
      }).appendTo("body");
    }
    clearTimeout(toastTimer);
    $toast.text(text).stop(true, true).fadeIn(300);
    toastTimer = setTimeout(function () { $toast.fadeOut(400); }, 6000);
  }

  $form.on("submit", async function (event) {
    event.preventDefault();
    if (!this.checkValidity()) {
      this.reportValidity();
      return;
    }

    const messages = loadMessages();
    messages.push({
      name: $("#contactName").val().trim(),
      email: $("#contactEmail").val().trim(),
      topic: $("#contactTopic").val(),
      message: $("#contactMessage").val().trim(),
      date: new Date().toLocaleString()
    });

    try {
      await saveToFolder(JSON.stringify(messages, null, 2));
    } catch (error) {
      projectFolder = null;
      showFeedback("Message not saved. Please press Send again and choose the project folder.");
      return;
    }

    try {
      localStorage.setItem("alpineMessages", JSON.stringify(messages));
    } catch (error) {
      console.warn("Message could not be saved in the browser.", error);
    }
    this.reset();
    showFeedback(thankYou);
    showToast(projectFolder
      ? "✓ Message saved in " + projectFolder.name + " / messages.json"
      : "✓ Message saved. messages.json has been downloaded.");
  });
});

/* ======================================================================
   JS 4: NAVBAR SCROLL STATE (header colour, active links, menu toggle)
   ====================================================================== */
(function () {
  const header = document.getElementById('header');
  const hero = document.getElementById('home');
  if (!header || !hero) return;

  function updateNavbarBackground() {
    const heroBottom = hero.getBoundingClientRect().bottom;
    const headerHeight = header.offsetHeight || 0;
    const shouldBeGreen = heroBottom <= headerHeight + 1;
    header.classList.toggle('scrolled', shouldBeGreen);
  }

  updateNavbarBackground();
  window.addEventListener('scroll', updateNavbarBackground, { passive: true });
  window.addEventListener('resize', updateNavbarBackground);
})();

/* ======================================================================
   JS 5: HERO IMAGE CAROUSEL (auto-changing photo slider)
   ====================================================================== */
/* Hero banner carousel */
(function(){
  const slider=document.querySelector('.hero-slider');if(!slider)return;
  const slides=[...slider.querySelectorAll('.hs-slide')],dots=[...document.querySelectorAll('.hs-dot')];
  const cap=document.getElementById('hsCaption'),hero=document.getElementById('home');
  const DELAY=6500;let i=0,timer=null;
  hero.style.setProperty('--hs-delay',DELAY+'ms');
  function show(n){
    i=(n+slides.length)%slides.length;
    slides.forEach((s,k)=>s.classList.toggle('is-active',k===i));
    dots.forEach(d=>d.classList.remove('is-active'));void hero.offsetWidth;   /* restart the progress bar */
    dots.forEach((d,k)=>{d.classList.toggle('is-active',k===i);d.setAttribute('aria-current',k===i?'true':'false')});
    if(cap)cap.innerHTML=slides[i].dataset.caption;
    play();
  }
  function play(){clearTimeout(timer);if(!document.hidden)timer=setTimeout(()=>show(i+1),DELAY)}
  dots.forEach((d,k)=>d.addEventListener('click',()=>show(k)));
  document.getElementById('hsNext')?.addEventListener('click',()=>show(i+1));
  document.getElementById('hsPrev')?.addEventListener('click',()=>show(i-1));
  document.addEventListener('visibilitychange',()=>{document.hidden?clearTimeout(timer):show(i)});
  let x0=null;hero.addEventListener('touchstart',e=>{x0=e.touches[0].clientX},{passive:true});
  hero.addEventListener('touchend',e=>{if(x0===null)return;const dx=e.changedTouches[0].clientX-x0;x0=null;if(Math.abs(dx)>50)show(dx<0?i+1:i-1)},{passive:true});
  show(0);
})();

/* ======================================================================
   JS 6: BACK TO TOP BUTTON
   ====================================================================== */
(function(){var b=document.getElementById('toTop');
window.addEventListener('scroll',function(){b.classList.toggle('show',window.scrollY>600)},{passive:true});
b.addEventListener('click',function(){window.scrollTo({top:0,behavior:'smooth'})});})();

/* ======================================================================
   JS 7: SCROLL REVEAL (section content appears while scrolling)
   ====================================================================== */
/* Scroll-driven refresh: reveal section content automatically, with no page reload. */
(function () {
  const configNode = document.getElementById('alpine-motion-config');
  let config = { threshold: 0.14, rootMargin: '0px 0px -7% 0px', stagger: 85, replayOnReentry: true };

  try {
    if (configNode) config = { ...config, ...JSON.parse(configNode.textContent) };
  } catch (error) {
    console.warn('Alpine motion settings could not be read; using defaults.', error);
  }

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const targets = [
    '.section-heading',
    '.intro-grid > *',
    '.timeline-item',
    '.style-card',
    '.technique-item',
    '.shelter-card',
    '.hazard-card',
    '.record-card',
    '.club-explorer > *',
    '.success-featured',
    '.success-cards-grid .story-card',
    '.gallery-item',
    '.video-section',
    '.development-card',
    '.guidelines-content',
    '.guidelines-list',
    '.closing-content'
  ].join(',');

  const elements = [...document.querySelectorAll(targets)]
    .filter((element, index, list) => list.indexOf(element) === index);

  if (reduceMotion || !('IntersectionObserver' in window)) {
    elements.forEach(element => element.classList.add('is-inview'));
    return;
  }

  // Give each group a gentle stagger so cards do not all appear at once.
  const groups = new Map();
  elements.forEach(element => {
    const parent = element.closest('section') || document.body;
    const groupIndex = groups.get(parent) || 0;
    groups.set(parent, groupIndex + 1);
    element.classList.add('auto-reveal');
    element.style.setProperty('--reveal-delay', Math.min(groupIndex * config.stagger, 425) + 'ms');
  });

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-inview');
        if (!config.replayOnReentry) observer.unobserve(entry.target);
      } else if (config.replayOnReentry) {
        entry.target.classList.remove('is-inview');
      }
    });
  }, {
    threshold: config.threshold,
    rootMargin: config.rootMargin
  });

  elements.forEach(element => observer.observe(element));

  // Keep the current section and navigation in sync while scrolling.
  const navLinks = [...document.querySelectorAll('.nav-link[href^="#"]')];
  const sections = [...document.querySelectorAll('section[id]')];
  if ('IntersectionObserver' in window && sections.length) {
    const sectionObserver = new IntersectionObserver(entries => {
      const visible = entries
        .filter(entry => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

      if (!visible) return;
      const targetId = visible.target.id === 'hazards' ? 'sheltering' : visible.target.id;
      navLinks.forEach(link => {
        link.classList.toggle('active', link.getAttribute('href') === '#' + targetId);
      });
    }, { threshold: [0.15, 0.3, 0.5], rootMargin: '-18% 0px -55% 0px' });

    sections.forEach(section => sectionObserver.observe(section));
  }
})();

/* ======================================================================
   JS 8: MOBILE CARD INTERACTIONS (hover-style feedback on touch devices)
   ====================================================================== */
/* On touch devices, give cards their hover-style visual feedback as they enter view. */
(function initMobileScrollInteractions(){
  const touchDevice = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
  if (!touchDevice || !('IntersectionObserver' in window)) return;

  const selector = [
    '.style-card', '.shelter-card', '.hazard-card', '.record-card',
    '.story-card', '.gallery-item', '.development-card', '.map-card',
    '.guideline', '.technique-item', '.timeline-item'
  ].join(',');
  const cards = document.querySelectorAll(selector);
  if (!cards.length) return;

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      entry.target.classList.toggle('mobile-scroll-active', entry.isIntersecting);
    });
  }, {
    threshold: 0.35,
    rootMargin: '0px 0px -8% 0px'
  });

  cards.forEach(card => observer.observe(card));
})();

/* ======================================================================
   GUEST REVIEWS (jQuery + JSON)
   Each review is added as a card and saved in the browser.
   ====================================================================== */
$(function () {
  const STORAGE_KEY = "alpineReviews";

  function loadReviews() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return Array.isArray(saved) ? saved : [];
    } catch (error) {
      return [];
    }
  }

  const reviews = loadReviews();

  /* .text() keeps typed HTML from running as code */
  function addCard(review) {
    const stars = "★".repeat(review.rating) + "☆".repeat(5 - review.rating);
    return $("<div>", { "class": "review-card" })
      .append($("<div>", { "class": "stars" }).text(stars))
      .append($("<p>").text('"' + review.message + '"'))
      .append($("<h4>").text(review.name))
      .append($("<span>").text(review.trip))
      /* No button: double-click (or double-tap) your own card to delete it */
      .addClass("user-review")
      .attr("title", "Double-click to delete your review")
      .on("dblclick", function () { deleteReview(review, $(this)); })
      .prependTo("#reviewsGrid");
  }

  /* Only reviews added through the form can be deleted, not the sample ones */
  function deleteReview(review, $card) {
    if (!window.confirm("Delete this review?")) return;
    const index = reviews.indexOf(review);
    if (index > -1) reviews.splice(index, 1);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(reviews));
    } catch (error) {
      console.warn("Review could not be deleted from the browser.", error);
    }
    $card.fadeOut(400, function () { $card.remove(); });
  }

  /* Show saved reviews again after a page refresh (newest on top) */
  reviews.forEach(addCard);

  let hideTimer;
  $("#reviewForm").on("submit", function (event) {
    event.preventDefault();

    const review = {
      name: $("#reviewName").val().trim(),
      trip: $("#reviewTrip").val().trim(),
      rating: Number($("#reviewRating").val()),
      message: $("#reviewMessage").val().trim(),
      date: new Date().toLocaleString()
    };
    if (!review.name || !review.trip || !review.rating || !review.message) return;

    reviews.push(review);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(reviews));
    } catch (error) {
      console.warn("Review could not be saved in the browser.", error);
    }

    addCard(review).hide().fadeIn(700);
    this.reset();

    clearTimeout(hideTimer);
    $("#reviewSuccess").css("display", "block");
    hideTimer = setTimeout(function () { $("#reviewSuccess").hide(); }, 5000);
  });
});
