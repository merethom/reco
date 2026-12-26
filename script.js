const template = document.querySelector("template");
const section = document.querySelector("#recommendations");
const tagFilters = document.querySelector("#tag-filters");
const sortRoot = document.querySelector("#sort");
const sortTrigger = document.querySelector("#sort-trigger");
const sortMenu = document.querySelector("#sort-menu");
const sortValue = document.querySelector("#sort-value");
const sortOptions = [...sortMenu.querySelectorAll("[role='option']")];
const statusEl = document.querySelector("#status");

let allItems = [];
let selectedTags = new Set();
let sortMode = "random";
let highlightedIndex = 0;

function shuffle(items) {
    const shuffled = [...items];
    for (let i = shuffled.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}

function youtubeId(url) {
    try {
        const parsed = new URL(url);
        const host = parsed.hostname.replace(/^www\./, "");

        if (host === "youtu.be") {
            return parsed.pathname.split("/").filter(Boolean)[0] || null;
        }

        if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
            if (parsed.searchParams.get("v")) {
                return parsed.searchParams.get("v");
            }

            const parts = parsed.pathname.split("/").filter(Boolean);
            if (parts[0] === "embed" || parts[0] === "shorts") {
                return parts[1] || null;
            }
        }
    } catch (err) {
        return null;
    }

    return null;
}

function formatLength(length) {
    if (length === undefined || length === null || length === "") {
        return "";
    }

    const hours = Number(length);
    if (Number.isNaN(hours)) {
        return "";
    }

    return `${hours}hrs`;
}

function formatType(type) {
    if (!type) {
        return "";
    }

    return type.charAt(0).toUpperCase() + type.slice(1);
}

function uniqueTags(items) {
    const tags = new Set();
    items.forEach((item) => {
        (item.tags || []).forEach((tag) => tags.add(tag));
    });
    return [...tags].sort((a, b) => a.localeCompare(b));
}

function matchesSelectedTags(item) {
    if (selectedTags.size === 0) {
        return true;
    }

    return (item.tags || []).some((tag) => selectedTags.has(tag));
}

function compareItems(a, b, sortMode) {
    if (sortMode === "title") {
        return a.name.localeCompare(b.name);
    }

    if (sortMode === "length-asc" || sortMode === "length-desc") {
        const aLength = Number(a.length);
        const bLength = Number(b.length);
        const aMissing = Number.isNaN(aLength);
        const bMissing = Number.isNaN(bLength);

        if (aMissing && bMissing) {
            return a.name.localeCompare(b.name);
        }
        if (aMissing) {
            return 1;
        }
        if (bMissing) {
            return -1;
        }

        const diff = sortMode === "length-asc" ? aLength - bLength : bLength - aLength;
        return diff || a.name.localeCompare(b.name);
    }

    return 0;
}

function visibleItems() {
    const filtered = allItems.filter(matchesSelectedTags);

    if (sortMode === "random") {
        return filtered;
    }

    return [...filtered].sort((a, b) => compareItems(a, b, sortMode));
}

function setStatus(message) {
    if (!message) {
        statusEl.hidden = true;
        statusEl.textContent = "";
        return;
    }

    statusEl.hidden = false;
    statusEl.textContent = message;
}

function renderTagFilters() {
    tagFilters.replaceChildren();

    const allButton = document.createElement("button");
    allButton.type = "button";
    allButton.textContent = "All";
    allButton.setAttribute("aria-pressed", selectedTags.size === 0 ? "true" : "false");
    allButton.addEventListener("click", () => {
        selectedTags.clear();
        render();
    });
    tagFilters.appendChild(allButton);

    uniqueTags(allItems).forEach((tag) => {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = tag;
        button.setAttribute("aria-pressed", selectedTags.has(tag) ? "true" : "false");
        button.addEventListener("click", () => {
            if (selectedTags.has(tag)) {
                selectedTags.delete(tag);
            } else {
                selectedTags.add(tag);
            }
            render();
        });
        tagFilters.appendChild(button);
    });
}

function typeIcon(type) {
    if (type === "podcast") {
        return '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="7" cy="7" r="1.4" fill="currentColor"/><path d="M4.2 4.2a4 4 0 0 0 0 5.6M9.8 4.2a4 4 0 0 1 0 5.6M2.4 2.4a6.4 6.4 0 0 0 0 9.2M11.6 2.4a6.4 6.4 0 0 1 0 9.2" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"/></svg>';
    }

    return '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="1.2" y="2.2" width="11.6" height="9.6" rx="1.2" stroke="currentColor" stroke-width="1.2"/><path d="M6 5.1v3.8L9.3 7 6 5.1Z" fill="currentColor"/></svg>';
}

function renderCard(item) {
    const clone = template.content.cloneNode(true);
    const card = clone.querySelector("details");

    clone.querySelector(".kind-icon").innerHTML = typeIcon(item.type);
    clone.querySelector(".card-title").textContent = item.name;
    clone.querySelector(".creator").textContent = item.creator || "";
    clone.querySelector(".length").textContent = formatLength(item.length);
    clone.querySelector(".description").textContent = item.description || "";

    const tagList = clone.querySelector(".tags");
    (item.tags || []).forEach((tag) => {
        const li = document.createElement("li");
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = tag;
        button.addEventListener("click", () => {
            selectedTags.clear();
            selectedTags.add(tag);
            render();
        });
        li.appendChild(button);
        tagList.appendChild(li);
    });

    const embedSlot = clone.querySelector(".embed");
    const videoId = item.type === "video" ? youtubeId(item.url) : null;
    if (videoId) {
        const iframe = document.createElement("iframe");
        iframe.src = `https://www.youtube.com/embed/${videoId}`;
        iframe.title = item.name;
        iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
        iframe.allowFullscreen = true;
        iframe.loading = "lazy";
        embedSlot.appendChild(iframe);
    }

    const link = clone.querySelector(".link");
    link.href = item.url;

    card.dataset.id = item.id;
    card.dataset.type = item.type || "";
    return clone;
}

function render() {
    renderTagFilters();

    section.querySelectorAll("details").forEach((card) => card.remove());

    const items = visibleItems();
    if (items.length === 0) {
        setStatus("No recommendations match those tags.");
        return;
    }

    setStatus("");
    items.forEach((item, index) => {
        const card = renderCard(item);
        section.appendChild(card);
        if (index === 0) {
            section.querySelector("details").open = true;
        }
    });
}

function setSortMenuOpen(isOpen) {
    sortMenu.hidden = !isOpen;
    sortTrigger.setAttribute("aria-expanded", isOpen ? "true" : "false");
    sortRoot.classList.toggle("is-open", isOpen);

    if (isOpen) {
        highlightedIndex = Math.max(
            0,
            sortOptions.findIndex((option) => option.dataset.value === sortMode)
        );
        updateSortHighlight();
        sortOptions[highlightedIndex].focus();
    }
}

function updateSortHighlight() {
    sortOptions.forEach((option, index) => {
        option.classList.toggle("is-highlighted", index === highlightedIndex);
        option.tabIndex = index === highlightedIndex ? 0 : -1;
    });
}

function chooseSort(value, label) {
    sortMode = value;
    sortValue.textContent = label;
    sortOptions.forEach((option) => {
        option.setAttribute("aria-selected", option.dataset.value === value ? "true" : "false");
    });
    setSortMenuOpen(false);
    sortTrigger.focus();
    render();
}

sortTrigger.addEventListener("click", () => {
    setSortMenuOpen(sortMenu.hidden);
});

sortOptions.forEach((option, index) => {
    option.tabIndex = -1;
    option.addEventListener("click", () => {
        chooseSort(option.dataset.value, option.textContent);
    });
    option.addEventListener("mouseenter", () => {
        highlightedIndex = index;
        updateSortHighlight();
    });
});

sortRoot.addEventListener("keydown", (event) => {
    const isOpen = !sortMenu.hidden;

    if (event.key === "Escape" && isOpen) {
        event.preventDefault();
        setSortMenuOpen(false);
        sortTrigger.focus();
        return;
    }

    if (!isOpen && (event.key === "ArrowDown" || event.key === "ArrowUp" || event.key === "Enter" || event.key === " ")) {
        if (event.target === sortTrigger) {
            event.preventDefault();
            setSortMenuOpen(true);
        }
        return;
    }

    if (!isOpen) {
        return;
    }

    if (event.key === "ArrowDown") {
        event.preventDefault();
        highlightedIndex = (highlightedIndex + 1) % sortOptions.length;
        updateSortHighlight();
        sortOptions[highlightedIndex].focus();
    }

    if (event.key === "ArrowUp") {
        event.preventDefault();
        highlightedIndex = (highlightedIndex - 1 + sortOptions.length) % sortOptions.length;
        updateSortHighlight();
        sortOptions[highlightedIndex].focus();
    }

    if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        const option = sortOptions[highlightedIndex];
        chooseSort(option.dataset.value, option.textContent);
    }
});

document.addEventListener("click", (event) => {
    if (!sortRoot.contains(event.target)) {
        setSortMenuOpen(false);
    }
});

fetch("recommendations.json")
    .then((res) => {
        if (!res.ok) {
            throw new Error(`Could not load recommendations (${res.status})`);
        }
        return res.json();
    })
    .then((data) => {
        allItems = shuffle(
            Object.entries(data).map(([id, item]) => ({
                id,
                ...item,
            }))
        );
        render();
    })
    .catch((err) => {
        console.error("Failed to load recommendations:", err);
        setStatus("Could not load recommendations. Open this page through a local server, not as a file.");
    });
