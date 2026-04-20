# CFG → CNF Converter & CYK Parser Visualizer

A web-based tool to **convert Context-Free Grammars (CFG) into Chomsky Normal Form (CNF)** and **visualize the CYK (Cocke–Younger–Kasami) parsing algorithm** step by step.

---

## 🚀 Features

* ✨ Parse user-defined CFG input
* 🔄 Automatic conversion from CFG → CNF
* 📚 Step-by-step CNF conversion visualization
* 📊 CYK parsing table generation
* 🎯 String acceptance/rejection result
* 🎨 Clean and interactive UI
* ⚡ Supports epsilon (ε) handling and unit production removal

---

## 🧠 Concepts Covered

* Context-Free Grammar (CFG)
* Chomsky Normal Form (CNF)
* CYK Algorithm (Dynamic Programming Parsing)
* Epsilon (ε) removal
* Unit production elimination

---

## 🛠️ Tech Stack

* **Frontend:** HTML, CSS, JavaScript
* **Backend:** In-memory (no database)
* **Language:** JavaScript (Vanilla)

---

## 📥 How to Use

1. Enter your grammar in the input box
   Example:

   ```
   S -> AB | BC
   A -> BA | a
   B -> CC | b
   C -> AB | a
   ```

2. Enter the string to test

   ```
   baab
   ```

3. Click **Run / Visualize**

4. View:

   * CNF Conversion Steps
   * Final CNF Grammar
   * CYK Table
   * Acceptance Result ✅ / ❌

---

## 📌 Example

**Input Grammar:**

```
S -> AB | BC
A -> BA | a
B -> CC | b
C -> AB | a
```

**Input String:**

```
baab
```

---

## 📊 Output

* CNF Converted Grammar
* CYK Parsing Table
* Final Result: ACCEPTED / REJECTED

---

## ⚠️ Notes

* Grammar should follow standard format:
  `A -> a | BC`
* Non-terminals must be uppercase letters
* Terminals must be lowercase letters or digits
* Empty string is represented as `ε`

---

## 📂 Project Structure

```
📁 project-root
 ├── index.html
 ├── style.css
 ├── script.js
 └── README.md
```

---

## 🎯 Future Improvements

* 🌐 Backend integration (Node.js / API)
* 📁 File upload for grammar input
* 🎥 Step-by-step CYK animation
* 📱 Mobile responsiveness improvements
* 🧪 More test case presets

---

## 🤝 Contributing

Contributions are welcome!

1. Fork the repository
2. Create a new branch
3. Make your changes
4. Submit a pull request

---

## 📄 License

This project is open-source and available under the **MIT License**.

---

## 🙌 Acknowledgements

* Theory of Computation concepts
* CYK Algorithm (Cocke–Younger–Kasami)

---

## 💡 Author

**Girija Artham**

---

⭐ If you found this project useful, consider giving it a star!
