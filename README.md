# 🧠 Lecture AI - Local-First Offline AI Assistant

[![Language: TypeScript](https://img.shields.io/badge/Language-TypeScript-blue.svg)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Stars](https://img.shields.io/github/stars/rajkrish63/Lecture-Ai.svg)](https://github.com/rajkrish63/Lecture-Ai/stargazers)
[![Last Commit](https://img.shields.io/github/last-commit/rajkrish63/Lecture-Ai.svg)](https://github.com/rajkrish63/Lecture-Ai/commits/main)

**Lecture AI** is a professional, privacy-preserving **React Native** application designed for on-device document intelligence and analysis. It allows users to process documents (PDFs, Images, TXTs), extract semantic data offline, and chat securely with local Large Language Models (LLMs) without any data leaving the device.

---

## 🚀 Features

- **🤖 Local LLM Inference**: Run `.gguf` models directly on-device using `llama.rn`.
- **📄 Document Intelligence (RAG)**: Automatically chunk, index, and query documents using a local vector embedding store.
- **📷 Native OCR**: Extract text from scanned PDFs and images using Google ML Kit Text Recognition.
- **🎙️ Offline Speech-to-Text**: High-quality voice transcription powered by `whisper.rn`.
- **🖼️ Multimodal Support**: Analyze images and visual documents with models like SmolVLM.
- **🧩 PalsHub Integration**: Discover and use pre-configured AI "Pals" for specialized tasks.
- **🔒 Privacy-First**: 100% offline computation. No cloud, no tracking, no data leaks.

---

## 🛠️ Tech Stack

- **Framework**: [React Native](https://reactnative.dev/) (Android/iOS)
- **AI Inference**: [llama.rn](https://github.com/nutti/llama.rn) (LLM), [whisper.rn](https://github.com/ggerganov/whisper.cpp) (STT)
- **OCR**: Google ML Kit Text Recognition
- **Database**: [WatermelonDB](https://nozbe.github.io/WatermelonDB/) (Relational), Local Vector Store (Embeddings)
- **State Management**: MobX & MobX-Persist
- **APIs**: Hugging Face (Model Hub), Supabase (PalsHub Backend)
- **UI Components**: React Native Paper, React Navigation

---

## 📂 Project Structure

- `src/api/` - API clients for Hugging Face and PalsHub integrations.
- `src/components/` - Reusable UI components and design system.
- `src/core/` - Core AI services (RAG, Embeddings, Context Compression, Model management).
- `src/database/` - WatermelonDB schema, migrations, and local models.
- `src/screens/` - Application screens (Chat, Models Hub, Pals, Settings).
- `src/store/` - MobX stores for global state management.
- `src/utils/` - Shared helper functions and type definitions.

---

## ⚙️ AI Pipeline

The following diagram illustrates the offline AI workflow within Lecture AI:

```mermaid
graph TD
    User[User Input: Text/Image/Voice] -->|Capture| UI[React Native UI]
    UI -->|Text Query| RAG[Document Q&A Service]
    UI -->|Voice| Whisper[Whisper.rn STT]
    UI -->|Document/Image| OCR[ML Kit OCR]
    OCR -->|Extracted Text| RAG
    RAG -->|Semantic Search| VDB[(Local Vector Store)]
    VDB -->|Contextual Chunks| Compression[Context Compression]
    Compression -->|Optimized Prompt| LLM[Llama.rn Inference]
    Whisper -->|Transcribed Text| UI
    LLM -->|Streamed Response| UI
```

### Workflow Details:
- **Input**: User provides text prompts, uploads documents (PDF, TXT), images, or voice recordings.
- **Data Preprocessing**: Documents are parsed or OCR-ed, then split into manageable chunks. The `EmbeddingService` generates vectors for these chunks.
- **Model/API**: Uses `llama.rn` for GGUF model execution and Google ML Kit for sequential OCR.
- **Inference**: A Hybrid Search (Semantic + Keyword) retrieves relevant context, which is then compressed to fit the LLM's context window.
- **Output**: Real-time streaming text responses or document-based answers.
- **Limitations**: Performance and inference speed are highly dependent on device RAM and GPU capabilities. Large models may require high-end mobile hardware.

---

## 📥 Installation

### 1. Clone Repository
```bash
git clone https://github.com/rajkrish63/Lecture-Ai.git
cd Lecture-Ai
```

### 2. Install Dependencies
```bash
yarn install
# For iOS only:
cd ios && pod install && cd ..
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your configuration:
```bash
cp .env.example .env
```

### 4. Run the Application
```bash
# Start Metro Bundler
yarn start

# Run on Android
yarn android

# Run on iOS
yarn ios
```

---

## 💡 Usage

1. **Setup Models**: Go to the **Models** tab and download a recommended GGUF model from Hugging Face (e.g., Llama-3-8B or SmolLM).
2. **Chat**: Start a new session in the **Chat** tab to interact with the loaded model.
3. **Analyze Documents**: Upload a PDF or Image. The app will automatically index it for the RAG system.
4. **Discover Pals**: Browse the **Pals** screen to find specialized AI characters for different use cases.

---

## 📸 Screenshots

![Home](docs/images/home.png)
![Chat Interface](docs/images/chat.png)
![Models Hub](docs/images/models.png)

---

## 🔑 Environment Variables

| Variable | Description |
| :--- | :--- |
| `SUPABASE_URL` | Your Supabase project URL for PalsHub integration. |
| `SUPABASE_ANON_KEY` | Supabase anonymous API key. |
| `PALSHUB_API_BASE_URL` | Base URL for the PalsHub character API. |
| `ENABLE_PALSHUB_INTEGRATION` | Toggle the PalsHub feature (true/false). |
| `GOOGLE_WEB_CLIENT_ID` | Client ID for Google Sign-In. |

---

## 📡 API Endpoints (PalsHub)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| GET | `/models/list` | Fetch available models from Hugging Face. |
| GET | `/pals` | Retrieve specialized AI characters from PalsHub. |
| POST | `/feedback` | Submit user feedback on AI responses. |

---

## 🚀 Future Improvements

- [ ] **On-Device Fine-Tuning**: Support for LoRA adapters on mobile.
- [ ] **Enhanced Vector DB**: Integration with more advanced local vector libraries.
- [ ] **Cross-Device Sync**: Optional encrypted sync for chat history.
- [ ] **Plugin System**: Allow third-party tools to extend Pal capabilities.

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:
1. Fork the Project.
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`).
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`).
4. Push to the Branch (`git push origin feature/AmazingFeature`).
5. Open a Pull Request.

---

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.

---

## 👤 Author

**Name**: Raj Krish
**GitHub**: [rajkrish63](https://github.com/rajkrish63)
**LinkedIn**: [Raj Krish](https://linkedin.com/in/rajkrish63)

---
*Made with ❤️ for local-first privacy and offline AI.*
