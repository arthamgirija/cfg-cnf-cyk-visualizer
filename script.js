// Global variables
let conversionSteps = [];
let originalGrammar = {};
let cnfGrammar = {};
let startSymbol = null;

// ============ GRAMMAR PARSING ============
function parseGrammar(text) {
    let grammar = {};
    let lines = text.split("\n");
    let first = true;

    for (let line of lines) {
        line = line.trim();
        if (line === "") continue;
        
        let match = line.match(/^(.*?)\s*(?:->|→|::=|:=)\s*(.*)$/);
        if (!match) continue;
        
        let left = match[1].trim();
        let rightSide = match[2].trim();
        if (!left || !rightSide) continue;
        
        // ✅ Set start symbol (first rule)
        if (first) {
            startSymbol = left;
            first = false;
        }

        let productions = rightSide.split("|").map(prod => prod.trim()).filter(prod => prod !== "");
        if (productions.length === 0) continue;
        
        if (!grammar[left]) {
            grammar[left] = [];
        }
        grammar[left].push(...productions);
    }
    
    return grammar;
}

// ============ CNF CHECK ============
function isCNF(grammar) {
    for (let nonTerminal in grammar) {
        for (let production of grammar[nonTerminal]) {
            if (production.length === 1) {
                if (!(/^[a-z0-9]$/.test(production))) {
                    return false;
                }
            } else if (production.length === 2) {
                if (!(/^[A-Z][A-Z]?$/.test(production))) {
                    return false;
                }
            } else {
                return false;
            }
        }
    }
    return true;
}

// ============ CFG → CNF CONVERSION WITH VISUALIZATION ============
function convertToCNFWithSteps(grammar) {
    conversionSteps = [];
    let currentGrammar = JSON.parse(JSON.stringify(grammar)); // Deep copy
    let counter = 0;
    
    conversionSteps.push({
        type: 'title',
        message: '🔄 CFG to CNF Conversion Process'
    });
    
    // PHASE 1: Remove ε-productions
    conversionSteps.push({
        type: 'phase',
        message: '📍 Phase 1: Remove ε-productions (epsilon productions)'
    });
    
    let nullable = new Set();
    let changed = true;
    
    while (changed) {
        changed = false;
        for (let nt in currentGrammar) {
            if (!nullable.has(nt)) {
                for (let prod of currentGrammar[nt]) {
                    if (prod === 'ε' || prod === '') {
                        nullable.add(nt);
                        changed = true;
                        break;
                    }
                    // Check if all symbols in production are nullable
                    let allNullable = true;
                    for (let symbol of prod) {
                        if (!nullable.has(symbol)) {
                            allNullable = false;
                            break;
                        }
                    }
                    if (allNullable) {
                        nullable.add(nt);
                        changed = true;
                        break;
                    }
                }
            }
        }
    }
    
    if (nullable.size > 0) {
        conversionSteps.push({
            type: 'rule',
            message: `Nullable non-terminals found: {${Array.from(nullable).join(', ')}}`
        });
        
// Generate all combinations safely
    function generateCombinations(prod, nullable) {
        let results = new Set();

        function helper(index, current) {
            if (index === prod.length) {
                if (current.length > 0) {
                    results.add(current);
                }
                return;
            }

            let symbol = prod[index];

            // Option 1: keep symbol
            helper(index + 1, current + symbol);

            // Option 2: remove symbol IF nullable
            if (nullable.has(symbol)) {
                helper(index + 1, current);
            }
        }

        helper(0, "");
        return results;
    }

    // Add new productions
    for (let nt in currentGrammar) {
        let newProds = new Set();

        for (let prod of currentGrammar[nt]) {

            if (prod === 'ε' || prod === '') continue;

            let combinations = generateCombinations(prod, nullable);

            for (let c of combinations) {
                newProds.add(c);
            }
        }

            currentGrammar[nt] = Array.from(newProds);
        }
        
        // Remove ε productions
        for (let nt in currentGrammar) {
            currentGrammar[nt] = currentGrammar[nt].filter(p => p !== 'ε' && p !== '');
        }
        
        conversionSteps.push({
            type: 'rule',
            message: 'Added productions for nullable symbols and removed ε-productions'
        });
    } else {
        conversionSteps.push({
            type: 'rule',
            message: 'No ε-productions found ✓'
        });
    }
    
    // PHASE 2: Remove unit productions
    conversionSteps.push({
        type: 'phase',
        message: '📍 Phase 2: Remove Unit Productions (A → B where B is non-terminal)'
    });
    
    changed = true;
    while (changed) {
        changed = false;
        for (let nt in currentGrammar) {
            let newProds = new Set();
            for (let prod of currentGrammar[nt]) {
                if (prod.length === 1 && /^[A-Z]$/.test(prod) && prod !== nt) {
                    // Unit production: replace with all productions of the target
                    if (currentGrammar[prod]) {
                        for (let targetProd of currentGrammar[prod]) {
                            newProds.add(targetProd);
                        }
                    }
                    changed = true;
                    conversionSteps.push({
                        type: 'rule',
                        message: `<span class="rule-before">${nt} → ${prod}</span> <span class="rule-arrow">→ Replace with</span> <span class="rule-after">${nt} → ${Array.from(currentGrammar[prod] || []).join(' | ')}</span>`
                    });
                } else {
                    newProds.add(prod);
                }
            }
            currentGrammar[nt] = Array.from(newProds);
        }
    }
    
    if (!changed) {
        conversionSteps.push({
            type: 'rule',
            message: 'No unit productions found ✓'
        });
    }
    
    // PHASE 3: Replace terminals in mixed productions
    conversionSteps.push({
        type: 'phase',
        message: '📍 Phase 3: Replace Terminals in Mixed Productions'
    });
    
    let terminalVars = {};
    let newGrammar = {};
    let usedNonTerminals = new Set(Object.keys(currentGrammar));
    
    function getNextPlaceholder() {
        for (let code = 65; code <= 90; code++) {
            let symbol = String.fromCharCode(code);
            if (!usedNonTerminals.has(symbol)) {
                usedNonTerminals.add(symbol);
                return symbol;
            }
        }
        throw new Error('Unable to allocate new CNF placeholder');
    }
    
    // Copy current grammar
    for (let nt in currentGrammar) {
        newGrammar[nt] = [...currentGrammar[nt]];
    }
    
    for (let nt in currentGrammar) {
        let newProds = [];
        for (let prod of currentGrammar[nt]) {
            if (prod.length >= 2) {
                let newProd = '';
                let changed = false;
                for (let char of prod) {
                    if (/^[a-z0-9]$/.test(char)) {
                        // Terminal in a longer production must be replaced with a placeholder nonterminal
                        if (!terminalVars[char]) {
                            terminalVars[char] = getNextPlaceholder();
                            newGrammar[terminalVars[char]] = [char];
                        }
                        newProd += terminalVars[char];
                        changed = true;
                    } else {
                        newProd += char;
                    }
                }
                if (changed) {
                    conversionSteps.push({
                        type: 'rule',
                        message: `<span class="rule-before">${nt} → ${prod}</span> <span class="rule-arrow">→</span> <span class="rule-after">${nt} → ${newProd}</span>`
                    });
                }
                newProds.push(newProd);
            } else {
                newProds.push(prod);
            }
        }
        newGrammar[nt] = newProds;
    }
    
    // Add terminal rules
    for (let term in terminalVars) {
        let termVar = terminalVars[term];
        conversionSteps.push({
            type: 'rule',
            message: `<span style="color:#ffd93d;">New rule:</span> <span class="rule-after">${termVar} → ${term}</span>`
        });
    }
    
    currentGrammar = newGrammar;
    
    // PHASE 4: Break down long productions
    conversionSteps.push({
        type: 'phase',
        message: '📍 Phase 4: Break Down Long Productions (Convert A → BCD to A → BX, X → CD)'
    });
    
    let finalGrammar = {};
    for (let nt in currentGrammar) {
        finalGrammar[nt] = [];
    }
    
    for (let nt in currentGrammar) {
        for (let prod of currentGrammar[nt]) {
            if (prod.length > 2) {
                let currentNt = nt;
                let remaining = prod;
                
                while (remaining.length > 2) {
                    let newVar = getNextPlaceholder();
                    let firstSymbol = remaining[0];
                    let rest = remaining.substring(1);
                    
                    if (!finalGrammar[currentNt]) finalGrammar[currentNt] = [];
                    finalGrammar[currentNt].push(firstSymbol + newVar);
                    
                    if (!finalGrammar[newVar]) finalGrammar[newVar] = [];
                    finalGrammar[newVar].push(rest);
                    
                    conversionSteps.push({
                        type: 'rule',
                        message: `<span class="rule-before">${currentNt} → ${remaining}</span> <span class="rule-arrow">→</span> <span class="rule-after">${currentNt} → ${firstSymbol}${newVar}, ${newVar} → ${rest}</span>`
                    });
                    
                    currentNt = newVar;
                    remaining = rest;
                }
                
                // Handle the final production
                if (remaining.length === 2) {
                    if (!finalGrammar[currentNt]) finalGrammar[currentNt] = [];
                    finalGrammar[currentNt].push(remaining);
                }
            } else {
                if (!finalGrammar[nt]) finalGrammar[nt] = [];
                finalGrammar[nt].push(prod);
            }
        }
    }
    
    // Clean up duplicates
    for (let nt in finalGrammar) {
        finalGrammar[nt] = [...new Set(finalGrammar[nt])];
    }
    
    conversionSteps.push({
        type: 'phase',
        message: '✅ Conversion Complete! Grammar is now in CNF'
    });
    
    return finalGrammar;
}

// ============ DISPLAY CONVERSION STEPS ============
function displayConversionSteps() {
    let container = document.getElementById("conversion-steps");
    let html = '';
    
    for (let i = 0; i < conversionSteps.length; i++) {
        let step = conversionSteps[i];
        let delayMs = i * 100;
        
        html += `<div class="conversion-step ${step.type}" style="animation-delay: ${delayMs}ms;">
            ${step.message}
        </div>`;
    }
    
    container.innerHTML = html;
}

// ============ DISPLAY CNF GRAMMAR ============
function displayCNFGrammar(grammar) {
    let container = document.getElementById("cnf-output");
    let html = '';
    
    for (let nt in grammar) {
        if (grammar[nt].length > 0) {
            html += `<div class="cnf-rule"><strong>${nt}</strong> → ${grammar[nt].join(" | ")}</div>`;
        }
    }
    
    container.innerHTML = html;
    document.getElementById("cnf-card").style.display = "block";
}

// ============ CYK ALGORITHM ============
function runCYKAlgorithm(grammar, word) {
    let n = word.length;

    // Initialize table
    let table = [];
    for (let i = 0; i < n; i++) {
        table[i] = [];
        for (let j = 0; j < n; j++) {
            table[i][j] = new Set();
        }
    }

    // =========================
    // STEP 1: Fill diagonals
    // =========================
    for (let i = 0; i < n; i++) {
        for (let v in grammar) {
            for (let prod of grammar[v]) {
                if (prod === word[i]) {
                    table[i][i].add(v);
                }
            }
        }
    }

    // =========================
    // STEP 2: Fill upper cells
    // =========================
    for (let len = 2; len <= n; len++) {
        for (let i = 0; i <= n - len; i++) {
            let j = i + len - 1;

            for (let k = i; k < j; k++) {

                // 🔥 FIX: check ALL combinations
                for (let v in grammar) {
                    for (let prod of grammar[v]) {

                        if (prod.length === 2) {
                            for (let b of table[i][k]) {
                                for (let c of table[k + 1][j]) {

                                    if (prod === b + c) {
                                        table[i][j].add(v);
                                    }

                                }
                            }
                        }

                    }
                }

            }
        }
    }

    return table;
}

// ============ DISPLAY CYK TABLE ============
function displayCYKTable(table, n, word) {
    let tableDiv = document.getElementById("table");

    let html = '<table style="border-collapse: collapse; margin: 20px auto; background: white;">';

    // 🔽 CYK rows (length n to 1, bottom-up)
    for (let length = n; length >= 1; length--) {
        html += '<tr>';
        
        for (let start = 0; start < n; start++) {
            let end = start + length - 1;
            
            if (end < n) {
                let cellSet = table[start][end];
                let cellContent = cellSet && cellSet.size > 0 ? Array.from(cellSet).join(", ") : '∅';
                let cellStyle = 'border: 1px solid #ddd; padding: 10px; text-align: center; font-weight: bold; color: black; min-width: 80px;';
                let animDelay = ((n - length) * n + start) * 0.05;

                html += `<td style="${cellStyle} animation-delay: ${animDelay}s; opacity: 1;" data-animate>${cellContent}</td>`;
            } else {
                // Empty cells for the upper right triangle
                html += '<td style="border: none; background: transparent;"></td>';
            }
        }
        
        html += '</tr>';
    }

    // 🔼 STRING ROW (at bottom)
    html += '<tr>';
    for (let j = 0; j < n; j++) {
        html += `<td style="border: 2px solid #265870; padding: 10px; background: #265870; color: white; font-weight: bold; text-align: center; min-width: 80px;">${word[j]}</td>`;
    }
    html += '</tr>';

    // 🎯 RESULT ROW
    let accepted = table[0][n-1].has(startSymbol);
    let resultText = accepted ? 'ACCEPTED' : 'REJECTED';
    let resultColor = accepted ? '#4CAF50' : '#f44336';
    let resultBg = accepted ? '#e8f5e8' : '#ffebee';

    html += `<tr>
        <td colspan="${n}" style="border: 2px solid ${resultColor}; padding: 15px; background: ${resultBg}; color: ${resultColor}; font-weight: bold; font-size: 16px; text-align: center;">🎯 RESULT: STRING ${resultText}</td>
    </tr>`;

    // ✅ close table
    html += '</table>';

    tableDiv.innerHTML = html;
}

// ============ MAIN VISUALIZATION FUNCTION ============
function runVisualization() {
    let grammarText = document.getElementById("grammar").value;
    let word = document.getElementById("string").value;
    
    if (grammarText.trim() === "" || word.trim() === "") {
        showStatus("⚠️ Enter both grammar and string!", "error");
        return;
    }
    
    originalGrammar = parseGrammar(grammarText);
    let n = word.length;
    
    if (n === 0) {
        showStatus("⚠️ String is empty!", "error");
        return;
    }
    
    if (Object.keys(originalGrammar).length === 0) {
        showStatus("⚠️ No valid grammar rules found! Use format A->a|BC on each line.", "error");
        return;
    }
    
    showStatus("⏳ Processing...", "warning");
    
    // Check if already CNF
    let isCNFForm = isCNF(originalGrammar);
    
    if (!isCNFForm) {
        showStatus("🔄 Converting CFG to CNF...", "warning");
        cnfGrammar = convertToCNFWithSteps(originalGrammar);
        
        // Display conversion steps and final CNF grammar
        document.getElementById("conversion-card").style.display = "block";
        displayConversionSteps();
        displayCNFGrammar(cnfGrammar);
        
        // Scroll to conversion card
        setTimeout(() => {
            document.getElementById("conversion-card").scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 300);
    } else {
        showStatus("✅ Grammar is already in CNF!", "success");
        cnfGrammar = originalGrammar;
        document.getElementById("cnf-card").style.display = "block";
        displayCNFGrammar(cnfGrammar);
    }
    
    // Run CYK after conversion
    setTimeout(() => {
        showStatus("🎯 Running CYK Algorithm...", "warning");
        
        let table = runCYKAlgorithm(cnfGrammar, word);
        
        // Check if string is accepted
        let accepted = table[0][n-1].has(startSymbol);
        let resultMessage = accepted ? "✅ String ACCEPTED!" : "❌ String REJECTED!";
        let resultType = accepted ? "success" : "error";
        
        // Display CYK table
        document.getElementById("result-text").innerText = `🔍 Parsing string: "${word}" (length: ${n})`;
        displayCYKTable(table, n, word);
        document.getElementById("result-card").style.display = "block";
        
        // Update status with final result immediately
        showStatus(resultMessage, resultType);
        
        // Scroll to result
        setTimeout(() => {
            document.getElementById("result-card").scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 500);
    }, 2500);
}

// ============ STATUS MESSAGES ============
function showStatus(message, type) {
    let statusDiv = document.getElementById("status");
    statusDiv.innerHTML = message;
    statusDiv.className = "status " + type;
    statusDiv.style.display = "block"; // Make sure it's visible
    statusDiv.style.opacity = "1"; // Make sure it's not transparent
}

// ============ CLEAR FUNCTION ============
function clearEverything() {
    document.getElementById("grammar").value = "";
    document.getElementById("string").value = "";
    document.getElementById("status").innerHTML = "";
    document.getElementById("status").className = "status";
    document.getElementById("table").innerHTML = "";
    document.getElementById("conversion-card").style.display = "none";
    document.getElementById("cnf-card").style.display = "none";
    document.getElementById("result-card").style.display = "none";
    conversionSteps = [];
    startSymbol = null;
}

// ============ EXAMPLE LOADER ============
function loadExample() {
    const example = `S->ABC|ε
A->a|ε
B->b|A
C->c|B`;
    document.getElementById("grammar").value = example;
    document.getElementById("string").value = "abc";
    showStatus("📋 Complex Example: Multiple ε-productions & units → CNF conversion", "success");
}