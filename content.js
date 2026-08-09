// State
let hiveLetters = [];
let centerLetter = '';
let foundWords = [];
let dictionaryData = null; // Will map word -> definition
let allDictionaryWords = [];
let totalWordsAPI = 0;
let totalPointsAPI = 0;

// 1. UI Injector
function injectSidebar() {
    if (document.getElementById('bee-helper-sidebar')) return;

    const sidebar = document.createElement('div');
    sidebar.id = 'bee-helper-sidebar';

    const toggleBtn = document.createElement('button');
    toggleBtn.id = 'bee-helper-toggle';
    toggleBtn.innerText = '🐝';
    toggleBtn.onclick = () => {
        sidebar.classList.toggle('hidden');
        document.body.classList.toggle('bee-helper-active');
    };

    sidebar.innerHTML = `
        <div id="bee-helper-header">
            <h2>Spelling Bee Companion</h2>
            <div id="bee-helper-stats">Found 0 / 0 Words</div>
        </div>
        <div id="bee-helper-scroll-area">
            <div id="bee-helper-grid-container" class="helper-section">
                <h3>Grid</h3>
                <div id="bee-helper-grid-content">Loading...</div>
            </div>
            <div id="bee-helper-2ll-container" class="helper-section">
                <h3>Two-Letter List</h3>
                <div id="bee-helper-2ll-content">Loading...</div>
            </div>
            <div id="bee-helper-hints-container" class="helper-section">
                <h3>Definition Hints</h3>
                <div id="bee-helper-hints-content">Loading...</div>
            </div>
        </div>
        <div id="bee-helper-footer">
            <a href="https://sbeehub.com/" target="_blank" class="flashcards-btn">Reveal All Answers (Flashcards)</a>
        </div>
    `;

    sidebar.appendChild(toggleBtn);
    document.body.appendChild(sidebar);

    // Default to open
    document.body.classList.add('bee-helper-active');
}

function showDataError(message) {
    const hints = document.getElementById('bee-helper-hints-content');
    const grid = document.getElementById('bee-helper-grid-content');
    const twoLetter = document.getElementById('bee-helper-2ll-content');
    if (hints) {
        hints.innerHTML = `<p style="color:red;">${message}</p>`;
    }
    if (grid) grid.innerHTML = '';
    if (twoLetter) twoLetter.innerHTML = '';
}

// 2. State Tracker
function extractGameState() {
    // Extract letters
    const cellElements = document.querySelectorAll('.cell-letter');
    if (cellElements.length === 7) {
        hiveLetters = [];
        cellElements.forEach(el => {
            const letter = el.textContent.trim().toLowerCase();
            hiveLetters.push(letter);
            if (el.parentElement.classList.contains('center')) {
                centerLetter = letter;
            }
        });
    }

    // Extract found words
    const wordListSelectors = [
        '.sb-word-list-items span',
        '.sb-word-list-items li',
        '.sb-word-list-items div',
        '.sb-recent-words span',
        '.sb-anagram',
        '#pz-game-root ul li'
    ];

    let words = new Set();
    wordListSelectors.forEach(selector => {
        document.querySelectorAll(selector).forEach(el => {
            const w = el.textContent.trim().toLowerCase();
            if (w.length >= 4 && /^[a-z]+$/.test(w)) {
                words.add(w);
            }
        });
    });

    if (words.size > 0) {
        foundWords = Array.from(words);
    }
}

// 3. API Fetcher — via background worker (bypasses CORS from NYT page)
async function fetchPuzzleData() {
    try {
        const result = await chrome.runtime.sendMessage({ type: 'GET_PUZZLE' });

        if (!result?.ok) {
            throw new Error(result?.error || 'Extension could not reach Spelling Bee Hub.');
        }

        const puzzle = result.data;

        if (!puzzle?.words?.length) {
            throw new Error('Puzzle data is empty or invalid.');
        }

        totalWordsAPI = parseInt(puzzle.totalWords, 10) || puzzle.words.length;
        totalPointsAPI = parseInt(puzzle.totalPoints, 10) || 0;

        dictionaryData = {};
        allDictionaryWords = [];

        puzzle.words.forEach((item) => {
            const w = item.word.toLowerCase();
            dictionaryData[w] = item.definition || 'No definition available.';
            allDictionaryWords.push(w);
        });
    } catch (error) {
        console.error('Error fetching puzzle data:', error);
        showDataError('Could not load today\'s puzzle data from Spelling Bee Hub. Try again after the daily update.');
    }
}

// 4. Dynamic Generators
function renderUI() {
    if (!dictionaryData) return;

    extractGameState();

    // -- STATS --
    let currentPoints = 0;
    foundWords.forEach(word => {
        if (word.length === 4) {
            currentPoints += 1;
        } else {
            currentPoints += word.length;
            if (hiveLetters.length === 7 && hiveLetters.every(l => word.includes(l))) {
                currentPoints += 7;
            }
        }
    });

    const statsEl = document.getElementById('bee-helper-stats');
    if (statsEl) {
        statsEl.innerHTML = `
            <strong>Words:</strong> ${foundWords.length} / ${totalWordsAPI} 
            &nbsp;|&nbsp; 
            <strong>Points:</strong> ${currentPoints} / ${totalPointsAPI}
        `;
    }

    // -- GRID MATRIX --
    const lengths = new Set();
    const initials = new Set();
    const matrixTotal = {};
    const matrixFound = {};

    allDictionaryWords.forEach(word => {
        const char = word[0].toUpperCase();
        const len = word.length;
        lengths.add(len);
        initials.add(char);

        if (!matrixTotal[char]) matrixTotal[char] = {};
        matrixTotal[char][len] = (matrixTotal[char][len] || 0) + 1;
        if (!matrixTotal[char]['sum']) matrixTotal[char]['sum'] = 0;
        matrixTotal[char]['sum']++;
    });

    foundWords.forEach(word => {
        const char = word[0].toUpperCase();
        const len = word.length;

        if (!matrixFound[char]) matrixFound[char] = {};
        matrixFound[char][len] = (matrixFound[char][len] || 0) + 1;
        if (!matrixFound[char]['sum']) matrixFound[char]['sum'] = 0;
        matrixFound[char]['sum']++;
    });

    const sortedLengths = Array.from(lengths).sort((a, b) => a - b);
    const sortedInitials = Array.from(initials).sort();

    let gridHtml = '<table class="bee-helper-table"><thead><tr><th></th>';
    sortedLengths.forEach(len => gridHtml += `<th>${len}</th>`);
    gridHtml += '<th>Σ</th></tr></thead><tbody>';

    let totalSumRow = { sum: 0 };
    sortedLengths.forEach(len => totalSumRow[len] = 0);
    let foundSumRow = { sum: 0 };
    sortedLengths.forEach(len => foundSumRow[len] = 0);

    sortedInitials.forEach(char => {
        gridHtml += `<tr><td class="row-header">${char}</td>`;
        let totalSumCol = matrixTotal[char]['sum'];
        let foundSumCol = matrixFound[char] ? (matrixFound[char]['sum'] || 0) : 0;

        sortedLengths.forEach(len => {
            const tgt = matrixTotal[char][len] || 0;
            const fnd = (matrixFound[char] && matrixFound[char][len]) ? matrixFound[char][len] : 0;

            totalSumRow[len] += tgt;
            foundSumRow[len] += fnd;

            if (tgt === 0) {
                gridHtml += '<td>-</td>';
            } else {
                const remaining = tgt - fnd;
                const clazz = remaining === 0 ? 'completed-cell' : '';
                gridHtml += `<td class="${clazz}">${remaining}</td>`;
            }
        });

        const remCol = totalSumCol - foundSumCol;
        const colClass = remCol === 0 ? 'completed-cell' : 'sum-cell';
        gridHtml += `<td class="${colClass}">${remCol}</td></tr>`;

        totalSumRow['sum'] += totalSumCol;
        foundSumRow['sum'] += foundSumCol;
    });

    gridHtml += '<tr class="sum-row"><td class="row-header">Σ</td>';
    sortedLengths.forEach(len => {
        const tgt = totalSumRow[len];
        const fnd = foundSumRow[len];
        const rem = tgt - fnd;
        const clazz = rem === 0 ? 'completed-cell' : '';
        gridHtml += `<td class="${clazz}">${rem}</td>`;
    });
    const finalRem = totalSumRow['sum'] - foundSumRow['sum'];
    gridHtml += `<td class="${finalRem === 0 ? 'completed-cell' : 'sum-cell'}">${finalRem}</td></tr>`;
    gridHtml += '</tbody></table>';

    document.getElementById('bee-helper-grid-content').innerHTML = gridHtml;

    // -- TWO-LETTER LIST --
    const llTotal = {};
    const llFound = {};

    allDictionaryWords.forEach(word => {
        const prefix = word.substring(0, 2).toUpperCase();
        llTotal[prefix] = (llTotal[prefix] || 0) + 1;
    });

    foundWords.forEach(word => {
        const prefix = word.substring(0, 2).toUpperCase();
        llFound[prefix] = (llFound[prefix] || 0) + 1;
    });

    const sortedPrefixes = Object.keys(llTotal).sort();
    let llHtml = '<div class="bee-helper-2ll-grid">';

    sortedPrefixes.forEach(prefix => {
        const tgt = llTotal[prefix];
        const fnd = llFound[prefix] || 0;
        const remaining = tgt - fnd;
        const clazz = remaining === 0 ? 'completed-ll' : '';
        llHtml += `<span class="${clazz}">${prefix}-${remaining}</span>`;
    });
    llHtml += '</div>';

    document.getElementById('bee-helper-2ll-content').innerHTML = llHtml;

    // -- HINT ENGINE --
    const hintsContainer = document.getElementById('bee-helper-hints-content');
    hintsContainer.innerHTML = '';

    allDictionaryWords.forEach(word => {
        const isFound = foundWords.includes(word);
        const prefix = word.substring(0, 2).toUpperCase();
        const displayLength = word.length;

        const hintCard = document.createElement('div');
        hintCard.className = `hint-card ${isFound ? 'found-hint' : ''}`;

        const titleText = isFound ? word.toUpperCase() : `${prefix}${displayLength}`;

        hintCard.innerHTML = `
            <h4>${titleText}</h4>
            <p>${dictionaryData[word]}</p>
        `;
        hintsContainer.appendChild(hintCard);
    });
}

// Bootstrapping
async function init() {
    injectSidebar();
    await fetchPuzzleData();

    renderUI();

    const targetNode = document.querySelector('#pz-game-root') || document.body;
    const config = { childList: true, subtree: true };

    const observer = new MutationObserver((mutationsList) => {
        let shouldUpdate = false;
        for (const mutation of mutationsList) {
            if (mutation.type === 'childList') {
                shouldUpdate = true;
            }
        }
        if (shouldUpdate) {
            renderUI();
        }
    });

    observer.observe(targetNode, config);
}

window.addEventListener('load', () => {
    setTimeout(init, 1500);
});
