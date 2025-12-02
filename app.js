// Global variables
let allSurahs = []
const lastAyahs = {}
let currentView = "table"
let currentFilter = "all"
let currentPage = 1
const itemsPerPage = 10

// Audio state
let surahAudioPlayer = null
let ayatAudioPlayer = null
let currentSurahNumber = null
let currentQari = "ar.alafasy"
let isSurahPlaying = false
let isAyatPlaying = false
let surahRepeatMode = 0 // 0: off, 1: once, 2: infinite
const ayatRepeatMode = {} // per ayat
let currentPlayingAyat = null
let showTranslationEnabled = true

// Juz audio state
let juzAudioPlayer = null
let currentJuzNumber = null
let currentJuzSurahIndex = 0
let isJuzPlaying = false

// Data variables
// const surahData = [
//   // Example surah data
//   { number: 1, name: "Al-Fatiha", latin: "The Opening", ayahs: 7, type: "Makkiyyah", juz: [1] },
//   // Add more surah data as needed
// ]

// const qariConfig = {
//   "ar.alafasy": { name: "Abdurrahman Al-Afasy", ayahEdition: "quran-alafasy", surahEdition: "surah-alafasy" },
//   // Add more qari configurations as needed
// }

// const juzMapping = {
//   1: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
//   // Add mappings for other juz as needed
// }

// const sajdahAyahs = [
//   { surah: 1, ayah: 1, surahArabic: "الفاتحة", surahName: "Al-Fatiha" },
//   // Add more sajdah ayahs as needed
// ]

// Initialize
document.addEventListener("DOMContentLoaded", () => {
  allSurahs = surahData
  surahAudioPlayer = new Audio()
  ayatAudioPlayer = new Audio()
  juzAudioPlayer = new Audio()

  setupAudioEvents()
  renderTable()
  document.getElementById("loading").classList.add("hidden")
})

function setupAudioEvents() {
  // Surah audio events
  surahAudioPlayer.addEventListener("timeupdate", updateSurahProgress)
  surahAudioPlayer.addEventListener("ended", handleSurahEnded)
  surahAudioPlayer.addEventListener("loadedmetadata", updateTotalTime)
  surahAudioPlayer.addEventListener("error", handleAudioError)

  // Ayat audio events
  ayatAudioPlayer.addEventListener("ended", handleAyatEnded)
  ayatAudioPlayer.addEventListener("error", handleAudioError)

  // Juz audio events
  juzAudioPlayer.addEventListener("ended", handleJuzSurahEnded)
  juzAudioPlayer.addEventListener("error", handleAudioError)
}

function handleAudioError(e) {
  console.error("Audio error:", e)
  // Try alternative audio source or show error message
}

// Calculate global ayah number
function getAyatGlobalNumber(surahNumber, ayahNumber) {
  let total = 0
  for (let i = 0; i < surahNumber - 1; i++) {
    total += surahData[i].ayahs
  }
  return total + ayahNumber
}

// Render main table
function renderTable() {
  const tbody = document.getElementById("surahTableBody")
  tbody.innerHTML = ""

  let filteredSurahs = filterSurahData()
  const searchTerm = document.getElementById("searchInput").value.toLowerCase()

  if (searchTerm) {
    filteredSurahs = filteredSurahs.filter(
      (s) =>
        s.latin.toLowerCase().includes(searchTerm) ||
        s.name.includes(searchTerm) ||
        s.arti.toLowerCase().includes(searchTerm) ||
        s.number.toString() === searchTerm,
    )
  }

  const totalPages = Math.ceil(filteredSurahs.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const currentSurahs = filteredSurahs.slice(startIndex, endIndex)

  currentSurahs.forEach((surah) => {
    const tr = document.createElement("tr")
    tr.onclick = () => showSurahDetail(surah.number)
    tr.style.cursor = "pointer"

    const juzDisplay = surah.juz.length > 1 ? `${surah.juz[0]}-${surah.juz[surah.juz.length - 1]}` : surah.juz[0]

    tr.innerHTML = `
            <td data-label="No">${surah.number}</td>
            <td data-label="Nama Surat">
                <div class="surah-name">
                    <span class="surah-arabic">${surah.name}</span>
                    <span class="surah-latin">${surah.latin}</span>
                </div>
            </td>
            <td data-label="Juz"><span class="badge badge-juz">${juzDisplay}</span></td>
            <td data-label="Jumlah Ayat">${surah.ayahs} ayat</td>
            <td data-label="Arti">${surah.arti}</td>
            <td data-label="Jenis">
                <span class="badge ${surah.type === "Makkiyyah" ? "badge-makki" : "badge-madani"}">
                    ${surah.type}
                </span>
            </td>
            <td data-label="Ayat Terakhir">
                <div class="ayat-terakhir-container">
                    <span class="ayat-terakhir" id="lastAyah-${surah.number}">Memuat...</span>
                    <button class="play-ayat-btn" onclick="event.stopPropagation(); playLastAyah(${surah.number}, ${surah.ayahs})" title="Putar Ayat Terakhir">
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="16" height="16">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"></path>
                        </svg>
                    </button>
                </div>
            </td>
        `
    tbody.appendChild(tr)

    // Load last ayah
    loadLastAyah(surah.number, surah.ayahs)
  })

  renderPagination(totalPages)
}

async function loadLastAyah(surahNumber, totalAyahs) {
  const element = document.getElementById(`lastAyah-${surahNumber}`)
  if (!element) return

  if (lastAyahs[surahNumber]) {
    element.textContent = lastAyahs[surahNumber]
    return
  }

  try {
    const response = await fetch(`https://api.alquran.cloud/v1/ayah/${surahNumber}:${totalAyahs}`)
    const data = await response.json()

    if (data.code === 200 && data.data) {
      lastAyahs[surahNumber] = data.data.text
      element.textContent = data.data.text
    } else {
      element.textContent = "Tidak tersedia"
    }
  } catch (error) {
    element.textContent = "Tidak tersedia"
  }
}

function playLastAyah(surahNumber, totalAyahs) {
  const globalNumber = getAyatGlobalNumber(surahNumber, totalAyahs)
  const qari = qariConfig[currentQari]
  const audioUrl = `https://cdn.islamic.network/quran/audio/128/${qari.ayahEdition}/${globalNumber}.mp3`

  ayatAudioPlayer.src = audioUrl
  ayatAudioPlayer.play()
}

function filterSurahData() {
  if (currentFilter === "all") return allSurahs
  return allSurahs.filter((s) => s.type.toLowerCase() === currentFilter)
}

function renderPagination(totalPages) {
  const pagination = document.getElementById("pagination")
  pagination.innerHTML = ""

  // Previous button
  const prevBtn = document.createElement("button")
  prevBtn.className = "page-btn"
  prevBtn.innerHTML = "&laquo; Prev"
  prevBtn.disabled = currentPage === 1
  prevBtn.onclick = () => {
    currentPage--
    renderTable()
  }
  pagination.appendChild(prevBtn)

  // Page numbers
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || (i >= currentPage - 2 && i <= currentPage + 2)) {
      const btn = document.createElement("button")
      btn.className = `page-btn ${i === currentPage ? "active" : ""}`
      btn.textContent = i
      btn.onclick = () => {
        currentPage = i
        renderTable()
      }
      pagination.appendChild(btn)
    } else if (i === currentPage - 3 || i === currentPage + 3) {
      const dots = document.createElement("span")
      dots.textContent = "..."
      dots.style.padding = "10px"
      dots.style.color = "#64748b"
      pagination.appendChild(dots)
    }
  }

  // Next button
  const nextBtn = document.createElement("button")
  nextBtn.className = "page-btn"
  nextBtn.innerHTML = "Next &raquo;"
  nextBtn.disabled = currentPage === totalPages
  nextBtn.onclick = () => {
    currentPage++
    renderTable()
  }
  pagination.appendChild(nextBtn)
}

function searchSurah() {
  currentPage = 1
  renderTable()
}

function filterSurah(type) {
  currentFilter = type
  currentPage = 1

  document.querySelectorAll(".tab").forEach((tab) => tab.classList.remove("active"))
  event.target.classList.add("active")

  renderTable()
}

function switchView(view) {
  currentView = view

  document.querySelectorAll(".view-tab").forEach((tab) => tab.classList.remove("active"))
  event.target.closest(".view-tab").classList.add("active")

  document.getElementById("tableView").classList.add("hidden")
  document.getElementById("grupAyatView").classList.add("hidden")
  document.getElementById("grupJuzView").classList.add("hidden")
  document.getElementById("sajdahView").classList.add("hidden")
  document.getElementById("surahDetailView").classList.add("hidden")

  // Show/hide controls based on view
  document.querySelector(".controls").style.display = view === "table" ? "flex" : "none"
  document.getElementById("statsContainer").style.display = view === "table" ? "grid" : "none"

  if (view === "table") {
    document.getElementById("tableView").classList.remove("hidden")
  } else if (view === "grupAyat") {
    document.getElementById("grupAyatView").classList.remove("hidden")
    renderGrupAyat()
  } else if (view === "grupJuz") {
    document.getElementById("grupJuzView").classList.remove("hidden")
    renderGrupJuz()
  } else if (view === "sajdah") {
    document.getElementById("sajdahView").classList.remove("hidden")
    renderSajdah()
  }
}

function renderGrupAyat() {
  const tbody = document.getElementById("grupAyatTableBody")
  tbody.innerHTML = ""

  // Group surahs by exact ayah count
  const groups = {}
  allSurahs.forEach((surah) => {
    if (!groups[surah.ayahs]) {
      groups[surah.ayahs] = []
    }
    groups[surah.ayahs].push(surah)
  })

  // Sort by ayah count
  const sortedCounts = Object.keys(groups)
    .map(Number)
    .sort((a, b) => a - b)

  let no = 1
  sortedCounts.forEach((count) => {
    const surahs = groups[count]
    const tr = document.createElement("tr")
    tr.innerHTML = `
            <td data-label="No">${no++}</td>
            <td data-label="Jumlah Ayat"><strong>${count} ayat</strong></td>
            <td data-label="Daftar Surat">
                <div class="surah-chips">
                    ${surahs.map((s) => `<span class="surah-chip" onclick="showSurahDetail(${s.number})">${s.number}. ${s.latin}</span>`).join("")}
                </div>
            </td>
        `
    tbody.appendChild(tr)
  })
}

function renderGrupJuz() {
  const tbody = document.getElementById("grupJuzTableBody")
  tbody.innerHTML = ""

  for (let juz = 1; juz <= 30; juz++) {
    const surahNumbers = juzMapping[juz]
    const surahs = surahNumbers.map((num) => allSurahs.find((s) => s.number === num))

    const tr = document.createElement("tr")
    tr.innerHTML = `
            <td data-label="No">${juz}</td>
            <td data-label="Juz"><strong>Juz ${juz}</strong></td>
            <td data-label="Daftar Surat">
                <div class="surah-chips">
                    ${surahs.map((s) => `<span class="surah-chip" onclick="showSurahDetail(${s.number})">${s.number}. ${s.latin}</span>`).join("")}
                </div>
            </td>
            <td data-label="Audio">
                <button class="juz-play-btn" onclick="playJuz(${juz})" id="juzPlayBtn-${juz}">
                    <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="18" height="18">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"></path>
                    </svg>
                    Putar
                </button>
            </td>
        `
    tbody.appendChild(tr)
  }
}

async function renderSajdah() {
  const tbody = document.getElementById("sajdahTableBody")
  tbody.innerHTML = ""

  for (let i = 0; i < sajdahAyahs.length; i++) {
    const sajdah = sajdahAyahs[i]
    const tr = document.createElement("tr")
    tr.innerHTML = `
            <td data-label="No">${i + 1}</td>
            <td data-label="Surat">
                <div class="surah-name">
                    <span class="surah-arabic">${sajdah.surahArabic}</span>
                    <span class="surah-latin">${sajdah.surahName}</span>
                </div>
            </td>
            <td data-label="Ayat">${sajdah.ayah}</td>
            <td data-label="Teks Arab">
                <span class="ayat-terakhir" id="sajdahText-${i}">Memuat...</span>
            </td>
            <td data-label="Audio">
                <button class="play-ayat-btn" onclick="playSajdahAyah(${sajdah.surah}, ${sajdah.ayah})" title="Putar Ayat">
                    <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="16" height="16">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"></path>
                    </svg>
                </button>
            </td>
        `
    tbody.appendChild(tr)

    // Load sajdah ayah text
    loadSajdahAyah(i, sajdah.surah, sajdah.ayah)
  }
}

async function loadSajdahAyah(index, surah, ayah) {
  const element = document.getElementById(`sajdahText-${index}`)
  if (!element) return

  try {
    const response = await fetch(`https://api.alquran.cloud/v1/ayah/${surah}:${ayah}`)
    const data = await response.json()

    if (data.code === 200 && data.data) {
      element.textContent = data.data.text
    } else {
      element.textContent = "Tidak tersedia"
    }
  } catch (error) {
    element.textContent = "Tidak tersedia"
  }
}

function playSajdahAyah(surah, ayah) {
  const globalNumber = getAyatGlobalNumber(surah, ayah)
  const qari = qariConfig[currentQari]
  const audioUrl = `https://cdn.islamic.network/quran/audio/128/${qari.ayahEdition}/${globalNumber}.mp3`

  ayatAudioPlayer.src = audioUrl
  ayatAudioPlayer.play()
}

// Juz audio playback
function playJuz(juzNumber) {
  if (isJuzPlaying && currentJuzNumber === juzNumber) {
    juzAudioPlayer.pause()
    isJuzPlaying = false
    updateJuzButton(juzNumber, false)
    return
  }

  // Stop any previous juz playback
  if (isJuzPlaying) {
    updateJuzButton(currentJuzNumber, false)
  }

  currentJuzNumber = juzNumber
  currentJuzSurahIndex = 0
  isJuzPlaying = true

  playNextJuzSurah()
}

function playNextJuzSurah() {
  const surahNumbers = juzMapping[currentJuzNumber]

  if (currentJuzSurahIndex >= surahNumbers.length) {
    isJuzPlaying = false
    updateJuzButton(currentJuzNumber, false)
    return
  }

  const surahNumber = surahNumbers[currentJuzSurahIndex]
  const qari = qariConfig[currentQari]
  const audioUrl = `https://cdn.islamic.network/quran/audio-surah/128/${qari.surahEdition}/${surahNumber}.mp3`

  juzAudioPlayer.src = audioUrl
  juzAudioPlayer.play()
  updateJuzButton(currentJuzNumber, true)
}

function handleJuzSurahEnded() {
  currentJuzSurahIndex++
  playNextJuzSurah()
}

function updateJuzButton(juzNumber, playing) {
  const btn = document.getElementById(`juzPlayBtn-${juzNumber}`)
  if (btn) {
    btn.innerHTML = playing
      ? `<svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="18" height="18">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z"></path>
               </svg> Pause`
      : `<svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="18" height="18">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"></path>
               </svg> Putar`
  }
}

// Surah Detail View
async function showSurahDetail(surahNumber) {
  currentSurahNumber = surahNumber
  const surah = allSurahs.find((s) => s.number === surahNumber)

  // Hide other views
  document.getElementById("tableView").classList.add("hidden")
  document.getElementById("grupAyatView").classList.add("hidden")
  document.getElementById("grupJuzView").classList.add("hidden")
  document.getElementById("sajdahView").classList.add("hidden")
  document.querySelector(".controls").style.display = "none"
  document.getElementById("statsContainer").style.display = "none"
  document.querySelector(".view-tabs").style.display = "none"

  // Show detail view
  document.getElementById("surahDetailView").classList.remove("hidden")

  // Update header
  document.getElementById("detailSurahName").textContent = `${surah.number}. ${surah.latin} - ${surah.name}`
  document.getElementById("detailSurahInfo").textContent =
    `${surah.arti} | ${surah.ayahs} Ayat | ${surah.type} | Juz ${surah.juz.join(", ")}`

  // Reset audio state
  surahAudioPlayer.pause()
  isSurahPlaying = false
  surahRepeatMode = 0
  updateSurahPlayButton(false)
  updateSurahRepeatButton()
  updateSurahAudioSource()

  // Load ayahs
  await loadAyahs(surahNumber)
}

async function loadAyahs(surahNumber) {
  const ayatList = document.getElementById("ayatList")
  ayatList.innerHTML = '<div class="loading"><div class="spinner"></div><p>Memuat ayat...</p></div>'

  try {
    // Fetch Arabic and Indonesian translation
    const [arabicRes, indonesianRes] = await Promise.all([
      fetch(`https://api.alquran.cloud/v1/surah/${surahNumber}`),
      fetch(`https://api.alquran.cloud/v1/surah/${surahNumber}/id.indonesian`),
    ])

    const arabicData = await arabicRes.json()
    const indonesianData = await indonesianRes.json()

    if (arabicData.code === 200 && indonesianData.code === 200) {
      const arabicAyahs = arabicData.data.ayahs
      const indonesianAyahs = indonesianData.data.ayahs

      ayatList.innerHTML = ""

      arabicAyahs.forEach((ayah, index) => {
        const translation = indonesianAyahs[index]?.text || ""
        const globalNumber = getAyatGlobalNumber(surahNumber, ayah.numberInSurah)

        const ayatDiv = document.createElement("div")
        ayatDiv.className = "ayat-item"
        ayatDiv.id = `ayat-${ayah.numberInSurah}`
        ayatDiv.innerHTML = `
                    <div class="ayat-header">
                        <span class="ayat-number">${ayah.numberInSurah}</span>
                        <div class="ayat-controls">
                            <button class="ayat-play-btn" id="ayatPlayBtn-${ayah.numberInSurah}" onclick="playAyat(${surahNumber}, ${ayah.numberInSurah}, ${globalNumber})">
                                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="16" height="16">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"></path>
                                </svg>
                            </button>
                            <button class="ayat-play-btn ayat-repeat-btn" id="ayatRepeatBtn-${ayah.numberInSurah}" onclick="toggleAyatRepeat(${ayah.numberInSurah})">
                                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="14" height="14">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
                                </svg>
                                <span class="ayat-repeat-badge" id="ayatRepeatBadge-${ayah.numberInSurah}"></span>
                            </button>
                        </div>
                    </div>
                    <div class="ayat-text">${ayah.text}</div>
                    <div class="ayat-translation ${showTranslationEnabled ? "" : "hidden"}">${translation}</div>
                    <button class="tafsir-toggle" onclick="toggleTafsir(${surahNumber}, ${ayah.numberInSurah})" id="tafsirToggle-${ayah.numberInSurah}">
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="16" height="16">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"></path>
                        </svg>
                        Tafsir
                    </button>
                    <div class="tafsir-content" id="tafsirContent-${ayah.numberInSurah}"></div>
                `
        ayatList.appendChild(ayatDiv)
      })
    }
  } catch (error) {
    ayatList.innerHTML = '<p style="text-align: center; color: #ef4444;">Gagal memuat ayat. Silakan coba lagi.</p>'
  }
}

async function toggleTafsir(surahNumber, ayahNumber) {
  const content = document.getElementById(`tafsirContent-${ayahNumber}`)
  const toggle = document.getElementById(`tafsirToggle-${ayahNumber}`)

  if (content.classList.contains("show")) {
    content.classList.remove("show")
    toggle.classList.remove("active")
    return
  }

  toggle.classList.add("active")

  if (!content.innerHTML) {
    content.innerHTML = "<p>Memuat tafsir...</p>"
    content.classList.add("show")

    try {
      // Using Indonesian tafsir from Kemenag
      const response = await fetch(`https://api.alquran.cloud/v1/ayah/${surahNumber}:${ayahNumber}/id.jalalayn`)
      const data = await response.json()

      if (data.code === 200 && data.data) {
        content.innerHTML = `
                    <p>${data.data.text}</p>
                    <p class="tafsir-source">Sumber: Tafsir Jalalayn</p>
                `
      } else {
        content.innerHTML = "<p>Tafsir tidak tersedia.</p>"
      }
    } catch (error) {
      content.innerHTML = "<p>Gagal memuat tafsir.</p>"
    }
  } else {
    content.classList.add("show")
  }
}

function toggleTranslation() {
  showTranslationEnabled = document.getElementById("showTranslation").checked
  document.querySelectorAll(".ayat-translation").forEach((el) => {
    if (showTranslationEnabled) {
      el.classList.remove("hidden")
    } else {
      el.classList.add("hidden")
    }
  })
}

function backToList() {
  // Stop audio
  surahAudioPlayer.pause()
  ayatAudioPlayer.pause()
  isSurahPlaying = false
  isAyatPlaying = false

  // Reset view
  document.getElementById("surahDetailView").classList.add("hidden")
  document.querySelector(".view-tabs").style.display = "flex"
  document.querySelector(".controls").style.display = "flex"
  document.getElementById("statsContainer").style.display = "grid"

  // Show the appropriate view
  if (currentView === "table") {
    document.getElementById("tableView").classList.remove("hidden")
  } else if (currentView === "grupAyat") {
    document.getElementById("grupAyatView").classList.remove("hidden")
  } else if (currentView === "grupJuz") {
    document.getElementById("grupJuzView").classList.remove("hidden")
  } else if (currentView === "sajdah") {
    document.getElementById("sajdahView").classList.remove("hidden")
  }
}

// Surah Audio Controls
function updateSurahAudioSource() {
  const qari = qariConfig[currentQari]
  const audioUrl = `https://cdn.islamic.network/quran/audio-surah/128/${qari.surahEdition}/${currentSurahNumber}.mp3`
  surahAudioPlayer.src = audioUrl
}

function toggleSurahAudio() {
  if (isSurahPlaying) {
    surahAudioPlayer.pause()
    isSurahPlaying = false
  } else {
    surahAudioPlayer.play()
    isSurahPlaying = true
  }
  updateSurahPlayButton(isSurahPlaying)
}

function updateSurahPlayButton(playing) {
  const icon = document.getElementById("surahPlayIcon")
  if (playing) {
    icon.innerHTML = `
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z"></path>
        `
  } else {
    icon.innerHTML = `
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"></path>
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
        `
  }
}

function toggleSurahRepeat() {
  surahRepeatMode = (surahRepeatMode + 1) % 3
  updateSurahRepeatButton()
}

function updateSurahRepeatButton() {
  const btn = document.getElementById("surahRepeatBtn")
  const badge = document.getElementById("surahRepeatBadge")

  if (surahRepeatMode === 0) {
    btn.classList.remove("active")
    badge.classList.remove("show")
  } else if (surahRepeatMode === 1) {
    btn.classList.add("active")
    badge.classList.add("show")
    badge.textContent = "1"
  } else {
    btn.classList.add("active")
    badge.classList.add("show")
    badge.textContent = "∞"
  }
}

function handleSurahEnded() {
  if (surahRepeatMode === 1) {
    surahRepeatMode = 0
    updateSurahRepeatButton()
    surahAudioPlayer.currentTime = 0
    surahAudioPlayer.play()
  } else if (surahRepeatMode === 2) {
    surahAudioPlayer.currentTime = 0
    surahAudioPlayer.play()
  } else {
    isSurahPlaying = false
    updateSurahPlayButton(false)
  }
}

function updateSurahProgress() {
  const progress = (surahAudioPlayer.currentTime / surahAudioPlayer.duration) * 100
  document.getElementById("surahProgressBar").style.width = progress + "%"
  document.getElementById("currentTime").textContent = formatTime(surahAudioPlayer.currentTime)
}

function updateTotalTime() {
  document.getElementById("totalTime").textContent = formatTime(surahAudioPlayer.duration)
}

function formatTime(seconds) {
  if (isNaN(seconds)) return "0:00"
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, "0")}`
}

function seekAudio(event) {
  const container = event.currentTarget
  const rect = container.getBoundingClientRect()
  const percent = (event.clientX - rect.left) / rect.width
  surahAudioPlayer.currentTime = percent * surahAudioPlayer.duration
}

function changeQari() {
  currentQari = document.getElementById("qariSelect").value
  document.getElementById("audioQariText").textContent = `Qari: ${qariConfig[currentQari].name}`

  const wasPlaying = isSurahPlaying
  const currentTime = surahAudioPlayer.currentTime

  updateSurahAudioSource()

  if (wasPlaying) {
    surahAudioPlayer.addEventListener("loadedmetadata", function onLoad() {
      surahAudioPlayer.currentTime = Math.min(currentTime, surahAudioPlayer.duration)
      surahAudioPlayer.play()
      surahAudioPlayer.removeEventListener("loadedmetadata", onLoad)
    })
  }
}

// Ayat Audio Controls
function playAyat(surahNumber, ayahNumber, globalNumber) {
  // Stop previous
  if (currentPlayingAyat) {
    document.getElementById(`ayat-${currentPlayingAyat}`)?.classList.remove("playing")
    document.getElementById(`ayatPlayBtn-${currentPlayingAyat}`)?.classList.remove("playing")
  }

  if (isAyatPlaying && currentPlayingAyat === ayahNumber) {
    ayatAudioPlayer.pause()
    isAyatPlaying = false
    currentPlayingAyat = null
    return
  }

  currentPlayingAyat = ayahNumber
  const qari = qariConfig[currentQari]
  const audioUrl = `https://cdn.islamic.network/quran/audio/128/${qari.ayahEdition}/${globalNumber}.mp3`

  ayatAudioPlayer.src = audioUrl
  ayatAudioPlayer.play()
  isAyatPlaying = true

  // Highlight and scroll
  const ayatEl = document.getElementById(`ayat-${ayahNumber}`)
  ayatEl.classList.add("playing")
  document.getElementById(`ayatPlayBtn-${ayahNumber}`).classList.add("playing")
  ayatEl.scrollIntoView({ behavior: "smooth", block: "center" })
}

function toggleAyatRepeat(ayahNumber) {
  if (!ayatRepeatMode[ayahNumber]) {
    ayatRepeatMode[ayahNumber] = 0
  }
  ayatRepeatMode[ayahNumber] = (ayatRepeatMode[ayahNumber] + 1) % 3
  updateAyatRepeatButton(ayahNumber)
}

function updateAyatRepeatButton(ayahNumber) {
  const btn = document.getElementById(`ayatRepeatBtn-${ayahNumber}`)
  const badge = document.getElementById(`ayatRepeatBadge-${ayahNumber}`)

  const mode = ayatRepeatMode[ayahNumber] || 0

  if (mode === 0) {
    btn.classList.remove("active")
    badge.classList.remove("show")
  } else if (mode === 1) {
    btn.classList.add("active")
    badge.classList.add("show")
    badge.textContent = "1"
  } else {
    btn.classList.add("active")
    badge.classList.add("show")
    badge.textContent = "∞"
  }
}

function handleAyatEnded() {
  const mode = ayatRepeatMode[currentPlayingAyat] || 0

  if (mode === 1) {
    ayatRepeatMode[currentPlayingAyat] = 0
    updateAyatRepeatButton(currentPlayingAyat)
    ayatAudioPlayer.currentTime = 0
    ayatAudioPlayer.play()
  } else if (mode === 2) {
    ayatAudioPlayer.currentTime = 0
    ayatAudioPlayer.play()
  } else {
    isAyatPlaying = false
    document.getElementById(`ayat-${currentPlayingAyat}`)?.classList.remove("playing")
    document.getElementById(`ayatPlayBtn-${currentPlayingAyat}`)?.classList.remove("playing")
    currentPlayingAyat = null
  }
}
