import { initLanguage } from "./language.js";

const arabicMonths = {
  January: "يناير",
  February: "فبراير",
  March: "مارس",
  April: "أبريل",
  May: "مايو",
  June: "يونيو",
  July: "يوليو",
  August: "أغسطس",
  September: "سبتمبر",
  October: "أكتوبر",
  November: "نوفمبر",
  December: "ديسمبر",
};

const khutbahList = document.getElementById("khutbah-list");
const yearButtons = document.querySelectorAll(".year-btn");

let currentlyPlaying = null;

// The main render function
function renderKhutbahs(yearData, year) {
  khutbahList.innerHTML = "";

  // Determine RTL mode once at the start
  const isRTL = document.documentElement.getAttribute("dir") === "rtl";

  for (const month in yearData) {
    const weeks = yearData[month];

    // Translate Month and Year
    const displayMonth = isRTL ? arabicMonths[month] : month;
    const displayYear = isRTL
      ? year.replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d])
      : year;

    // CREATE THE ACCORDION WRAPPER
    const accordionWrapper = document.createElement("div");
    accordionWrapper.className = "month-accordion";

    // CREATE THE CLICKABLE HEADER ROW
    const headerRow = document.createElement("div");
    headerRow.className = "month-header-row";
    headerRow.innerHTML = `
      <h2 class="month-header">${displayMonth} ${displayYear}</h2> 
      <i class="fa-solid fa-chevron-down accordion-icon"></i>
    `;
    
    // ADD CLICK EVENT TO TOGGLE
    headerRow.addEventListener("click", () => {
      accordionWrapper.classList.toggle("is-open");
    });

    // Append header to wrapper
    accordionWrapper.appendChild(headerRow);

    // CREATE THE DIVIDER LINE (HR)
    const divider = document.createElement("hr");
    divider.className = "month-divider";
    accordionWrapper.appendChild(divider);

    // CREATE THE CONTENT WRAPPER
    const accordionContent = document.createElement("div");
    accordionContent.className = "accordion-content";

    // The Grid for this month
    const monthGrid = document.createElement("div");
    monthGrid.className = "grid-container";

    // Loop through each Week
    weeks.forEach((week) => {
      const card = document.createElement("div");
      card.className = "week-card";

      // Use the correct date based on language
      const displayDate = isRTL ? week.date_ar : week.date;

      // Build the inner HTML for the week card
      card.innerHTML = `
        <div class="week-date">${displayDate}</div>
        
        <!-- KHUTBAH SECTION -->
        <div class="audio-section">
          <div class="audio-header">
            <h3 class="surah-name-ar">${week.khutbah.title_ar}</h3>
            <h3 class="surah-name-en">${week.khutbah.title}</h3>
          </div>
          <audio controls preload="metadata" src="${week.khutbah.audio_url}"></audio>
        </div>

        <hr class="inner-divider">

        <!-- SALAH SECTION -->
        <div class="audio-section">
          <div class="audio-header">
            <h3 class="surah-name-ar">${week.salah.title_ar}</h3>
            <h3 class="surah-name-en">${week.salah.title}</h3>
          </div>
          <audio controls preload="metadata" src="${week.salah.audio_url}"></audio>
        </div>
      `;

      monthGrid.appendChild(card);

      // Audio pause logic for THIS card
      const audioElements = card.querySelectorAll("audio");
      audioElements.forEach((audioEl) => {
        audioEl.addEventListener("play", () => {
          // If another audio is playing, pause it
          if (currentlyPlaying && currentlyPlaying !== audioEl) {
            currentlyPlaying.pause();
          }
          currentlyPlaying = audioEl;
        });
      });
    });

    // Append grid to content wrapper
    accordionContent.appendChild(monthGrid);
    
    // Append content wrapper to accordion wrapper
    accordionWrapper.appendChild(accordionContent);

    if (month === "January") {
      accordionWrapper.classList.add("is-open");
    }

    // Append the whole accordion to the page
    khutbahList.appendChild(accordionWrapper);
  }
}

// Fetch the JSON and set up the page
async function loadKhutbahData() {
  try {
    const response = await fetch("../data/jumuah.json");
    const data = await response.json();

    // Load 2026 by default
    renderKhutbahs(data["2026"], "2026");

    // Handle the year tab clicks
    yearButtons.forEach((button) => {
      button.addEventListener("click", (e) => {
        const selectedYear = e.target.getAttribute("data-year");

        // Toggle active classes
        yearButtons.forEach((btn) => btn.classList.remove("active"));
        e.target.classList.add("active");

        // Stop audio when switching years
        if (currentlyPlaying) {
          currentlyPlaying.pause();
          currentlyPlaying = null;
        }

        // Render the new year's data
        renderKhutbahs(data[selectedYear], selectedYear);
      });
    });
  } catch (error) {
    console.error("Failed to load Khutbah data:", error);
    khutbahList.innerHTML = "<p>Error loading recordings.</p>";
  }
}

loadKhutbahData();
initLanguage();

document.addEventListener("languageChanged", () => {
  // Find which year tab is currently active
  const activeTab = document.querySelector(".year-btn.active");
  const currentYear = activeTab ? activeTab.getAttribute("data-year") : "2026";

  // Re-fetch or re-render (we need the data again)
  fetch("../data/jumuah.json")
  .then((res) => res.json())
  .then((data) => {
    renderKhutbahs(data[currentYear], currentYear);
  });
});