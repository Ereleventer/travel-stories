(function () {
    const manifest = window.TRIP_MANIFEST || [];
  
    const homeView = document.getElementById("homeView");
    const storyView = document.getElementById("storyView");
    const storiesGrid = document.getElementById("storiesGrid");
    const countriesNav = document.getElementById("countriesNav");
    const chapterMenuGroup = document.getElementById("chapterMenuGroup");
    const navHomeBtn = document.getElementById("navHomeBtn");
    const storyHero = document.getElementById("storyHero");
    const storyContent = document.getElementById("storyContent");
    const tocList = document.getElementById("tocList");
    const storySearch = document.getElementById("storySearch");
    const mobileTitle = document.getElementById("mobileTitle");
  
    const sideMenu = document.getElementById("sideMenu");
    const drawerBackdrop = document.getElementById("drawerBackdrop");
    const scrollProgress = document.getElementById("scrollProgress");
  
    let stories = [];
    let activeStory = null;
    let observer = null;
  
    function setDrawer(open) {
      sideMenu.classList.toggle("open", open);
      drawerBackdrop.classList.toggle("hidden", !open);
    }
  
    function loadScripts(list) {
      return Promise.all(
        list.map(
          (entry) =>
            new Promise((resolve) => {
              const s = document.createElement("script");
              s.src = entry.path;
              s.onload = resolve;
              s.onerror = resolve;
              document.head.appendChild(s);
            })
        )
      );
    }
  
    function observeReveals() {
      if (observer) observer.disconnect();
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.08 }
      );
  
      document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));
    }
  
    function renderNav() {
      countriesNav.innerHTML = stories
        .map(
          (s) => `
          <button class="trip-pill" data-id="${s.id}">
            <span>${s.flag}</span>
            <span>${s.country} ${s.year}</span>
          </button>`
        )
        .join("");
  
      countriesNav.querySelectorAll(".trip-pill").forEach((btn) => {
        btn.addEventListener("click", () => {
          openStory(btn.dataset.id);
          setDrawer(false);
        });
      });
    }
  
    function renderHome() {
      activeStory = null;
      homeView.classList.remove("hidden");
      storyView.classList.add("hidden");
      chapterMenuGroup.classList.add("hidden");
      navHomeBtn.classList.add("active");
      mobileTitle.textContent = "סיפורי דרך";
  
      countriesNav.querySelectorAll(".trip-pill").forEach((b) => b.classList.remove("active"));
  
      storiesGrid.innerHTML = stories
        .map(
          (s, i) => `
          <div class="story-card reveal" style="transition-delay:${i * 70}ms" data-id="${s.id}">
            <div class="card-flag">${s.flag}</div>
            <div class="card-meta">${s.country} · ${s.dates} · ${s.year}</div>
            <h2 class="card-title">סיפור דרך — ${s.country}</h2>
            <p class="card-excerpt">${s.excerpt}</p>
          </div>`
        )
        .join("");
  
      storiesGrid.querySelectorAll(".story-card").forEach((card) => {
        card.addEventListener("click", () => openStory(card.dataset.id));
      });
  
      observeReveals();
    }
  
    function escapeRegex(str) {
      return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }
  
    function highlight(text, query) {
      if (!query) return text;
      return text.replace(new RegExp(`(${escapeRegex(query)})`, "gi"), "<mark>$1</mark>");
    }
  
    function trackActiveChapter() {
      const links = [...tocList.querySelectorAll("a")];
      const sections = links
        .map((a) => document.getElementById(a.getAttribute("href").slice(1)))
        .filter(Boolean);
  
      const onScroll = () => {
        const doc = document.documentElement;
        const max = doc.scrollHeight - doc.clientHeight;
        scrollProgress.style.width = `${max > 0 ? (doc.scrollTop / max) * 100 : 0}%`;
  
        let currentId = sections[0]?.id;
        for (const sec of sections) {
          if (sec.getBoundingClientRect().top <= 160) currentId = sec.id;
        }
        links.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === `#${currentId}`));
      };
  
      window.onscroll = onScroll;
      onScroll();
    }
  
    function openStory(id) {
      const story = stories.find((s) => s.id === id);
      if (!story) return;
  
      activeStory = story;
      storySearch.value = "";
      homeView.classList.add("hidden");
      storyView.classList.remove("hidden");
      chapterMenuGroup.classList.remove("hidden");
      navHomeBtn.classList.remove("active");
      mobileTitle.textContent = `${story.flag} ${story.country}`;
  
      countriesNav.querySelectorAll(".trip-pill").forEach((b) => {
        b.classList.toggle("active", b.dataset.id === id);
      });
  
      storyHero.innerHTML = `
      <div class="story-hero-top">
        <span class="badge">${story.flag} ${story.dates} · ${story.year}</span>
        <button type="button" class="back-story-btn" id="heroBackBtn">← חזרה לכל המדינות</button>
      </div>
      <h1>סיפור דרך — ${story.country}</h1>
      <p class="lead">${story.excerpt}</p>
    `;

    document.getElementById("heroBackBtn")?.addEventListener("click", () => {
      renderHome();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

  
      renderStorySections("");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  
    function renderStorySections(query) {
      if (!activeStory) return;
      const q = query.trim();
  
      const filtered = activeStory.sections.filter((sec) =>
        !q ? true : JSON.stringify(sec).toLowerCase().includes(q.toLowerCase())
      );
  
      tocList.innerHTML = filtered
        .map((sec) => `<li><a href="#sec-${sec.id}">${sec.title}</a></li>`)
        .join("");
  
      tocList.querySelectorAll("a").forEach((a) => {
        a.addEventListener("click", () => setDrawer(false));
      });
  
      storyContent.innerHTML = filtered.length
        ? filtered
            .map(
              (sec, i) => `
              <section class="story-section reveal" style="transition-delay:${Math.min(i * 45, 240)}ms" id="sec-${sec.id}">
                <h2>${highlight(sec.title, q)}</h2>
                <p class="section-summary">${highlight(sec.summary || "", q)}</p>
                ${sec.blocks
                  .map(
                    (block) => `
                    <div class="sub-block">
                      <h3>${highlight(block.heading, q)}</h3>
                      <ul class="styled-list">
                        ${block.items
                          .map(([label, text]) => `<li><strong>${highlight(label, q)}:</strong> ${highlight(text, q)}</li>`)
                          .join("")}
                      </ul>
                    </div>`
                  )
                  .join("")}
              </section>`
            )
            .join("")
        : `<div class="story-section"><p>לא נמצאו תוצאות עבור "${q}".</p></div>`;
  
      observeReveals();
      trackActiveChapter();
    }
  
    storySearch.addEventListener("input", (e) => renderStorySections(e.target.value));
    navHomeBtn.addEventListener("click", () => {
      renderHome();
      setDrawer(false);
    });
    document.getElementById("brandLink").addEventListener("click", (e) => {
      e.preventDefault();
      renderHome();
      setDrawer(false);
    });
    document.getElementById("openDrawerBtn").addEventListener("click", () => setDrawer(true));
    document.getElementById("closeDrawerBtn").addEventListener("click", () => setDrawer(false));
    drawerBackdrop.addEventListener("click", () => setDrawer(false));
  
    const goTop = () => window.scrollTo({ top: 0, behavior: "smooth" });
    document.getElementById("scrollTopBtn").addEventListener("click", goTop);
    document.getElementById("mobileTopBtn").addEventListener("click", goTop);
  
    loadScripts(manifest).then(() => {
      const map = window.TRAVEL_STORIES_MAP || {};
      stories = manifest.map((m) => map[m.id]).filter(Boolean);
      renderNav();
      renderHome();
    });
  })();
  