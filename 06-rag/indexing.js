import {PDFLoader} from "@langchain/community/document_loaders/fs/pdf";
import { VoyageEmbeddings } from "@langchain/community/embeddings/voyage";
import { QdrantVectorStore } from "@langchain/qdrant";
import "dotenv/config"

async function generateVectorEmbeddingsForFile(filepath) {
  const loader = new PDFLoader(filepath);
  const document = await loader.load() // gets you the document of vector embeddings
  // chunks data page by page -> document

  // ---------------------------------

  const embeddings = new VoyageEmbeddings({
    apiKey: process.env.VOYAGE_API_KEY,
    modelName: 'voyage-4'
  })

  const vectorStore = await QdrantVectorStore.fromDocuments(
    document,
    embeddings,
    {
      url: 'http://localhost:6333',
      collectionName: 'win-your-inner-battles'
    }
  )
  console.log("All the documents are indexed");

}
generateVectorEmbeddingsForFile('./Win-Your-Inner-Battles.pdf');
