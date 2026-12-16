import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { VoyageEmbeddings } from "@langchain/community/embeddings/voyage";
import { QdrantVectorStore } from "@langchain/qdrant";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { Document } from "@langchain/core/documents";
import { Anthropic } from "@anthropic-ai/sdk";
import officeParser from "officeparser";
import fs from "fs/promises";
import path from "path";
import "dotenv/config";

const anthropic = new Anthropic();
const COLLECTION_NAME = "multimodal-rag";

// Helper to extract text from an image using Claude Vision
async function extractTextFromImage(filepath) {
  const ext = path.extname(filepath).toLowerCase().replace(".", "");
  const mediaType = ext === "jpg" ? "image/jpeg" : `image/${ext}`;
  const base64Data = (await fs.readFile(filepath)).toString("base64");

  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 1024,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "image",
            source: { type: "base64", media_type: mediaType, data: base64Data },
          },
          {
            type: "text",
            text: "Describe this image in detail and transcribe any visible text.",
          },
        ],
      },
    ],
  });

  return [
    new Document({
      pageContent: response.content[0].text,
      metadata: { source: filepath, type: "image" },
    }),
  ];
}

// Helper to load different file types into LangChain Documents
async function loadDocumentsByType(filepath) {
  const ext = path.extname(filepath).toLowerCase();

  if (ext === ".pdf") {
    const loader = new PDFLoader(filepath);
    return await loader.load();
  }

  if ([".txt", ".md", ".csv", ".json"].includes(ext)) {
    const content = await fs.readFile(filepath, "utf-8");
    return [
      new Document({
        pageContent: content,
        metadata: { source: filepath, type: "document" },
      }),
    ];
  }

  if ([".png", ".jpg", ".jpeg", ".webp", ".gif"].includes(ext)) {
    return await extractTextFromImage(filepath);
  }

  if ([".ppt", ".pptx", ".doc", ".docx"].includes(ext)) {
    const content = await officeParser.parseOfficeAsync(filepath);
    return [
      new Document({
        pageContent: content,
        metadata: { source: filepath, type: ext.replace(".", "") },
      }),
    ];
  }

  if ([".mp3", ".wav", ".m4a", ".mp4", ".mov", ".webm"].includes(ext)) {
    // Tip: use OpenAI Whisper (`openai.audio.transcriptions.create`) or Deepgram to transcribe audio/video
    throw new Error(
      `To index ${ext} audio/video, transcribe it first (e.g., via OpenAI Whisper API) and pass the transcript as a Document.`
    );
  }

  throw new Error(`Unsupported file type: ${ext}`);
}

async function generateVectorEmbeddingsForFile(filepath) {
  const rawDocs = await loadDocumentsByType(filepath);

  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 1000,
    chunkOverlap: 200,
  });
  const documents = await splitter.splitDocuments(rawDocs);

  const embeddings = new VoyageEmbeddings({
    apiKey: process.env.VOYAGE_API_KEY,
    modelName: "voyage-4",
  });

  await QdrantVectorStore.fromDocuments(documents, embeddings, {
    url: "http://localhost:6333",
    collectionName: COLLECTION_NAME,
  });

  console.log(`Indexed ${documents.length} chunks from ${filepath}`);
}

generateVectorEmbeddingsForFile("./Win-Your-Inner-Battles.pdf");
