# 🧠 Lecture AI - Local-First Offline AI Assistant

**Lecture AI** is a powerful, privacy-preserving **React Native** application designed for local, on-device document intelligence and analysis. It allows you to load document files (PDFs, Images, TXTs), extract semantic data offline, and chat securely with local Large Language Models (LLMs) without sending data to any cloud.

---

## 🚀 Key Features

### 📄 Local Document Intelligence (RAG)
*   **Vector Search & Embeddings**: Automatically chunks and indexes documents inside a local vector embedding store securely.
*   **Context Compression**: Utilizes intelligent ranking filters to map full document knowledge accurately into the LLM context window limits without crashing.

### 📷 Native OCR & Page-Image Fallbacks
*   **Scanned File Support**: Automatic fallback systems securely convert unreadable/scanned PDFs into static images on-device.
*   **ML-Kit Fallback**: Leverages offline **Google ML Kit Text Recognition** to extract accurate text feeds from absolute images securely and sequentially without cloud processing hooks.

### 🤖 Smart Model Autoloading System
*   **Context-Aware Selection**: Seamlessly switches triggers transparently on the fly based on your file types.
    *   **SmolLM**: Automatically loads for images, scanned documents, and fast general chat to prioritize visual grid scaling and short response speed.
    *   **Llama (3B/8B)**: Automatically loads for deep textual document datasets to maximize accuracy depth thresholding.

---

## 🛠️ Tech Stack & Architecture

*   **Frontend**: React Native Framework (Android)
*   **Inference Engine**: `llama.rn` for offline `.gguf` weight execution.
*   **OCR**: `@react-native-ml-kit/text-recognition` + `react-native-pdf-page-image`
*   **State Management**: MobX (Mobx-Persist)
*   **Database Config**: WatermelonDB / local Vector layouts

---

## 🏃 Getting Started

### 1. Install Dependencies
Ensure you have the [React Native Environment](https://reactnative.dev/docs/set-up-your-environment) configured for Android correctly.

```bash
# Clone the repository
git clone https://github.com/rajkrish63/Lecture-Ai.git
cd Lecture-Ai

# Install packages
yarn install
```

### 2. Run the Metro Bundler
```bash
yarn start
```

### 3. Build & Launch on Android
Open a second terminal window and trigger:
```bash
yarn android
```

---

## 📥 Model Installation
1.  Launch the App.
2.  Navigate into the Models Drawer / HuggingFace tab inside setup settings.
3.  Download your preferred `.gguf` weights structure (e.g. Llama-3-8B layout guides or SmolLM fast layers).
4.  Activate the model to begin local inference loops sequentially.

---

*Made with ❤️ for local-first privacy offline computation frameworks.*
