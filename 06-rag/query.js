import { VoyageEmbeddings } from "@langchain/community/embeddings/voyage";
import { QdrantVectorStore } from "@langchain/qdrant";
import {Anthropic} from "@anthropic-ai/sdk";
import "dotenv/config";

const client = new Anthropic();

async function generateResponseFromEmbeddings(userQuery){
  
  const embeddings = new VoyageEmbeddings({
      apiKey: process.env.VOYAGE_API_KEY,
      modelName: 'voyage-4'
  })

  const vectorStore = await QdrantVectorStore.fromExistingCollection(
    embeddings,
    {
      url: "http://localhost:6333",
      collectionName: "win-your-inner-battles"
    }
  )

  const vectorRetriver = vectorStore.asRetriever({k: 5});
  const results = await vectorRetriver.invoke(userQuery);

  const SYSTEM_PROMPT = `
  You are an expert in retriving data from the given input, understand the user
  query and the given data from reference and fetch from that only, you are
  not allowed to fetch from any other external sources apart from what is given
  and from which page the content is being picked and the book name as well

  and always answer the user accurately and keep the answer precise and to the point

  ${results.map(e => JSON.stringify({bookName: e.metadata.source, pageNumber: e.metadata.loc.pageNumber, content: e.content}))}
  `

  const stream =  client.messages.stream({
    model: "claude-sonnet-4-6",
    max_tokens: 1024,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: userQuery
      }
    ]
  })

  for await (const event of stream){
    if(event.type === "content_block_delta" && event.delta.type === "text_delta"){
      process.stdout.write(event.delta.text);
    }
  }
  console.log();
}

generateResponseFromEmbeddings("what is the worst that can happen?");