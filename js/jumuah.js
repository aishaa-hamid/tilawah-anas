import { initLanguage } from "./language.js";
import { saveAudioTime, getAudioTime, clearAudioTime } from "./storage.js";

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

function renderKhutbahs(yearData, year) {
  khutbahList.innerHTML = "";
  const isRTL = document.documentElement.getAttribute("dir") === "rtl";

  for (const month in yearData) {
    const weeks = yearData[month];
    const displayMonth = isRTL ? arabicMonths[month] : month;
    const displayYear = isRTL
      ? year.replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d])
      : year;

    const accordionWrapper = document.createElement("div");
    accordionWrapper.className = "month-accordion";

    const headerRow = document.createElement("div");
    headerRow.className = "month-header-row";
    headerRow.innerHTML = `
      <h2 class="month-header">${displayMonth} ${displayYear}</h2> 
      <i class="fa-solid fa-chevron-down accordion-icon"></i>
    `;

    headerRow.addEventListener("click", () => {
      accordionWrapper.classList.toggle("is-open");
    });

    accordionWrapper.appendChild(headerRow);

    const divider = document.createElement("hr");
    divider.className = "month-divider";
    accordionWrapper.appendChild(divider);

    const accordionContent = document.createElement("div");
    accordionContent.className = "accordion-content";

    const monthGrid = document.createElement("div");
    monthGrid.className = "grid-container";

    weeks.forEach((week) => {
      const card = document.createElement("div");
      card.className = "week-card";

      const displayDate = isRTL ? week.date_ar : week.date;

      card.innerHTML = `
        <div class="week-date">${displayDate}</div>
        
        <div class="audio-section">
          <div class="audio-header">
            <h3 class="surah-name-ar">${week.khutbah.title_ar}</h3>
            <h3 class="surah-name-en">${week.khutbah.title}</h3>
          </div>
          <audio controls preload="metadata" src="${week.khutbah.audio_url}"></audio>
        </div>

        <hr class="inner-divider">

        <div class="audio-section">
          <div class="audio-header">
            <h3 class="surah-name-ar">${week.salah.title_ar}</h3>
            <h3 class="surah-name-en">${week.salah.title}</h3>
          </div>
          <audio controls preload="metadata" src="${week.salah.audio_url}"></audio>
        </div>
      `;

      monthGrid.appendChild(card);

      // ADD STORAGE LOGIC TO BOTH AUDIO PLAYERS
      const audioElements = card.querySelectorAll("audio");
      audioElements.forEach((audioEl) => {
        // Create a unique key based on the audio URL
        const storageKey = `jumuah-${audioEl.src}`;

        // RESTORE: Jump to the saved time when the metadata loads
        audioEl.addEventListener("loadedmetadata", () => {
          const savedTime = getAudioTime(storageKey);
          if (savedTime > 0) {
            audioEl.currentTime = savedTime;
          }
        });

        // SAVE: Update the saved time every second
        audioEl.addEventListener("timeupdate", () => {
          saveAudioTime(storageKey, audioEl.currentTime);
        });

        // CLEAR: Remove the saved time if the audio finishes
        audioEl.addEventListener("ended", () => {
          clearAudioTime(storageKey);
        });

        // Pause other audios
        audioEl.addEventListener("play", () => {
          if (currentlyPlaying && currentlyPlaying !== audioEl) {
            currentlyPlaying.pause();
          }
          currentlyPlaying = audioEl;
        });
      });
    });

    accordionContent.appendChild(monthGrid);
    accordionWrapper.appendChild(accordionContent);

    if (month === "January") {
      accordionWrapper.classList.add("is-open");
    }

    khutbahList.appendChild(accordionWrapper);
  }
}

async function loadKhutbahData() {
  try {
    const response = await fetch("../data/jumuah.json");
    const data = await response.json();

    renderKhutbahs(data["2026"], "2026");

    yearButtons.forEach((button) => {
      button.addEventListener("click", (e) => {
        const selectedYear = e.target.getAttribute("data-year");
        yearButtons.forEach((btn) => btn.classList.remove("active"));
        e.target.classList.add("active");

        if (currentlyPlaying) {
          currentlyPlaying.pause();
          currentlyPlaying = null;
        }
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
  const activeTab = document.querySelector(".year-btn.active");
  const currentYear = activeTab ? activeTab.getAttribute("data-year") : "2026";

  fetch("../data/jumuah.json")
  .then((res) => res.json())
  .then((data) => {
    renderKhutbahs(data[currentYear], currentYear);
  });
});
