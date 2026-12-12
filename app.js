(() => {
  "use strict";
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const state = { profile: null, projects: [], services: [], skills: [], journey: [], trainings: [], category: "Tous", query: "", visible: new Set() };
  const storageKey = "portfolio-elmi-visible-projects-v1";
  let lastFocusedElement = null;
  const projectLogos = { kollecta: "assets/kollecta-mark.svg", "ma-famille": "assets/ma-famille-logo.svg" };
  const icons = { Finance:"▥", Lecture:"▣", Industrie:"⚙", Éducation:"✦", Commerce:"◇", Laboratoire:"⌕", Santé:"✚", Fintech:"◈", Impact:"♻", Construction:"⌂", Data:"⌗", Innovation:"✧" };

  async function loadXML(path) {
    const response = await fetch(path, { cache: "no-store" });
    if (!response.ok) throw new Error("Impossible de charger " + path + " (" + response.status + ")");
    const source = await response.text();
    const documentXML = new DOMParser().parseFromString(source, "application/xml");
    if (documentXML.querySelector("parsererror")) throw new Error("XML invalide : " + path);
    return documentXML;
  }
  const xmlText = (root, selector) => root.querySelector(selector)?.textContent.trim() || "";
  const xmlItems = (root, selector) => [...root.querySelectorAll(selector)].map(item => item.textContent.trim());
  function parseProfile(xml) {
    const root = xml.documentElement;
    return {
      name: xmlText(root, "name"), shortName: xmlText(root, "shortName"),
      headline: xmlText(root, "headline"), intro: xmlText(root, "intro"),
      location: xmlText(root, "location"), email: xmlText(root, "email"),
      approach: xmlText(root, "approach"), highlights: xmlItems(root, "highlights > item"),
      socials: [...root.querySelectorAll("socials > social")].map(s => ({
        label: xmlText(s, "label"), url: xmlText(s, "url")
      }))
    };
  }
  function parseProjects(xml) {
    return [...xml.querySelectorAll("projects > project")].map(p => ({
      id: p.getAttribute("id") || "", name: xmlText(p, "name"),
      category: xmlText(p, "category"), status: xmlText(p, "status"),
      description: xmlText(p, "description"), lead: xmlText(p, "lead"),
      problem: xmlText(p, "problem"), features: xmlItems(p, "features > item"),
      tech: xmlItems(p, "technologies > item"), business: xmlText(p, "businessModel"),
      next: xmlText(p, "nextSteps"), tags: xmlItems(p, "tags > item"), media: xmlItems(p, "media > item"), demoUrl: xmlText(p, "demoUrl")
    }));
  }
  function parseServices(xml) {
    return [...xml.querySelectorAll("services > service")].map(item => ({
      id: item.getAttribute("id") || "", icon: xmlText(item, "icon"),
      name: xmlText(item, "name"), tagline: xmlText(item, "tagline"),
      description: xmlText(item, "description"),
      deliverables: xmlItems(item, "deliverables > item"),
      price: xmlText(item, "price"), cta: xmlText(item, "cta")
    }));
  }
  function renderServices() {
    const root = $("#services-grid");
    if (!root) return;
    root.replaceChildren();
    state.services.forEach(service => {
      const card = node("article", "service-card");
      card.append(node("div", "service-icon", service.icon || "✦"));
      card.append(node("h3", "", service.name));
      card.append(node("p", "service-tagline", service.tagline));
      card.append(node("p", "service-description", service.description));
      const list = node("ul", "service-deliverables");
      (service.deliverables || []).forEach(item => list.append(node("li", "", item)));
      card.append(list);
      const bottom = node("div", "service-bottom");
      bottom.append(node("span", "service-price", service.price || "Sur devis"));
      const link = node("a", "service-cta", service.cta || "Discuter ↗");
      link.href = "#contact"; bottom.append(link); card.append(bottom); root.append(card);
    });
  }
  function parseSkills(xml) {
    return [...xml.querySelectorAll("skill-groups > group")].map(group => ({
      group: xmlText(group, "name"), items: xmlItems(group, "items > item")
    }));
  }
  function parseTrainings(xml) {
    return [...xml.querySelectorAll("formations > formation")].map(item => ({
      id: item.getAttribute("id") || "",
      name: xmlText(item, "name"),
      type: xmlText(item, "type"),
      status: xmlText(item, "status"),
      period: xmlText(item, "period"),
      description: xmlText(item, "description")
    }));
  }
  function parseJourney(xml) {
    return [...xml.querySelectorAll("journey > step")].map(step => ({
      title: xmlText(step, "title"), date: xmlText(step, "date"),
      description: xmlText(step, "description")
    }));
  }
  const node = (tag, className, text) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  };
  function safeSavedSelection() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
      if (Array.isArray(saved)) {
        state.visible = new Set(saved);
        return;
      }
    } catch (_) { /* Utilise la sélection par défaut */ }
    state.visible = new Set(state.projects.map(p => p.id));
  }
  function iconFor(project) {
    const cat = String(project.category || "").split(/[·–-]/)[0].trim();
    return icons[cat] || "✦";
  }
  function categoryName(project) {
    return String(project.category || "Autres").split(/[·–-]/)[0].trim();
  }
  function renderProfile() {
    const p = state.profile || {};
    $("#hero-headline").textContent = p.headline || "Concepteur de solutions numériques & IA";
    $("#hero-intro").textContent = p.intro || "";
    $("#profile-approach").textContent = p.approach || "";
    const highlights = $("#profile-highlights");
    highlights.replaceChildren();
    (p.highlights || []).forEach(item => {
      const row = node("div", "highlight-item");
      row.append(node("b", "", "✓"), node("span", "", item));
      highlights.append(row);
    });
    const emailLink = $("#email-link");
    if (p.email) {
      emailLink.href = "mailto:" + p.email;
      emailLink.textContent = "Écrire un message ↗";
    } else {
      emailLink.href = "#investors";
      emailLink.textContent = "Utiliser le formulaire de contact ↗";
    }
    const socials = $("#social-links");
    socials.replaceChildren();
    (p.socials || []).forEach(s => {
      const a = node("a", "", s.label + " ↗");
      a.href = s.url; a.target = "_blank"; a.rel = "noopener noreferrer";
      socials.append(a);
    });
    document.title = (p.name || "Portfolio") + " — Product Builder No-Code & IA";
  }
  function renderSkills() {
    const grid = $("#skills-grid");
    grid.replaceChildren();
    state.skills.forEach(group => {
      const card = node("article", "skill-group");
      card.append(node("h3", "", group.group));
      const tags = node("div", "skill-tags");
      (group.items || []).forEach(item => tags.append(node("span", "", item)));
      card.append(tags); grid.append(card);
    });
  }
  function buildFilters() {
    const root = $("#category-filters");
    root.replaceChildren();
    const categories = ["Tous", ...new Set(state.projects.map(categoryName))];
    categories.forEach(category => {
      const button = node("button", "filter-chip", category);
      button.type = "button";
      button.setAttribute("aria-pressed", String(state.category === category));
      button.addEventListener("click", () => {
        state.category = category;
        $$(".filter-chip", root).forEach(b => b.setAttribute("aria-pressed", String(b.textContent === category)));
        renderProjects();
      });
      root.append(button);
    });
  }
  function renderPicker() {
    const root = $("#project-picker");
    root.replaceChildren();
    state.projects.forEach(project => {
      const label = node("label", "project-option");
      const input = document.createElement("input");
      input.type = "checkbox"; input.checked = state.visible.has(project.id);
      input.addEventListener("change", () => {
        if (input.checked) state.visible.add(project.id); else state.visible.delete(project.id);
        persistSelection(); renderProjects(); updateSelectionCount();
      });
      label.append(input, node("span", "", project.name)); root.append(label);
    });
    updateSelectionCount();
  }
  function updateSelectionCount() {
    $("#selection-count").textContent = state.visible.size + " / " + state.projects.length + " projets sélectionnés";
  }
  function persistSelection() {
    try { localStorage.setItem(storageKey, JSON.stringify([...state.visible])); } catch (_) { /* Stockage facultatif */ }
  }
  function renderProjects() {
    const grid = $("#project-grid");
    grid.replaceChildren();
    const query = state.query.trim().toLocaleLowerCase("fr");
    const matches = state.projects.filter(p => {
      const searchable = [p.name, p.category, p.status, p.description, p.lead, p.problem, p.business, p.next, ...(p.features || []), ...(p.tech || []), ...(p.tags || [])].join(" ").toLocaleLowerCase("fr");
      return state.visible.has(p.id) && (state.category === "Tous" || categoryName(p) === state.category) && (!query || searchable.includes(query));
    });
    matches.forEach(project => grid.append(createProjectCard(project)));
    $("#no-projects").hidden = matches.length > 0;
  }
  function createProjectCard(project) {
    const card = node("article", "project-card");
    const top = node("div", "card-topline");
    const logoPath = projectLogos[project.id];
    if (logoPath) {
      const logo = document.createElement("img");
      logo.className = "project-icon project-logo";
      logo.src = logoPath; logo.alt = "Logo " + project.name;
      logo.width = 42; logo.height = 42; logo.loading = "lazy";
      top.append(logo);
    } else top.append(node("div", "project-icon", iconFor(project)));
    top.append(node("span", "project-category", project.category || "Projet"));
    const title = node("h3", "", project.name);
    const desc = node("p", "", project.description || project.lead || "");
    const tags = node("div", "card-tags");
    (project.tags || []).forEach(tag => tags.append(node("span", "", tag)));
    const bottom = node("div", "card-bottom");
    bottom.append(node("span", "status-text", project.status || "Projet"));
    const button = node("button", "details-button", "Découvrir ↗");
    button.type = "button"; button.addEventListener("click", () => openProject(project));
    bottom.append(button);
    card.append(top, title, desc, tags, bottom);
    return card;
  }
  function detailBlock(title, value) {
    const block = node("section", "modal-block");
    block.append(node("h3", "", title));
    if (Array.isArray(value)) {
      const list = document.createElement("ul");
      value.forEach(item => list.append(node("li", "", item)));
      block.append(list);
    } else block.append(node("p", "", value || "À préciser."));
    return block;
  }
  function openProject(project) {
    $("#modal-status").textContent = project.status || "Projet";
    $("#modal-category").textContent = project.category || "";
    $("#modal-title").textContent = project.name;
    $("#modal-lead").textContent = project.lead || project.description || "";
    const tags = $("#modal-tags"); tags.replaceChildren();
    (project.tags || []).forEach(tag => tags.append(node("span", "", tag)));
    const details = $("#modal-details"); details.replaceChildren();
    details.append(
      detailBlock("Le besoin", project.problem),
      detailBlock("Fonctionnalités", project.features),
      detailBlock("Architecture & technologies", project.tech),
      detailBlock("Modèle économique", project.business),
      detailBlock("Prochaines étapes", project.next)
    );
    if (project.media?.length) {
      const gallery = node("section", "project-media");
      gallery.setAttribute("aria-label", "Maquettes et aperçu du projet");
      project.media.forEach((src, index) => {
        const image = document.createElement("img");
        image.src = src; image.alt = "Maquette " + project.name + " — aperçu " + (index + 1);
        image.loading = "lazy"; gallery.append(image);
      });
      details.append(gallery);
    }
    if (project.demoUrl) {
      const demoLink = document.createElement("a");
      demoLink.className = "project-demo-link";
      demoLink.href = project.demoUrl;
      demoLink.target = "_blank";
      demoLink.rel = "noopener noreferrer";
      demoLink.textContent = "Ouvrir l’aperçu Google AI Studio ↗";
      details.append(demoLink);
    }
    lastFocusedElement = document.activeElement;
    $("#project-modal").hidden = false;
    document.body.classList.add("modal-open");
    $("#modal-close").focus();
  }
  function closeProject() {
    $("#project-modal").hidden = true;
    document.body.classList.remove("modal-open");
    if (lastFocusedElement && typeof lastFocusedElement.focus === "function") lastFocusedElement.focus({ preventScroll: true });
    lastFocusedElement = null;
  }
  function renderJourney() {
    const root = $("#journey-list"); root.replaceChildren();
    state.journey.forEach((entry, i) => {
      const item = node("article", "journey-item");
      item.append(node("span", "journey-index", "ÉTAPE " + String(i + 1).padStart(2, "0")));
      item.append(node("h3", "", entry.title));
      item.append(node("div", "journey-date", entry.date));
      item.append(node("p", "", entry.description));
      root.append(item);
    });
  }
  function renderTrainings() {
    const root = $("#training-list");
    root.replaceChildren();
    state.trainings.forEach(training => {
      const card = node("article", "training-card");
      const top = node("div", "training-card-top");
      top.append(node("span", "training-icon", "✦"), node("span", "training-status", training.status || "Formation"));
      card.append(top);
      card.append(node("h3", "", training.name));
      if (training.type) card.append(node("div", "training-type", training.type));
      if (training.period) card.append(node("div", "training-period", training.period));
      card.append(node("p", "", training.description));
      root.append(card);
    });
  }
  function populateInvestorProjects() {
    const select = $("#investor-project");
    state.projects.forEach(project => {
      const option = document.createElement("option");
      option.value = project.name; option.textContent = project.name; select.append(option);
    });
  }
  function bindInteractions() {
    $("#project-search").addEventListener("input", event => {
      state.query = event.target.value; renderProjects();
    });
    $("#toggle-customizer").addEventListener("click", () => {
      const panel = $("#customizer-content"), open = panel.hidden;
      panel.hidden = !open;
      $("#toggle-customizer").setAttribute("aria-expanded", String(open));
      $("#toggle-customizer").innerHTML = open ? "Masquer la sélection <span>−</span>" : "Gérer ma sélection <span>＋</span>";
    });
    $("#select-all").addEventListener("click", () => {
      state.visible = new Set(state.projects.map(p => p.id)); persistSelection(); renderPicker(); renderProjects();
    });
    $("#reset-selection").addEventListener("click", () => {
      state.visible = new Set(state.projects.map(p => p.id)); persistSelection(); renderPicker(); renderProjects();
      state.category = "Tous"; buildFilters();
    });
    $("#modal-close").addEventListener("click", closeProject);
    $("#project-modal").addEventListener("click", event => { if (event.target === $("#project-modal")) closeProject(); });
    document.addEventListener("keydown", event => {
      const modal = $("#project-modal");
      if (modal.hidden) return;
      if (event.key === "Escape") { closeProject(); return; }
      if (event.key !== "Tab") return;
      const focusable = $("button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])", modal).filter(el => el.getClientRects().length > 0);
      if (!focusable.length) { event.preventDefault(); return; }
      const first = focusable[0], last = focusable[focusable.length-1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    });
    $("#mobile-menu").addEventListener("click", () => {
      const menu = $("#mobile-nav"), open = menu.classList.toggle("open");
      $("#mobile-menu").setAttribute("aria-expanded", String(open));
      $("#mobile-menu").textContent = open ? "×" : "☰";
    });
    $$("#mobile-nav a").forEach(a => a.addEventListener("click", () => {
      $("#mobile-nav").classList.remove("open"); $("#mobile-menu").setAttribute("aria-expanded", "false"); $("#mobile-menu").textContent = "☰";
    }));
    $("#investor-form").addEventListener("submit", async event => {
      event.preventDefault();
      const formEl = event.currentTarget, submit = formEl.querySelector('button[type="submit"]'), result = $("#investor-result"), form = new FormData(formEl);
      const typeMap = { "Partenariat":"partenariat", "Investissement":"investissement", "Collaboration":"collaboration", "Accompagnement":"collaboration" };
      const message = String(form.get("message") || "").trim() || "Je souhaite être recontacté pour échanger sur cette demande.";
      const payload = { name:form.get("name"), email:form.get("email"), request_type:typeMap[form.get("interest")]||"autre", project_slug:String(form.get("project")||"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,""), budget_range:form.get("amount"), timeline:form.get("timing"), message, consent:form.get("consent")==="on", website:form.get("website")||"" };
      submit.disabled=true; submit.textContent="Envoi en cours…"; result.textContent="";
      try {
        const response=await fetch("https://zmsbdetlnjrpwvbyajcw.supabase.co/functions/v1/submit-lead",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
        const data=await response.json().catch(()=>({}));
        if(!response.ok||!data.ok) throw new Error(data.error||"Envoi impossible.");
        result.textContent="Merci ! Votre demande a bien été enregistrée. Je reviendrai vers vous."; formEl.reset();
      } catch(error) {
        result.textContent="L’envoi a échoué : "+(error.message||"erreur réseau")+". Vous pouvez écrire directement à "+(state.profile.email||"l’adresse de contact du portfolio")+".";
      } finally { submit.disabled=false; submit.innerHTML="Envoyer ma demande <b>↗</b>"; }
    });;
  }
  async function init() {
    const sources = [
      { path: "data/profile.xml", apply: x => { state.profile = parseProfile(x); } },
      { path: "data/projects.xml", apply: x => { state.projects = parseProjects(x); } },
      { path: "data/services.xml", apply: x => { state.services = parseServices(x); } },
      { path: "data/skills.xml", apply: x => { state.skills = parseSkills(x); } },
      { path: "data/journey.xml", apply: x => { state.journey = parseJourney(x); } },
      { path: "data/formations.xml", apply: x => { state.trainings = parseTrainings(x); } }
    ];
    const failed = [];
    await Promise.all(sources.map(async source => {
      try { source.apply(await loadXML(source.path)); }
      catch (error) { failed.push(source.path); console.error("Chargement partiel du portfolio :", error); }
    }));
    safeSavedSelection();
    renderProfile(); renderServices(); renderSkills(); renderJourney(); renderTrainings();
    buildFilters(); renderPicker(); renderProjects(); populateInvestorProjects(); bindInteractions();
    if (!state.projects.length) {
      $("#no-projects").textContent = failed.includes("data/projects.xml") ? "Les projets sont temporairement indisponibles. Réessaie dans quelques instants." : "Aucun projet n’est disponible pour le moment.";
      $("#no-projects").hidden = false;
    }
    if (failed.length) console.warn("Certaines données n’ont pas pu être chargées :", failed.join(", "));
    $("#year").textContent = new Date().getFullYear();
  }
  init();
})();