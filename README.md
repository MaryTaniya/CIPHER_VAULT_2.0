🛡️ Cipher Vault 2.0



Cipher Vault 2.0 is an interactive, browser-based cryptographic workbench that demonstrates nine classical encryption and decryption techniques. Pick an algorithm, set its key, type a message, and see the encrypted or decrypted result update instantly.



🌐 Live Demo: https://marytaniya.github.io/CIPHER\_VAULT\_2.0/



✨ Features

9 classical ciphers in one interface, grouped into substitution and transposition categories

Real-time output: the result updates as you type or change a key

Encrypt / Decrypt toggle for every cipher

Dynamic key controls: each cipher shows only the inputs it needs (shift value, keyword, number of rails, etc.)

Algorithm info card: shows a short explanation, the cipher type, and key properties for the selected cipher

Input validation with clear warnings for invalid shifts, keys, rail counts and ciphertext

Copy Output and Clear buttons

Responsive dark royal-blue UI that adapts to smaller screens

🔐 Implemented Algorithms

Substitution Ciphers

Cipher	Key / Parameter

Caesar Cipher	Shift value (1–25)

Atbash Cipher	None (fixed reverse alphabet)

ROT13	None (fixed shift of 13)

Monoalphabetic Substitution	26-letter scrambled alphabet

Playfair Cipher	Keyword (5×5 grid, digram substitution)

Vigenère Cipher	Keyphrase

Vernam / One-Time Pad	Secret key, at least as long as the text (XOR, hex output)

Transposition Ciphers

Cipher	Key / Parameter

Rail Fence Cipher	Number of rails (2–10)

Columnar Transposition	Column keyword

🛠️ Technologies Used

HTML5

CSS3 (custom properties, grid and flexbox layout, glassmorphism-style cards)

JavaScript (vanilla, no libraries or frameworks)

📁 Project Structure

CIPHER\_VAULT\_2.0/

├── index.html   # Page structure and algorithm selector

├── style.css    # Dark royal-blue theme and responsive layout

└── script.js    # Cipher engine, UI logic and algorithm metadata

🚀 How to Run

Clone the repository:

bash

git clone https://github.com/MaryTaniya/CIPHER\_VAULT\_2.0.git

Open the folder and double-click index.html in any modern browser.



No installation or build step is needed.



📖 How to Use

Choose an algorithm from the left panel.

Set the key or parameter shown under Cipher Configuration.

Select Encrypt or Decrypt.

Type or paste your text into Input Text.

Read the result in Resulting Output and click Copy Output if needed.

📝 Notes

Playfair treats J as I and pads repeated letters or an odd-length message with X, as in the standard algorithm.

The Vernam cipher XORs character codes with the key and shows the result as hexadecimal. Paste the hex back in with the same key to decrypt. The key must be at least as long as the message.

Classical ciphers are built here for learning and demonstration. They are not secure for protecting real data.

🎯 What I Learned

How substitution and transposition ciphers work, and how they differ

Implementing digram handling (Playfair), zig-zag patterns (Rail Fence) and column permutation (Columnar) in JavaScript

Building a dynamic, data-driven UI where one metadata object controls the description, key inputs and features for each algorithm

👩‍💻 Author



Mary Taniya · GitHub

