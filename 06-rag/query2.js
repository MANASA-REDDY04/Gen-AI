import { VoyageEmbeddings } from "@langchain/community/embeddings/voyage";
import { QdrantVectorStore } from "@langchain/qdrant";
import { Anthropic } from "@anthropic-ai/sdk";
import "dotenv/config";

const client = new Anthropic();
const COLLECTION_NAME = "multimodal-rag";

async function generateResponseFromEmbeddings(userQuery) {
  const embeddings = new VoyageEmbeddings({
    apiKey: process.env.VOYAGE_API_KEY,
    modelName: "voyage-4",
  });

  const vectorStore = await QdrantVectorStore.fromExistingCollection(
    embeddings,
    {
      url: "http://localhost:6333",
      collectionName: COLLECTION_NAME,
    }
  );

  const vectorRetriever = vectorStore.asRetriever({ k: 5 });
  const results = await vectorRetriever.invoke(userQuery);

  const SYSTEM_PROMPT = `
  You are an expert in retrieving data from the given input. Understand the user
  query and the given reference data and answer using only what is provided.
  You are not allowed to fetch from any external sources.
  Always mention the source file and page/type metadata when available,
  and keep the answer accurate, precise, and to the point.

  ${results.map((e) =>
    JSON.stringify({
      source: e.metadata?.source,
      type: e.metadata?.type ?? "pdf",
      pageNumber: e.metadata?.loc?.pageNumber ?? null,
      content: e.pageContent,
    })
  )}
  `;

  const response = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 1024,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: userQuery,
      },
    ],
  });

  console.log(response.content[0].text);
}

generateResponseFromEmbeddings("what is the worst that can happen?");
